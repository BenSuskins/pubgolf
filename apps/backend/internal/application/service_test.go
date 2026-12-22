package application_test

import (
	"context"
	"errors"
	"fmt"
	"sync"
	"testing"
	"time"

	"github.com/BenSuskins/pubgolf/backend/internal/adapters/fakes"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/roundupdates"
	"github.com/BenSuskins/pubgolf/backend/internal/application"
	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

type gameFixture struct {
	service         *application.Service
	repository      *fakes.RoundRepository
	events          *fakes.DomainEventPublisher
	states          *fakes.RoundStatePublisher
	identifierReads int
}

func fixture() *gameFixture {
	result := &gameFixture{
		repository: fakes.NewRoundRepository(),
		events:     &fakes.DomainEventPublisher{},
		states:     &fakes.RoundStatePublisher{},
	}
	result.service = application.NewService(result.repository, result.dependencies())
	return result
}

func (fixture *gameFixture) dependencies() application.Dependencies {
	return application.Dependencies{
		NewRoundID:            func() string { return "game" },
		NewPlayerID:           fixture.newPlayerID,
		NewRoundCode:          func() string { return "PAR001" },
		Now:                   func() time.Time { return time.Unix(42, 0).UTC() },
		ChooseWildcardOutcome: func() string { return "Tequila" },
		DomainEvents:          fixture.events,
		RoundStates:           fixture.states,
	}
}

func (fixture *gameFixture) newPlayerID() string {
	fixture.identifierReads++
	if fixture.identifierReads == 1 {
		return "host"
	}
	return fmt.Sprintf("player%d", fixture.identifierReads)
}

func create(t *testing.T, fixture *gameFixture) *domain.Round {
	t.Helper()
	game, err := fixture.service.CreateRound(context.Background(), "Alice", domain.RoundOptions{})
	if err != nil {
		t.Fatal(err)
	}
	return game
}

func TestCreatedGameCanBeReadAndPlayed(t *testing.T) {
	fixture := fixture()
	game := create(t, fixture)
	_, err := fixture.service.SubmitScore(context.Background(), game.Code(), "host", 1, 0, "")
	if err != nil {
		t.Fatal(err)
	}
	loaded, err := fixture.service.Round(context.Background(), "par001")
	if err != nil || loaded.Players[0].Scores[1].Value != 0 || len(loaded.Players[0].Scores) != 1 {
		t.Fatal(loaded, err)
	}
	if _, ok := fixture.events.Events[0].(domain.RoundCreated); !ok {
		t.Fatal("creation fact missing")
	}
	if _, ok := fixture.events.Events[1].(domain.ScoreSubmitted); !ok {
		t.Fatal("score fact missing")
	}
}

func TestFailedSaveDoesNotPublish(t *testing.T) {
	failures := map[string]domain.FailureKind{
		"storage unavailable": domain.Unavailable,
		"stale version":       domain.StaleVersion,
	}
	for name, kind := range failures {
		t.Run(name, func(t *testing.T) {
			fixture := fixture()
			game := create(t, fixture)
			fixture.repository.FailNext(domain.Fail(kind, name))
			_, err := fixture.service.SubmitScore(context.Background(), game.Code(), "host", 1, 1, "")
			var failure *domain.Failure
			if !errors.As(err, &failure) || failure.Kind != kind {
				t.Fatalf("want %s, got %v", kind, err)
			}
			loaded, err := fixture.service.Round(context.Background(), game.Code())
			if err != nil {
				t.Fatal(err)
			}
			if len(loaded.Players[0].Scores) != 0 || len(fixture.events.Events) != 1 ||
				len(fixture.states.Snapshots) != 1 {
				t.Fatal("failed update produced effects")
			}
		})
	}
}

func TestPublisherFailuresAreIndependentAndDoNotUndoCommit(t *testing.T) {
	fixture := fixture()
	game := create(t, fixture)
	fixture.events.Failure = fmt.Errorf("event delivery failed")
	if _, err := fixture.service.SubmitScore(context.Background(), game.Code(), "host", 1, 2, ""); err != nil {
		t.Fatal(err)
	}
	if len(fixture.states.Snapshots) != 2 {
		t.Fatal("failed event publisher prevented snapshot publication")
	}
	fixture.states.Failure = fmt.Errorf("snapshot delivery failed")
	if _, err := fixture.service.SubmitScore(context.Background(), game.Code(), "host", 1, 3, ""); err != nil {
		t.Fatal(err)
	}
	loaded, err := fixture.service.Round(context.Background(), game.Code())
	if err != nil {
		t.Fatal(err)
	}
	if loaded.Players[0].Scores[1].Value != 3 || len(fixture.events.Events) != 3 {
		t.Fatal("committed state or facts lost")
	}
}

func TestNoOpCommandsDoNotSaveOrPublish(t *testing.T) {
	fixture := fixture()
	game := create(t, fixture)
	joined, err := fixture.service.JoinRound(context.Background(), game.Code(), "aLICE", true)
	if err != nil {
		t.Fatal(err)
	}
	ended, err := fixture.service.EndGameplayEvent(context.Background(), game.Code(), "host")
	if err != nil {
		t.Fatal(err)
	}
	if joined.Version() != game.Version() || ended.Version() != game.Version() || len(fixture.events.Events) != 1 ||
		len(fixture.states.Snapshots) != 1 {
		t.Fatal("no-op command changed state or effects")
	}
}

func TestConcurrentSubscriptionsSeeEveryLaterCommittedVersion(t *testing.T) {
	fixture := fixture()
	broadcaster := roundupdates.New(32)
	defer broadcaster.Close()
	dependencies := fixture.dependencies()
	dependencies.RoundStates = broadcaster
	dependencies.Subscriptions = broadcaster
	fixture.service = application.NewService(fixture.repository, dependencies)
	game := create(t, fixture)
	var workers sync.WaitGroup
	for index := 0; index < 12; index++ {
		workers.Go(func() { verifySubscription(t, fixture.service, game.Code()) })
	}
	workers.Wait()
}

func verifySubscription(t *testing.T, service *application.Service, code string) {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	initial, subscription, err := service.Subscribe(ctx, code)
	if err != nil {
		t.Error(err)
		return
	}
	defer subscription.Cancel()
	changed, err := service.SubmitScore(ctx, code, "host", 1, 2, "")
	if err != nil {
		t.Error(err)
		return
	}
	previous := initial.Version
	for {
		select {
		case snapshot := <-subscription.Updates:
			if snapshot.Version <= previous {
				t.Error("snapshots regressed")
				return
			}
			previous = snapshot.Version
			if snapshot.Version == changed.Version() {
				return
			}
		case <-ctx.Done():
			t.Error("subscription missed committed state")
			return
		}
	}
}
