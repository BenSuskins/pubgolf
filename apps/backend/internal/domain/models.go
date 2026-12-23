package domain

import "time"

// Round is one game of pub golf. Its methods check every rule before changing anything,
// and return the events that describe the change.
type Round struct{ state RoundSnapshot }

// Status says whether a round is still being played.
type Status string

const (
	StatusActive    Status = "ACTIVE"
	StatusCompleted Status = "COMPLETED"
)

// RoundSnapshot is a copy of a round's state, safe to read, store or send.
type RoundSnapshot struct {
	ID                  string
	Code                string
	Status              Status
	HostPlayerID        string
	Version             int64
	PenaltiesDisabled   bool
	WildcardsDisabled   bool
	Players             []PlayerSnapshot
	ActiveGameplayEvent *ActiveGameplayEvent
	Holes               []CourseHoleSnapshot
	PubRoute            PubRouteSnapshot
}
type PlayerSnapshot struct {
	ID        string
	Name      string
	Scores    map[int]RecordedScore
	Penalties map[int]string
	Wildcard  *WildcardResult
}
type RecordedScore struct {
	Value int
	At    time.Time
}
type WildcardResult struct {
	Hole   int
	Result string
}
type ActiveGameplayEvent struct {
	ID, Title, Description string
	ActivatedAt            time.Time
}
type CourseHoleSnapshot struct {
	Hole, Par int
	Drinks    []DrinkChoiceSnapshot
}
type (
	DrinkChoiceSnapshot struct{ TrackName, Name string }
	PubSnapshot         struct {
		Hole                int
		Name                string
		Latitude, Longitude float64
	}
)

type PubRouteGeometry struct {
	Type        string
	Coordinates [][]float64
}
type PubRouteSnapshot struct {
	Pubs     []PubSnapshot
	Geometry *PubRouteGeometry
}
type Place struct {
	Name                string
	Latitude, Longitude float64
}
