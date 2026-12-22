package application

import (
	"context"
	"errors"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

// maxCodeAttempts limits how many random codes CreateRound tries when one is already taken.
const maxCodeAttempts = 5

func (s *Service) CreateRound(ctx context.Context, name string, options domain.RoundOptions) (*domain.Round, error) {
	playerName, err := domain.NewPlayerName(name)
	if err != nil {
		return nil, domain.Fail(domain.Invalid, "Validation failed: host: Host name must not be blank")
	}
	identifier, actor := s.deps.NewRoundID(), s.deps.NewPlayerID()
	s.mu.Lock()
	defer s.mu.Unlock()
	for range maxCodeAttempts {
		if err = ctx.Err(); err != nil {
			return nil, err
		}
		round, events, failure := domain.NewConfiguredRound(
			identifier,
			s.deps.NewRoundCode(),
			actor,
			playerName,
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
	playerName, err := domain.NewPlayerName(name)
	if err != nil {
		return nil, err
	}
	identifier := s.deps.NewPlayerID()
	return s.update(ctx, code, func(round *domain.Round) ([]domain.DomainEvent, error) {
		return round.Join(playerName, identifier, rejoin)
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
