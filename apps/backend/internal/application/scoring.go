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
) (domain.Round, error) {
	number, err := domain.NewHoleNumber(hole)
	if err != nil {
		return domain.Round{}, err
	}
	value, err := domain.NewScore(score)
	if err != nil {
		return domain.Round{}, err
	}
	at := s.deps.Now()
	return s.update(ctx, code, func(round domain.Round) (domain.Round, []domain.DomainEvent, error) {
		return round.SubmitScore(actor, number, value, penalty, at)
	})
}

func (s *Service) UseWildcard(ctx context.Context, code, actor string) (domain.Round, error) {
	outcome := s.deps.ChooseWildcardOutcome()
	return s.update(ctx, code, func(round domain.Round) (domain.Round, []domain.DomainEvent, error) {
		return round.UseWildcard(actor, outcome)
	})
}
