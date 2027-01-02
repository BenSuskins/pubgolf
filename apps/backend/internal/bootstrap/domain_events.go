package bootstrap

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strings"

	"github.com/BenSuskins/pubgolf/backend/internal/application"
	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

type domainEventPublishers []application.DomainEventPublisher

func (d domainEventPublishers) PublishDomainEvents(ctx context.Context, events []domain.DomainEvent) error {
	for _, event := range events {
		// The type alone. An event holds the players' identifiers and the code that lets anyone join.
		slog.InfoContext(
			ctx,
			"game action committed",
			"action",
			strings.TrimPrefix(fmt.Sprintf("%T", event), "domain."),
		)
	}
	var failures []error
	for _, publisher := range d {
		if err := publisher.PublishDomainEvents(ctx, events); err != nil {
			failures = append(failures, err)
		}
	}
	return errors.Join(failures...)
}
