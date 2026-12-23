package domain

import (
	"fmt"
	"slices"
	"strings"
)

// RoundOptions are the rules a host picks when creating a round. The zero value is a standard round.
type RoundOptions struct {
	SingleTrack       bool
	PenaltiesDisabled bool
	WildcardsDisabled bool
}

// NewRound creates an active round with the host as its only player.
func NewRound(
	identifier, code, playerID, hostName string,
	options RoundOptions,
) (*Round, []DomainEvent, error) {
	if strings.TrimSpace(hostName) == "" {
		return nil, nil, Fail(Invalid, "Validation failed: host: Host name must not be blank")
	}
	game := &Round{
		state: RoundSnapshot{
			ID:                identifier,
			PenaltiesDisabled: options.PenaltiesDisabled,
			WildcardsDisabled: options.WildcardsDisabled,
			Code:              code,
			Status:            StatusActive,
			HostPlayerID:      playerID,
			Players:           []PlayerSnapshot{newPlayer(playerID, hostName)},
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

func newPlayer(identifier, name string) PlayerSnapshot {
	return PlayerSnapshot{
		ID:        identifier,
		Name:      name,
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
	if r.state.Status == StatusCompleted {
		return Fail(Conflict, message)
	}
	return nil
}

// Join adds a player. With rejoin set, a name already in the round is accepted and nothing changes.
func (r *Round) Join(name, identifier string, rejoin bool) ([]DomainEvent, error) {
	if err := validatePlayerName(name); err != nil {
		return nil, err
	}
	if err := r.requireActive("This game has ended"); err != nil {
		return nil, err
	}
	for _, player := range r.state.Players {
		if strings.EqualFold(player.Name, name) {
			if rejoin {
				return nil, nil
			}
			return nil, Fail(
				Invalid,
				fmt.Sprintf("Player `%s` already exists for game `%s`.", name, r.state.Code),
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
	r.state.Status = StatusCompleted
	r.state.ActiveGameplayEvent = nil
	return []DomainEvent{RoundCompleted{r.metadata()}}, nil
}
