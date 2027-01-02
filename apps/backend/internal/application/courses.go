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
) (*domain.Round, error) {
	course, err := domain.NewCourse(holes)
	if err != nil {
		return nil, err
	}
	return s.update(ctx, code, func(round *domain.Round) ([]domain.DomainEvent, error) {
		return round.SetCourse(actor, course)
	})
}

func (s *Service) SetPubRoute(
	ctx context.Context,
	code, actor string,
	pubs []domain.PubSnapshot,
) (*domain.Round, error) {
	route, err := domain.NewPubRoute(pubs, nil)
	if err != nil {
		return nil, err
	}
	// Check the change on a throwaway copy first, so a rejected request never calls the routing provider.
	draft, err := s.repository.FindByCode(ctx, code)
	if err != nil {
		return nil, err
	}
	if _, err = draft.SetPubRoute(actor, route); err != nil {
		return nil, err
	}
	route = s.calculatePubRoute(ctx, route)
	if err = ctx.Err(); err != nil {
		return nil, err
	}
	return s.update(ctx, code, func(round *domain.Round) ([]domain.DomainEvent, error) {
		return round.SetPubRoute(actor, route)
	})
}

func (s *Service) calculatePubRoute(ctx context.Context, route domain.PubRoute) domain.PubRoute {
	if s.deps.PubRoutes == nil {
		return route
	}
	calculated, err := s.deps.PubRoutes.CalculatePubRoute(ctx, route)
	if err != nil {
		slog.WarnContext(ctx, "route calculation failed; saving pubs without geometry", "error", err)
		return route
	}
	return calculated
}
