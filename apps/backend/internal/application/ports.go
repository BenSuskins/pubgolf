package application

import (
	"context"
	"time"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

// RoundRepository stores rounds. Codes match in any letter case.
type RoundRepository interface {
	FindByCode(ctx context.Context, code string) (*domain.Round, error)
	// Save stores a round and advances its version. A version of zero means the round is new.
	// It fails with StaleVersion if another writer has saved the round since it was loaded.
	Save(ctx context.Context, round *domain.Round) error
}
type (
	DomainEventPublisher interface {
		PublishDomainEvents(ctx context.Context, events []domain.DomainEvent) error
	}
	RoundStatePublisher interface {
		PublishRoundState(ctx context.Context, round domain.RoundSnapshot) error
	}
	RoundStateSubscriber interface {
		SubscribeRoundState(code string) RoundStateSubscription
	}
	// RoundStateSubscription delivers every later state of a round until Cancel is called.
	// Updates closes early if the subscriber falls too far behind.
	RoundStateSubscription struct {
		Updates <-chan domain.RoundSnapshot
		Cancel  func()
	}
	PubRouteCalculator interface {
		CalculatePubRoute(ctx context.Context, route domain.PubRoute) (domain.PubRoute, error)
	}
	PlaceSearcher interface {
		SearchPlaces(ctx context.Context, query string, latitude, longitude *float64) ([]domain.Place, error)
	}
	// Dependencies are what Service needs from outside, including the clock and random values.
	Dependencies struct {
		NewRoundID            func() string
		NewPlayerID           func() string
		NewRoundCode          func() string
		ChooseWildcardOutcome func() string
		Now                   func() time.Time
		DomainEvents          DomainEventPublisher
		RoundStates           RoundStatePublisher
		Subscriptions         RoundStateSubscriber
		PubRoutes             PubRouteCalculator
	}
)
