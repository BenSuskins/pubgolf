package application

import (
	"context"
	"log/slog"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *Service) SetCourse(
	ctx context.Context,
	code, actor string,
	holes []domain.CourseHoleSnapshot,
) (domain.Round, error) {
	course, err := domain.NewCourse(holes)
	if err != nil {
		return domain.Round{}, err
	}
	return s.update(ctx, code, func(round domain.Round) (domain.Round, []domain.DomainEvent, error) {
		return round.SetCourse(actor, course)
	})
}

func (s *Service) SetPubRoute(
	ctx context.Context,
	code, actor string,
	pubs []domain.PubSnapshot,
) (domain.Round, error) {
	route, err := domain.NewPubRoute(pubs, nil)
	if err != nil {
		return domain.Round{}, err
	}
	original, err := s.repository.FindByCode(ctx, code)
	if err != nil {
		return domain.Round{}, err
	}
	if _, _, err = original.SetPubRoute(actor, route); err != nil {
		return domain.Round{}, err
	}
	route = s.calculatePubRoute(ctx, route)
	if err = ctx.Err(); err != nil {
		return domain.Round{}, err
	}
	return s.update(ctx, code, func(round domain.Round) (domain.Round, []domain.DomainEvent, error) {
		return round.SetPubRoute(actor, route)
	})
}

func (s *Service) calculatePubRoute(ctx context.Context, route domain.PubRoute) domain.PubRoute {
	if s.deps.PubRoutes == nil {
		return route
	}
	calculated, err := s.deps.PubRoutes.CalculatePubRoute(ctx, route)
	if err != nil {
		slog.Warn("Route calculation failed; saving pubs without geometry", "error", err)
		return route
	}
	return calculated
}
