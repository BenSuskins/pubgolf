package domain

import "time"

func (round Round) SubmitScore(
	actor string,
	hole HoleNumber,
	score Score,
	penalty string,
	playedAt time.Time,
) (Round, []DomainEvent, error) {
	if _, err := NewHoleNumber(hole.Value()); err != nil {
		return round, nil, err
	}
	definition, found := FindPenalty(penalty)
	if penalty != "" && !found {
		return round, nil, Fail(Invalid, "Malformed request body")
	}
	if err := round.RequirePlayer(actor); err != nil {
		return round, nil, err
	}
	if err := round.requireActive("Cannot submit score to completed game"); err != nil {
		return round, nil, err
	}
	if found {
		if round.state.PenaltiesDisabled {
			return round, nil, Fail(Conflict, "Penalties are off for this round")
		}
		score = Score{definition.Points}
	}
	round = round.copy()
	for index := range round.state.Players {
		if round.state.Players[index].ID == actor {
			round.state.Players[index] = scoredPlayer(round.state.Players[index], hole, score, penalty, playedAt)
		}
	}
	return round, []DomainEvent{ScoreSubmitted{round.metadata(), actor, hole, score, penalty}}, nil
}

func scoredPlayer(player PlayerSnapshot, hole HoleNumber, score Score, penalty string, at time.Time) PlayerSnapshot {
	player.Scores[hole.Value()] = RecordedScore{score.Value(), at}
	delete(player.Penalties, hole.Value())
	if penalty != "" {
		player.Penalties[hole.Value()] = penalty
	}
	return player
}

func (round Round) UseWildcard(actor, outcome string) (Round, []DomainEvent, error) {
	if err := round.RequirePlayer(actor); err != nil {
		return round, nil, err
	}
	if err := round.requireActive("Cannot randomise on completed game"); err != nil {
		return round, nil, err
	}
	if round.state.WildcardsDisabled {
		return round, nil, Fail(Conflict, "Wildcards are off for this round")
	}
	round = round.copy()
	for index, player := range round.state.Players {
		if player.ID != actor {
			continue
		}
		hole, err := firstUnplayedHole(player)
		if err != nil {
			return round, nil, err
		}
		round.state.Players[index].Wildcard = &WildcardResult{hole.Value(), outcome}
		return round, []DomainEvent{WildcardUsed{round.metadata(), actor, hole, outcome}}, nil
	}
	return round, nil, Fail(Conflict, "No more holes left")
}

func (player PlayerSnapshot) CurrentHole() int {
	if hole, found := player.nextUnplayedHole(); found {
		return hole
	}
	return 9
}

func (player PlayerSnapshot) nextUnplayedHole() (int, bool) {
	for hole := 1; hole <= 9; hole++ {
		if _, played := player.Scores[hole]; !played {
			return hole, true
		}
	}
	return 0, false
}

func firstUnplayedHole(player PlayerSnapshot) (HoleNumber, error) {
	if player.Wildcard != nil {
		return HoleNumber{}, Fail(Conflict, "Randomise already used")
	}
	if hole, found := player.nextUnplayedHole(); found {
		return NewHoleNumber(hole)
	}
	return HoleNumber{}, Fail(Conflict, "No more holes left")
}
