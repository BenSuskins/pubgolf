package application

import (
	"context"
	"time"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

type RoundRepository interface {
	FindByCode(context.Context, string) (*domain.Round, error)
	// Save stores a round and advances its version. A version of zero means the round is new.
	// It fails with StaleVersion if another writer has saved the round since it was loaded.
	Save(context.Context, *domain.Round) error
}
type (
	DomainEventPublisher interface {
		PublishDomainEvents(context.Context, []domain.DomainEvent) error
	}
	RoundStatePublisher interface {
		PublishRoundState(context.Context, domain.RoundSnapshot) error
	}
	RoundStateSubscriber interface {
		SubscribeRoundState(string) RoundStateSubscription
	}
	RoundStateSubscription struct {
		Updates <-chan domain.RoundSnapshot
		Cancel  func()
	}
	PubRouteCalculator interface {
		CalculatePubRoute(context.Context, domain.PubRoute) (domain.PubRoute, error)
	}
	PlaceSearcher interface {
		SearchPlaces(context.Context, string, *float64, *float64) ([]domain.Place, error)
	}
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
