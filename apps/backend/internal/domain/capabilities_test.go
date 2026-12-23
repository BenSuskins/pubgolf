package domain_test

import (
	"testing"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func TestRoundActions(t *testing.T) {
	host := domain.PlayerSnapshot{ID: "host"}
	guest := domain.PlayerSnapshot{ID: "guest", Scores: map[int]domain.RecordedScore{}}
	round := domain.RoundSnapshot{
		HostPlayerID: host.ID,
		Status:       domain.StatusActive,
		Players:      []domain.PlayerSnapshot{host, guest},
	}
	if got := round.CapabilitiesFor(host); !got.CanEditCourse || !got.CanTriggerEvent || !got.CanEndRound {
		t.Fatal(got)
	}
	expected := domain.PlayerCapabilities{CanInvitePlayers: true, CanDrawWildcard: true, CanSubmitScore: true}
	if got := round.CapabilitiesFor(guest); got != expected {
		t.Fatal(got)
	}
	round.ActiveGameplayEvent = &domain.ActiveGameplayEvent{ID: "photo-op"}
	if round.CapabilitiesFor(host).CanTriggerEvent {
		t.Fatal("second event offered")
	}
}

func TestWildcardActions(t *testing.T) {
	host := domain.PlayerSnapshot{ID: "host"}
	guest := domain.PlayerSnapshot{ID: "guest", Scores: map[int]domain.RecordedScore{}}
	round := domain.RoundSnapshot{
		HostPlayerID: host.ID,
		Status:       domain.StatusActive,
		Players:      []domain.PlayerSnapshot{host, guest},
	}
	round.WildcardsDisabled = true
	if round.CapabilitiesFor(guest).CanDrawWildcard {
		t.Fatal("disabled draw offered")
	}
	round.WildcardsDisabled = false
	host.Wildcard = &domain.WildcardResult{Hole: 1}
	if round.CapabilitiesFor(host).CanDrawWildcard {
		t.Fatal("second draw offered")
	}
	for hole := 1; hole <= domain.HoleCount; hole++ {
		guest.Scores[hole] = domain.RecordedScore{Value: 0}
	}
	if got := round.CapabilitiesFor(guest); got.CanDrawWildcard || !got.CanSubmitScore {
		t.Fatal(got)
	}
	round.Status = domain.StatusCompleted
	if got := round.CapabilitiesFor(host); got != (domain.PlayerCapabilities{}) {
		t.Fatal(got)
	}
}
