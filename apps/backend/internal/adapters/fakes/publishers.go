package fakes

import (
	"context"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

type DomainEventPublisher struct {
	Events  []domain.DomainEvent
	Failure error
}

func (d *DomainEventPublisher) PublishDomainEvents(_ context.Context, events []domain.DomainEvent) error {
	d.Events = append(d.Events, events...)
	return d.Failure
}

type RoundStatePublisher struct {
	Snapshots []domain.RoundSnapshot
	Failure   error
}

func (r *RoundStatePublisher) PublishRoundState(_ context.Context, snapshot domain.RoundSnapshot) error {
	r.Snapshots = append(r.Snapshots, snapshot.Clone())
	return r.Failure
}
