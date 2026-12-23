package domain

type (
	// DomainEvent records a completed change to a round. It is not an in-game event; see GameplayEvent.
	DomainEvent   interface{ isDomainEvent() }
	eventMetadata struct{ RoundID, RoundCode string }
)

func (eventMetadata) isDomainEvent() {}

type (
	RoundCreated struct{ eventMetadata }
	PlayerJoined struct {
		eventMetadata
		PlayerID string
	}
)

type ScoreSubmitted struct {
	eventMetadata
	PlayerID string
	Hole     int
	Score    int
	Penalty  string
}
type WildcardUsed struct {
	eventMetadata
	PlayerID string
	Hole     int
	Outcome  string
}
type (
	RoundCompleted         struct{ eventMetadata }
	CourseChanged          struct{ eventMetadata }
	GameplayEventActivated struct {
		eventMetadata
		GameplayEventID string
	}
)

type (
	GameplayEventEnded struct{ eventMetadata }
	PubRouteChanged    struct{ eventMetadata }
)

func (r *Round) metadata() eventMetadata { return eventMetadata{r.state.ID, r.state.Code} }
