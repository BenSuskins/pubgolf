package domain_test

import (
	"testing"
	"time"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func newPlayerName(t *testing.T, value string) domain.PlayerName {
	t.Helper()
	name, err := domain.NewPlayerName(value)
	if err != nil {
		t.Fatal(err)
	}
	return name
}

func newHoleNumber(t *testing.T, value int) domain.HoleNumber {
	t.Helper()
	hole, err := domain.NewHoleNumber(value)
	if err != nil {
		t.Fatal(err)
	}
	return hole
}

func newScore(t *testing.T, value int) domain.Score {
	t.Helper()
	score, err := domain.NewScore(value)
	if err != nil {
		t.Fatal(err)
	}
	return score
}

func newGame(t *testing.T) *domain.Round {
	t.Helper()
	name := newPlayerName(t, "Alice")
	game, events, err := domain.NewRound("game", "PAR001", "host", name)
	if err != nil || len(events) != 1 {
		t.Fatal(events, err)
	}
	return game
}

func submit(t *testing.T, game *domain.Round, score int, penalty string) []domain.DomainEvent {
	t.Helper()
	hole := newHoleNumber(t, 1)
	value := newScore(t, score)
	events, err := game.SubmitScore("host", hole, value, penalty, time.Unix(42, 0).UTC())
	if err != nil {
		t.Fatal(err)
	}
	return events
}

func TestScoreReplacesPenalty(t *testing.T) {
	game := newGame(t)
	submit(t, game, 2, "SKIP")
	if game.Snapshot().Players[0].Scores[1].Value != 5 {
		t.Fatal("skip must score five")
	}
	events := submit(t, game, 0, "")
	state := game.Snapshot()
	if state.Players[0].Scores[1].Value != 0 || len(state.Players[0].Penalties) != 0 {
		t.Fatal("zero is played and removes penalty")
	}
	fact, ok := events[0].(domain.ScoreSubmitted)
	if !ok || fact.Score.Value() != 0 || fact.Hole.Value() != 1 {
		t.Fatal(events)
	}
}

func TestSnapshotCannotChangeAggregateState(t *testing.T) {
	game := newGame(t)
	submit(t, game, 2, "")
	snapshot := game.Snapshot()
	snapshot.Players[0].Name = "Changed"
	snapshot.Players[0].Scores[1] = domain.RecordedScore{Value: 9}
	snapshot.Players = append(snapshot.Players, domain.PlayerSnapshot{ID: "intruder"})
	state := game.Snapshot()
	if len(state.Players) != 1 || state.Players[0].Name != "Alice" || state.Players[0].Scores[1].Value != 2 {
		t.Fatal("snapshot aliases aggregate")
	}
}

func TestGameLifecycleAndHostRules(t *testing.T) {
	game := newGame(t)
	name := newPlayerName(t, "Bob")
	_, err := game.Join(name, "bob", false)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = game.Complete("bob"); err == nil {
		t.Fatal("non-host completed game")
	}
	_, err = game.Complete("host")
	if err != nil || game.Snapshot().Status != "COMPLETED" {
		t.Fatal(err)
	}
	if _, err = game.Join(name, "other", false); err == nil {
		t.Fatal("joined completed game")
	}
	hole := newHoleNumber(t, 1)
	score := newScore(t, 1)
	if _, err = game.SubmitScore("host", hole, score, "", time.Now()); err == nil {
		t.Fatal("scored completed game")
	}
}

func TestRandomiseUsesFirstUnplayedHoleAndOnlyOnce(t *testing.T) {
	game := newGame(t)
	submit(t, game, 0, "")
	_, err := game.UseWildcard("host", "Tequila")
	if err != nil {
		t.Fatal(err)
	}
	if game.Snapshot().Players[0].Wildcard.Hole != 2 {
		t.Fatal("zero must count as played")
	}
	if _, err = game.UseWildcard("host", "Wine"); err == nil {
		t.Fatal("randomised twice")
	}
}

func TestCourseAndGameplayEventRules(t *testing.T) {
	game := newGame(t)
	holes := domain.DefaultCourse().Holes()
	holes[0].Par = 0
	if _, err := domain.NewCourse(holes); err == nil {
		t.Fatal("accepted zero par")
	}
	holes = domain.DefaultCourse().Holes()
	holes[0].Drinks[0].TrackName = " "
	if _, err := domain.NewCourse(holes); err == nil {
		t.Fatal("accepted blank track")
	}
	_, err := game.ActivateGameplayEvent("host", "photo-op", time.Now())
	if err != nil {
		t.Fatal(err)
	}
	if _, err = game.ActivateGameplayEvent("host", "speed-round", time.Now()); err == nil {
		t.Fatal("replaced active event")
	}
	_, err = game.Complete("host")
	if err != nil {
		t.Fatal(err)
	}
	if game.Snapshot().ActiveGameplayEvent != nil {
		t.Fatal("retained event")
	}
}

func TestRestorationValidatesAndCopiesSnapshot(t *testing.T) {
	original := newGame(t)
	submit(t, original, 0, "")
	snapshot := original.Snapshot()
	restored, err := domain.RestoreRound(snapshot)
	if err != nil {
		t.Fatal(err)
	}
	snapshot.Players[0].Scores[1] = domain.RecordedScore{Value: 8}
	if restored.Snapshot().Players[0].Scores[1].Value != 0 {
		t.Fatal("restored state aliases input")
	}
	invalid := original.Snapshot()
	invalid.Players[0].Scores[0] = domain.RecordedScore{Value: 2}
	if _, err := domain.RestoreRound(invalid); err == nil {
		t.Fatal("restored invalid hole")
	}
	invalid = original.Snapshot()
	invalid.Players[0].Name = " "
	if _, err := domain.RestoreRound(invalid); err == nil {
		t.Fatal("restored blank player")
	}
}

func TestCourseAndPubRouteAreDefensiveValues(t *testing.T) {
	game := newGame(t)
	course := domain.DefaultCourse()
	_, err := game.SetCourse("host", course)
	if err != nil {
		t.Fatal(err)
	}
	holes := course.Holes()
	holes[0].Drinks[0].Name = "Changed"
	if game.Course().Holes()[0].Drinks[0].Name != "Tequila" {
		t.Fatal("course aliases input")
	}
	pubs := make([]domain.PubSnapshot, domain.HoleCount)
	for index := range pubs {
		pubs[index] = domain.PubSnapshot{Name: "Pub", Latitude: 51, Longitude: 0.1}
	}
	geometry := &domain.PubRouteGeometry{Type: "LineString", Coordinates: [][]float64{{0.1, 51}, {0.2, 52}}}
	route, err := domain.NewPubRoute(pubs, geometry)
	if err != nil {
		t.Fatal(err)
	}
	_, err = game.SetPubRoute("host", route)
	if err != nil {
		t.Fatal(err)
	}
	geometry.Coordinates[0][0] = 99
	pubs[0].Name = "Changed"
	snapshot := game.Snapshot()
	snapshot.PubRoute.Geometry.Coordinates[1][0] = 99
	state := game.Snapshot()
	if state.PubRoute.Pubs[0].Name != "Pub" || state.PubRoute.Geometry.Coordinates[0][0] != 0.1 ||
		state.PubRoute.Geometry.Coordinates[1][0] != 0.2 {
		t.Fatal("pub route aliases input or snapshot")
	}
}

func TestAggregateRejectsUninitialisedValues(t *testing.T) {
	game := newGame(t)
	if _, err := game.SubmitScore("host", domain.HoleNumber{}, domain.Score{}, "", time.Now()); err == nil {
		t.Fatal("accepted uninitialised hole")
	}
	if _, err := game.SetCourse("host", domain.Course{}); err == nil {
		t.Fatal("accepted empty course")
	}
	if _, err := game.SetPubRoute("host", domain.PubRoute{}); err == nil {
		t.Fatal("accepted empty route")
	}
}

func TestPlayerCurrentHoleUsesPlayedScores(t *testing.T) {
	player := domain.PlayerSnapshot{Scores: map[int]domain.RecordedScore{1: {Value: 0}, 3: {Value: 4}}}
	if hole := player.CurrentHole(); hole != 2 {
		t.Fatalf("want hole 2, got %d", hole)
	}
	for hole := 1; hole <= domain.HoleCount; hole++ {
		player.Scores[hole] = domain.RecordedScore{Value: 0}
	}
	if hole := player.CurrentHole(); hole != domain.HoleCount {
		t.Fatalf("want hole 9 for a complete scorecard, got %d", hole)
	}
}

func TestStandingsRankTiesAndUseZeroScores(t *testing.T) {
	game := domain.RoundSnapshot{Players: []domain.PlayerSnapshot{
		{ID: "last", Scores: map[int]domain.RecordedScore{1: {Value: 5}}},
		{ID: "first", Scores: map[int]domain.RecordedScore{1: {Value: 0}}},
		{ID: "tied", Scores: map[int]domain.RecordedScore{1: {Value: 0}}},
	}}
	standings := game.Standings()
	if standings[0].Player.ID != "first" || standings[0].Rank != 1 || standings[0].HolesPlayed != 1 ||
		standings[1].Player.ID != "tied" || standings[1].Rank != 1 ||
		standings[2].Player.ID != "last" || standings[2].Rank != 3 {
		t.Fatalf("unexpected standings: %+v", standings)
	}
}

func TestStandingsKeepTiedPlayersTogetherAndOrderByHolesPlayed(t *testing.T) {
	game := domain.RoundSnapshot{Players: []domain.PlayerSnapshot{
		{ID: "one", Scores: map[int]domain.RecordedScore{1: {Value: 1}}},
		{ID: "two", Scores: map[int]domain.RecordedScore{1: {Value: 1}, 2: {Value: 3}}},
	}}
	standings := game.Standings()
	if standings[0].Player.ID != "two" || standings[0].Rank != 1 || standings[1].Rank != 1 {
		t.Fatalf("unexpected tied standings: %+v", standings)
	}
}

func TestConfiguredRoundRules(t *testing.T) {
	name := newPlayerName(t, "Sam")
	game, _, err := domain.NewConfiguredRound("game", "PAR001", "host", name, domain.RoundOptions{
		SingleTrack: true, PenaltiesDisabled: true, WildcardsDisabled: true,
	})
	if err != nil {
		t.Fatal(err)
	}
	holes := game.Snapshot().Holes
	if len(holes) != domain.HoleCount {
		t.Fatal("missing course")
	}
	for _, h := range holes {
		if len(h.Drinks) != 1 || h.Drinks[0].TrackName != "Route A" {
			t.Fatalf("unexpected tracks on hole %d", h.Hole)
		}
	}
	hole := newHoleNumber(t, 1)
	score := newScore(t, 2)
	if _, err = game.SubmitScore("host", hole, score, "SKIP", time.Now()); err == nil {
		t.Fatal("disabled penalty accepted")
	}
	if _, err = game.UseWildcard("host", "Double Score"); err == nil {
		t.Fatal("disabled wildcard accepted")
	}
	if _, err = game.SubmitScore("host", hole, score, "", time.Now()); err != nil {
		t.Fatal(err)
	}
}
