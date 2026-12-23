package domain

// PlayerCapabilities describes the actions offered by the round UI.
// Mutations still validate the actor and current state independently.
type PlayerCapabilities struct {
	CanSubmitScore   bool
	CanDrawWildcard  bool
	CanInvitePlayers bool
	CanEditCourse    bool
	CanTriggerEvent  bool
	CanEndRound      bool
}

func (r RoundSnapshot) CapabilitiesFor(player PlayerSnapshot) PlayerCapabilities {
	if r.Status != StatusActive {
		return PlayerCapabilities{}
	}
	host := player.ID == r.HostPlayerID
	_, drawError := firstUnplayedHole(player)
	return PlayerCapabilities{
		CanSubmitScore:   true,
		CanDrawWildcard:  !r.WildcardsDisabled && drawError == nil,
		CanInvitePlayers: true,
		CanEditCourse:    host,
		CanTriggerEvent:  host && r.ActiveGameplayEvent == nil,
		CanEndRound:      host,
	}
}
