package contract

import (
	"context"
	"errors"
	"reflect"
	"sync"
	"testing"
	"time"

	"github.com/BenSuskins/pubgolf/backend/internal/application"
	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func RoundRepository(t *testing.T, newRepository func(*testing.T) application.RoundRepository) {
	t.Helper()
	cases := map[string]func(*testing.T, application.RoundRepository){
		"aggregate round trip":                aggregateRoundTrip,
		"reject stale writes":                 rejectStaleWrites,
		"loaded rounds are independent":       loadedRoundsAreIndependent,
		"duplicate codes and missing games":   duplicateAndMissingGames,
		"cancelled saves":                     cancelledSaves,
		"one writer wins an expected version": concurrentWriters,
	}
	for name, scenario := range cases {
		t.Run(name, func(t *testing.T) { scenario(t, newRepository(t)) })
	}
}

func Aggregate(t *testing.T) *domain.Round {
	t.Helper()
	name, err := domain.NewPlayerName("Alice")
	if err != nil {
		t.Fatal(err)
	}
	game, _, err := domain.NewRound("game", "PAR001", "host", name)
	if err != nil {
		t.Fatal(err)
	}
	state := game.Snapshot()
	state.Players[0].Scores[1] = domain.RecordedScore{Value: 5, At: time.Unix(42, 0).UTC()}
	state.Players[0].Penalties[1] = "SKIP"
	state.Holes = domain.DefaultCourse().Holes()
	state.PubRoute = domain.PubRouteSnapshot{
		Pubs:     make([]domain.PubSnapshot, domain.HoleCount),
		Geometry: &domain.PubRouteGeometry{Type: "LineString", Coordinates: [][]float64{{0.1, 51}, {0.2, 52}}},
	}
	for index := range state.PubRoute.Pubs {
		state.PubRoute.Pubs[index] = domain.PubSnapshot{Hole: index + 1, Name: "Pub", Latitude: 51, Longitude: 0.1}
	}
	state.ActiveGameplayEvent = &domain.ActiveGameplayEvent{
		ID:          "custom",
		Title:       "Hello",
		ActivatedAt: time.Unix(43, 0).UTC(),
	}
	state.Players[0].Wildcard = &domain.WildcardResult{Hole: 2, Result: "Tequila"}
	restored, err := domain.RestoreRound(state)
	if err != nil {
		t.Fatal(err)
	}
	return restored
}

func aggregateRoundTrip(t *testing.T, repository application.RoundRepository) {
	assertStored(t, repository, save(t, repository, Aggregate(t)))
}

func rejectStaleWrites(t *testing.T, repository application.RoundRepository) {
	original := save(t, repository, Aggregate(t))
	state := original.Snapshot()
	state.Players[0].Name = "Updated"
	state.PubRoute = domain.PubRouteSnapshot{}
	state.Holes = nil
	state.ActiveGameplayEvent = nil
	updated, err := domain.RestoreRound(state)
	if err != nil {
		t.Fatal(err)
	}
	save(t, repository, updated)
	if updated.Version() != original.Version()+1 {
		t.Fatal("save did not advance the version")
	}
	version := original.Version()
	kind(t, repository.Save(context.Background(), original), domain.StaleVersion)
	if original.Version() != version {
		t.Fatal("failed save advanced the version")
	}
	assertStored(t, repository, updated)
}

func loadedRoundsAreIndependent(t *testing.T, repository application.RoundRepository) {
	original := save(t, repository, Aggregate(t))
	stored := original.Snapshot()
	loaded := find(t, repository)
	for _, round := range []*domain.Round{original, loaded} {
		if _, err := round.Complete("host"); err != nil {
			t.Fatal(err)
		}
	}
	if !reflect.DeepEqual(find(t, repository).Snapshot(), stored) {
		t.Fatal("unsaved changes reached the repository")
	}
}

func duplicateAndMissingGames(t *testing.T, repository application.RoundRepository) {
	save(t, repository, Aggregate(t))
	kind(t, repository.Save(context.Background(), Aggregate(t)), domain.DuplicateCode)
	_, err := repository.FindByCode(context.Background(), "missing")
	kind(t, err, domain.NotFound)
}

func cancelledSaves(t *testing.T, repository application.RoundRepository) {
	original := save(t, repository, Aggregate(t))
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if err := repository.Save(ctx, original); err == nil {
		t.Fatal("cancelled save succeeded")
	}
	assertStored(t, repository, original)
}

func concurrentWriters(t *testing.T, repository application.RoundRepository) {
	save(t, repository, Aggregate(t))
	rounds := []*domain.Round{find(t, repository), find(t, repository)}
	results := make([]error, len(rounds))
	var workers sync.WaitGroup
	for index := range results {
		workers.Go(func() { results[index] = repository.Save(context.Background(), rounds[index]) })
	}
	workers.Wait()
	successes := 0
	for _, err := range results {
		if err == nil {
			successes++
		} else {
			kind(t, err, domain.StaleVersion)
		}
	}
	if successes != 1 {
		t.Fatal(successes)
	}
}

func save(t *testing.T, repository application.RoundRepository, round *domain.Round) *domain.Round {
	t.Helper()
	if err := repository.Save(context.Background(), round); err != nil {
		t.Fatal(err)
	}
	return round
}

func find(t *testing.T, repository application.RoundRepository) *domain.Round {
	t.Helper()
	round, err := repository.FindByCode(context.Background(), "par001")
	if err != nil {
		t.Fatal(err)
	}
	return round
}

func assertStored(t *testing.T, repository application.RoundRepository, expected *domain.Round) {
	t.Helper()
	actual := find(t, repository)
	if !reflect.DeepEqual(actual.Snapshot(), expected.Snapshot()) {
		t.Fatalf("round trip:\n%#v\n%#v", expected.Snapshot(), actual.Snapshot())
	}
}

func kind(t *testing.T, err error, expected domain.FailureKind) {
	t.Helper()
	var failure *domain.Failure
	if !errors.As(err, &failure) || failure.Kind != expected {
		t.Fatalf("want %s, got %v", expected, err)
	}
}
