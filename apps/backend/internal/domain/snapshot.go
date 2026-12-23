package domain

import (
	"maps"
	"slices"
)

func (r *Round) Snapshot() RoundSnapshot { return r.state.Clone() }
func (r *Round) ID() string              { return r.state.ID }
func (r *Round) Code() string            { return r.state.Code }
func (r *Round) Version() int64          { return r.state.Version }

// AdvanceVersion records that a repository has saved the round.
func (r *Round) AdvanceVersion() { r.state.Version++ }

func (r RoundSnapshot) Clone() RoundSnapshot {
	r.Players = slices.Clone(r.Players)
	for index, player := range r.Players {
		r.Players[index] = clonePlayer(player)
	}
	r.Holes = cloneHoles(r.Holes)
	r.PubRoute = clonePubRoute(r.PubRoute)
	if r.ActiveGameplayEvent != nil {
		event := *r.ActiveGameplayEvent
		r.ActiveGameplayEvent = &event
	}
	return r
}

func clonePlayer(player PlayerSnapshot) PlayerSnapshot {
	player.Scores = maps.Clone(player.Scores)
	player.Penalties = maps.Clone(player.Penalties)
	if player.Wildcard != nil {
		result := *player.Wildcard
		player.Wildcard = &result
	}
	return player
}

func cloneHoles(holes []CourseHoleSnapshot) []CourseHoleSnapshot {
	holes = slices.Clone(holes)
	for index := range holes {
		holes[index].Drinks = slices.Clone(holes[index].Drinks)
	}
	return holes
}

func clonePubRoute(route PubRouteSnapshot) PubRouteSnapshot {
	route.Pubs = slices.Clone(route.Pubs)
	if route.Geometry != nil {
		geometry := *route.Geometry
		geometry.Coordinates = slices.Clone(geometry.Coordinates)
		for index := range geometry.Coordinates {
			geometry.Coordinates[index] = slices.Clone(geometry.Coordinates[index])
		}
		route.Geometry = &geometry
	}
	return route
}
