package domain

import (
	"fmt"
	"strings"
	"time"
)

func (r *Round) ActivateGameplayEvent(actor, identifier string, at time.Time) ([]DomainEvent, error) {
	return r.activateGameplayEvent(actor, ActiveGameplayEvent{ID: identifier, ActivatedAt: at})
}

func (r *Round) ActivateCustomGameplayEvent(
	actor, title, description string,
	at time.Time,
) ([]DomainEvent, error) {
	return r.activateGameplayEvent(
		actor,
		ActiveGameplayEvent{ID: "custom", Title: title, Description: description, ActivatedAt: at},
	)
}

func (r *Round) activateGameplayEvent(actor string, event ActiveGameplayEvent) ([]DomainEvent, error) {
	if err := r.requireHost(actor, "activate events"); err != nil {
		return nil, err
	}
	if err := r.requireActive("Cannot activate event on completed game"); err != nil {
		return nil, err
	}
	if r.state.ActiveGameplayEvent != nil {
		return nil, Fail(
			Conflict,
			"An event is already active. End the current event before activating a new one.",
		)
	}
	event, err := normaliseGameplayEvent(event)
	if err != nil {
		return nil, err
	}
	r.state.ActiveGameplayEvent = &event
	return []DomainEvent{GameplayEventActivated{r.metadata(), event.ID}}, nil
}

func (r *Round) EndGameplayEvent(actor string) ([]DomainEvent, error) {
	if err := r.requireHost(actor, "end events"); err != nil {
		return nil, err
	}
	if r.state.ActiveGameplayEvent == nil {
		return nil, nil
	}
	r.state.ActiveGameplayEvent = nil
	return []DomainEvent{GameplayEventEnded{r.metadata()}}, nil
}

func normaliseGameplayEvent(event ActiveGameplayEvent) (ActiveGameplayEvent, error) {
	if event.ID == "custom" {
		event.Title = strings.TrimSpace(event.Title)
		event.Description = strings.TrimSpace(event.Description)
		if event.Title == "" || len([]rune(event.Title)) > 255 || len([]rune(event.Description)) > 500 {
			return event, Fail(Invalid, "Invalid custom event")
		}
		return event, nil
	}
	for _, option := range AvailableGameplayEvents() {
		if option.ID == event.ID {
			event.Title = option.Title
			event.Description = option.Description
			return event, nil
		}
	}
	return event, Fail(NotFound, fmt.Sprintf("Event '%s' not found", event.ID))
}
