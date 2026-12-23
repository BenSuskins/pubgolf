package domain

// RestoreRound rebuilds a round from stored state, and fails if that state breaks the rules.
func RestoreRound(snapshot RoundSnapshot) (*Round, error) {
	snapshot = snapshot.Clone()
	if snapshot.Status != StatusActive && snapshot.Status != StatusCompleted {
		return nil, Fail(Invalid, "Invalid game status")
	}
	if snapshot.Version < 0 {
		return nil, Fail(Invalid, "Invalid game version")
	}
	if err := restorePlayers(&snapshot); err != nil {
		return nil, err
	}
	if err := restoreCourse(&snapshot); err != nil {
		return nil, err
	}
	if err := restorePubRoute(&snapshot); err != nil {
		return nil, err
	}
	if snapshot.ActiveGameplayEvent != nil {
		event, err := normaliseGameplayEvent(*snapshot.ActiveGameplayEvent)
		if err != nil {
			return nil, err
		}
		snapshot.ActiveGameplayEvent = &event
	}
	return &Round{snapshot}, nil
}

func restorePlayers(snapshot *RoundSnapshot) error {
	identifiers := map[string]bool{}
	for index, player := range snapshot.Players {
		if identifiers[player.ID] {
			return Fail(Invalid, "Duplicate player identity")
		}
		identifiers[player.ID] = true
		if err := validatePlayerName(player.Name); err != nil {
			return err
		}
		if err := validateRecordedScores(player); err != nil {
			return err
		}
		if player.Scores == nil {
			player.Scores = map[int]RecordedScore{}
		}
		if player.Penalties == nil {
			player.Penalties = map[int]string{}
		}
		snapshot.Players[index] = player
	}
	if !identifiers[snapshot.HostPlayerID] {
		return Fail(Invalid, "Host must belong to the game")
	}
	return nil
}

func validateRecordedScores(player PlayerSnapshot) error {
	for hole, score := range player.Scores {
		if err := validateScore(hole, score.Value); err != nil {
			return err
		}
	}
	for hole, penalty := range player.Penalties {
		if _, exists := player.Scores[hole]; !exists {
			return Fail(Invalid, "Penalty requires a score")
		}
		if _, found := FindPenalty(penalty); !found {
			return Fail(Invalid, "Invalid penalty")
		}
	}
	if player.Wildcard != nil {
		return validateHole(player.Wildcard.Hole)
	}
	return nil
}

func restoreCourse(snapshot *RoundSnapshot) error {
	if len(snapshot.Holes) == 0 {
		return nil
	}
	course, err := NewCourse(snapshot.Holes)
	if err != nil {
		return err
	}
	snapshot.Holes = course.Holes()
	return nil
}

func restorePubRoute(snapshot *RoundSnapshot) error {
	if len(snapshot.PubRoute.Pubs) == 0 {
		if snapshot.PubRoute.Geometry != nil {
			return Fail(Invalid, "Route geometry requires pubs")
		}
		return nil
	}
	route, err := NewPubRoute(snapshot.PubRoute.Pubs, snapshot.PubRoute.Geometry)
	if err != nil {
		return err
	}
	snapshot.PubRoute = route.Snapshot()
	return nil
}
