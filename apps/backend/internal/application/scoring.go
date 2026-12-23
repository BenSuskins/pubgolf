package application

import (
	"context"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *Service) SubmitScore(
	ctx context.Context,
	code, actor string,
	hole, score int,
	penalty string,
) (*domain.Round, error) {
	at := s.deps.Now()
	return s.update(ctx, code, func(round *domain.Round) ([]domain.DomainEvent, error) {
		return round.SubmitScore(actor, hole, score, penalty, at)
	})
}

func (s *Service) UseWildcard(ctx context.Context, code, actor string) (*domain.Round, error) {
	outcome := s.deps.ChooseWildcardOutcome()
	return s.update(ctx, code, func(round *domain.Round) ([]domain.DomainEvent, error) {
		return round.UseWildcard(actor, outcome)
	})
}
