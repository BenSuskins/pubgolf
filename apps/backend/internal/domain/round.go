package domain

import (
	"fmt"
	"slices"
	"strings"
)

func NewRound(identifier, code, playerID string, name PlayerName) (*Round, []DomainEvent, error) {
	return NewConfiguredRound(identifier, code, playerID, name, RoundOptions{})
}

type RoundOptions struct {
	SingleTrack       bool
	PenaltiesDisabled bool
	WildcardsDisabled bool
}

func NewConfiguredRound(
	identifier, code, playerID string,
	name PlayerName,
	options RoundOptions,
) (*Round, []DomainEvent, error) {
	if _, err := NewPlayerName(name.Value()); err != nil {
		return nil, nil, err
	}
	game := &Round{
		state: RoundSnapshot{
			ID:                identifier,
			PenaltiesDisabled: options.PenaltiesDisabled,
			WildcardsDisabled: options.WildcardsDisabled,
			Code:              code,
			Status:            "ACTIVE",
			HostPlayerID:      playerID,
			Players:           []PlayerSnapshot{newPlayer(playerID, name)},
		},
	}
	if options.SingleTrack {
		game.state.Holes = DefaultCourse().holes
		for i := range game.state.Holes {
			game.state.Holes[i].Drinks = game.state.Holes[i].Drinks[:1:1]
		}
	}
	return game, []DomainEvent{RoundCreated{game.metadata()}}, nil
}

func newPlayer(identifier string, name PlayerName) PlayerSnapshot {
	return PlayerSnapshot{
		ID:        identifier,
		Name:      name.Value(),
		Scores:    map[int]RecordedScore{},
		Penalties: map[int]string{},
	}
}

func (r *Round) RequirePlayer(actor string) error {
	if slices.ContainsFunc(r.state.Players, func(player PlayerSnapshot) bool { return player.ID == actor }) {
		return nil
	}
	return Fail(Forbidden, fmt.Sprintf("Player `%s` does not belong to game `%s`.", actor, r.state.Code))
}

func (r *Round) requireHost(actor, action string) error {
	if err := r.RequirePlayer(actor); err != nil {
		return err
	}
	if r.state.HostPlayerID != actor {
		return Fail(Forbidden, "Only the host can "+action)
	}
	return nil
}

func (r *Round) requireActive(message string) error {
	if r.state.Status == "COMPLETED" {
		return Fail(Conflict, message)
	}
	return nil
}

func (r *Round) Join(name PlayerName, identifier string, rejoin bool) ([]DomainEvent, error) {
	if _, err := NewPlayerName(name.Value()); err != nil {
		return nil, err
	}
	if err := r.requireActive("This game has ended"); err != nil {
		return nil, err
	}
	for _, player := range r.state.Players {
		if strings.EqualFold(player.Name, name.Value()) {
			if rejoin {
				return nil, nil
			}
			return nil, Fail(
				Invalid,
				fmt.Sprintf("Player `%s` already exists for game `%s`.", name.Value(), r.state.Code),
			)
		}
	}
	r.state.Players = append(r.state.Players, newPlayer(identifier, name))
	return []DomainEvent{PlayerJoined{r.metadata(), identifier}}, nil
}

func (r *Round) Complete(actor string) ([]DomainEvent, error) {
	if err := r.requireHost(actor, "complete this game"); err != nil {
		return nil, err
	}
	if err := r.requireActive("Game is already completed"); err != nil {
		return nil, err
	}
	r.state.Status = "COMPLETED"
	r.state.ActiveGameplayEvent = nil
	return []DomainEvent{RoundCompleted{r.metadata()}}, nil
}
