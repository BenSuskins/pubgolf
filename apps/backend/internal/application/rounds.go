package application

import (
	"context"
	"errors"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *Service) CreateRound(ctx context.Context, name string, options domain.RoundOptions) (domain.Round, error) {
	playerName, err := domain.NewPlayerName(name)
	if err != nil {
		return domain.Round{}, domain.Fail(domain.Invalid, "Validation failed: host: Host name must not be blank")
	}
	identifier, actor := s.deps.NewRoundID(), s.deps.NewPlayerID()
	s.mu.Lock()
	defer s.mu.Unlock()
	for range 5 {
		if err = ctx.Err(); err != nil {
			return domain.Round{}, err
		}
		round, events, failure := domain.NewConfiguredRound(
			identifier,
			s.deps.NewRoundCode(),
			actor,
			playerName,
			options,
		)
		if failure != nil {
			return domain.Round{}, failure
		}
		saved, failure := s.repository.Save(ctx, round, 0)
		err = failure
		if err == nil {
			s.publish(ctx, saved, events)
			return saved, nil
		}
		if !hasKind(err, domain.DuplicateCode) {
			return domain.Round{}, err
		}
	}
	return domain.Round{}, err
}

func (s *Service) JoinRound(ctx context.Context, code, name string, rejoin bool) (domain.Round, error) {
	playerName, err := domain.NewPlayerName(name)
	if err != nil {
		return domain.Round{}, err
	}
	identifier := s.deps.NewPlayerID()
	return s.update(ctx, code, func(round domain.Round) (domain.Round, []domain.DomainEvent, error) {
		return round.Join(playerName, identifier, rejoin)
	})
}

func (s *Service) CompleteRound(ctx context.Context, code, actor string) (domain.Round, error) {
	return s.update(
		ctx,
		code,
		func(round domain.Round) (domain.Round, []domain.DomainEvent, error) { return round.Complete(actor) },
	)
}

func hasKind(err error, kind domain.FailureKind) bool {
	var failure *domain.Failure
	return errors.As(err, &failure) && failure.Kind == kind
}
