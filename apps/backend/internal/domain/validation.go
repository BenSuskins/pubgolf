package domain

import (
	"math"
	"strings"
)

// HoleCount is the number of holes, and so of pubs, in every round.
const HoleCount = 9

// MinimumScore and MaximumScore limit the score for one hole.
const (
	MinimumScore = -10
	MaximumScore = 10
)

func validateHole(hole int) error {
	if hole < 1 || hole > HoleCount {
		return Fail(Invalid, "Invalid hole or score")
	}
	return nil
}

func validateScore(hole, score int) error {
	if err := validateHole(hole); err != nil {
		return err
	}
	if score < MinimumScore || score > MaximumScore {
		return Fail(Invalid, "Invalid hole or score")
	}
	return nil
}

func validatePlayerName(name string) error {
	if strings.TrimSpace(name) == "" {
		return Fail(Invalid, "Validation failed: name: Name must not be blank")
	}
	return nil
}

func validateLocation(latitude, longitude float64) error {
	if !validCoordinate(latitude, 90) || !validCoordinate(longitude, 180) {
		return Fail(Invalid, "Invalid pub name or coordinates")
	}
	return nil
}

func validCoordinate(value, limit float64) bool {
	return !math.IsNaN(value) && !math.IsInf(value, 0) && value >= -limit && value <= limit
}
