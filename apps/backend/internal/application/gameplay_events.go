package application

import (
	"context"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *Service) ActivateGameplayEvent(
	ctx context.Context,
	code, actor, identifier string,
) (domain.Round, error) {
	at := s.deps.Now()
	return s.update(ctx, code, func(round domain.Round) (domain.Round, []domain.DomainEvent, error) {
		return round.ActivateGameplayEvent(actor, identifier, at)
	})
}

func (s *Service) ActivateCustomGameplayEvent(
	ctx context.Context,
	code, actor, title, description string,
) (domain.Round, error) {
	at := s.deps.Now()
	return s.update(ctx, code, func(round domain.Round) (domain.Round, []domain.DomainEvent, error) {
		return round.ActivateCustomGameplayEvent(actor, title, description, at)
	})
}

func (s *Service) EndGameplayEvent(ctx context.Context, code, actor string) (domain.Round, error) {
	return s.update(
		ctx,
		code,
		func(round domain.Round) (domain.Round, []domain.DomainEvent, error) {
			return round.EndGameplayEvent(actor)
		},
	)
}
