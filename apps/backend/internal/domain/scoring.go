package domain

import "time"

func (r *Round) SubmitScore(
	actor string,
	hole, score int,
	penalty string,
	playedAt time.Time,
) ([]DomainEvent, error) {
	if err := validateScore(hole, score); err != nil {
		return nil, err
	}
	definition, found := FindPenalty(penalty)
	if penalty != "" && !found {
		return nil, Fail(Invalid, "Malformed request body")
	}
	if err := r.RequirePlayer(actor); err != nil {
		return nil, err
	}
	if err := r.requireActive("Cannot submit score to completed game"); err != nil {
		return nil, err
	}
	if found {
		if r.state.PenaltiesDisabled {
			return nil, Fail(Conflict, "Penalties are off for this round")
		}
		score = definition.Points
	}
	for index := range r.state.Players {
		if r.state.Players[index].ID == actor {
			r.state.Players[index] = scoredPlayer(r.state.Players[index], hole, score, penalty, playedAt)
		}
	}
	return []DomainEvent{ScoreSubmitted{r.metadata(), actor, hole, score, penalty}}, nil
}

func scoredPlayer(player PlayerSnapshot, hole, score int, penalty string, at time.Time) PlayerSnapshot {
	player.Scores[hole] = RecordedScore{score, at}
	delete(player.Penalties, hole)
	if penalty != "" {
		player.Penalties[hole] = penalty
	}
	return player
}

func (r *Round) UseWildcard(actor, outcome string) ([]DomainEvent, error) {
	if err := r.RequirePlayer(actor); err != nil {
		return nil, err
	}
	if err := r.requireActive("Cannot randomise on completed game"); err != nil {
		return nil, err
	}
	if r.state.WildcardsDisabled {
		return nil, Fail(Conflict, "Wildcards are off for this round")
	}
	for index, player := range r.state.Players {
		if player.ID != actor {
			continue
		}
		hole, err := firstUnplayedHole(player)
		if err != nil {
			return nil, err
		}
		r.state.Players[index].Wildcard = &WildcardResult{hole, outcome}
		return []DomainEvent{WildcardUsed{r.metadata(), actor, hole, outcome}}, nil
	}
	return nil, Fail(Conflict, "No more holes left")
}

func (p PlayerSnapshot) CurrentHole() int {
	if hole, found := p.nextUnplayedHole(); found {
		return hole
	}
	return HoleCount
}

func (p PlayerSnapshot) nextUnplayedHole() (int, bool) {
	for hole := 1; hole <= HoleCount; hole++ {
		if _, played := p.Scores[hole]; !played {
			return hole, true
		}
	}
	return 0, false
}

func firstUnplayedHole(player PlayerSnapshot) (int, error) {
	if player.Wildcard != nil {
		return 0, Fail(Conflict, "Randomise already used")
	}
	if hole, found := player.nextUnplayedHole(); found {
		return hole, nil
	}
	return 0, Fail(Conflict, "No more holes left")
}
