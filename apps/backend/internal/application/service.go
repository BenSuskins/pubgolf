package application

import (
	"context"
	"log/slog"
	"strings"
	"sync"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

// Service runs the round use cases. It is safe for concurrent use.
type Service struct {
	// mu makes each load, change, save and publish one step, so that writers never
	// overwrite each other and subscribers see every change in the order it was saved.
	mu         sync.Mutex
	repository RoundRepository
	deps       Dependencies
}

func NewService(repository RoundRepository, deps Dependencies) *Service {
	return &Service{repository: repository, deps: deps}
}

// Round returns the current state of a round.
func (s *Service) Round(ctx context.Context, code string) (domain.RoundSnapshot, error) {
	round, err := s.repository.FindByCode(ctx, code)
	if err != nil {
		return domain.RoundSnapshot{}, err
	}
	return round.Snapshot(), nil
}

// Subscribe returns the current state of a round and a subscription to every later change.
func (s *Service) Subscribe(ctx context.Context, code string) (domain.RoundSnapshot, RoundStateSubscription, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	round, err := s.repository.FindByCode(ctx, code)
	if err != nil {
		return domain.RoundSnapshot{}, RoundStateSubscription{}, err
	}
	if s.deps.Subscriptions == nil {
		return domain.RoundSnapshot{}, RoundStateSubscription{}, domain.Fail(
			domain.Unavailable,
			"Live updates unavailable",
		)
	}
	return round.Snapshot(), s.deps.Subscriptions.SubscribeRoundState(strings.ToLower(round.Code())), nil
}

// update loads a round, applies change, saves the result and publishes it.
// A change that returns no events is not saved.
func (s *Service) update(
	ctx context.Context,
	code string,
	change func(*domain.Round) ([]domain.DomainEvent, error),
) (*domain.Round, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	round, err := s.repository.FindByCode(ctx, code)
	if err != nil {
		return nil, err
	}
	events, err := change(round)
	if err != nil {
		return nil, err
	}
	if len(events) == 0 {
		return round, nil
	}
	if err = s.repository.Save(ctx, round); err != nil {
		return nil, err
	}
	s.publish(ctx, round, events)
	return round, nil
}

// publish announces a saved round. The save stands even if delivery fails. Callers must hold s.mu.
func (s *Service) publish(ctx context.Context, round *domain.Round, events []domain.DomainEvent) {
	if s.deps.DomainEvents != nil {
		if err := s.deps.DomainEvents.PublishDomainEvents(ctx, events); err != nil {
			slog.Error("Committed domain event publication failed", "game", round.Code(), "error", err)
		}
	}
	if s.deps.RoundStates != nil {
		if err := s.deps.RoundStates.PublishRoundState(ctx, round.Snapshot()); err != nil {
			slog.Error("Committed game state publication failed", "game", round.Code(), "error", err)
		}
	}
}
