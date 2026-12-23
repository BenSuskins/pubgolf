package application

import (
	"context"
	"errors"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

// maxCodeAttempts limits how many random codes CreateRound tries when one is already taken.
const maxCodeAttempts = 5

// CreateRound starts a round under a random unused code, with the named player as host.
func (s *Service) CreateRound(ctx context.Context, name string, options domain.RoundOptions) (*domain.Round, error) {
	identifier, actor := s.deps.NewRoundID(), s.deps.NewPlayerID()
	s.mu.Lock()
	defer s.mu.Unlock()
	var err error
	for range maxCodeAttempts {
		if err = ctx.Err(); err != nil {
			return nil, err
		}
		round, events, failure := domain.NewRound(
			identifier,
			s.deps.NewRoundCode(),
			actor,
			name,
			options,
		)
		if failure != nil {
			return nil, failure
		}
		err = s.repository.Save(ctx, round)
		if err == nil {
			s.publish(ctx, round, events)
			return round, nil
		}
		if !hasKind(err, domain.DuplicateCode) {
			return nil, err
		}
	}
	return nil, err
}

func (s *Service) JoinRound(ctx context.Context, code, name string, rejoin bool) (*domain.Round, error) {
	identifier := s.deps.NewPlayerID()
	return s.update(ctx, code, func(round *domain.Round) ([]domain.DomainEvent, error) {
		return round.Join(name, identifier, rejoin)
	})
}

func (s *Service) CompleteRound(ctx context.Context, code, actor string) (*domain.Round, error) {
	return s.update(
		ctx,
		code,
		func(round *domain.Round) ([]domain.DomainEvent, error) { return round.Complete(actor) },
	)
}

func hasKind(err error, kind domain.FailureKind) bool {
	var failure *domain.Failure
	return errors.As(err, &failure) && failure.Kind == kind
}
