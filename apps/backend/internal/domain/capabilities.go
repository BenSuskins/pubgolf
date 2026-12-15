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

func (round RoundSnapshot) CapabilitiesFor(player PlayerSnapshot) PlayerCapabilities {
	if round.Status != "ACTIVE" {
		return PlayerCapabilities{}
	}
	host := player.ID == round.HostPlayerID
	_, drawError := firstUnplayedHole(player)
	return PlayerCapabilities{
		CanSubmitScore:   true,
		CanDrawWildcard:  !round.WildcardsDisabled && drawError == nil,
		CanInvitePlayers: true,
		CanEditCourse:    host,
		CanTriggerEvent:  host && round.ActiveGameplayEvent == nil,
		CanEndRound:      host,
	}
}
