package httpapi

import (
	"net/http"
	"strings"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *server) events(writer http.ResponseWriter, request *http.Request) {
	write(writer, http.StatusOK, eventsResponse{Events: eventOptions()})
}

func eventOptions() []eventOptionResponse {
	events := make([]eventOptionResponse, 0, len(domain.AvailableGameplayEvents()))
	for _, event := range domain.AvailableGameplayEvents() {
		events = append(events, eventOptionResponse{ID: event.ID, Title: event.Title, Description: event.Description})
	}
	return events
}

func (s *server) activeEvent(writer http.ResponseWriter, request *http.Request) {
	game, err := s.rounds.Round(request.Context(), request.PathValue("code"))
	if err != nil {
		failure(writer, request, err)
		return
	}
	write(writer, http.StatusOK, activeEventStateResponse{ActiveEvent: eventResponse(game.ActiveGameplayEvent)})
}

func (s *server) activateEvent(writer http.ResponseWriter, request *http.Request) {
	var input activateEventRequest
	if !body(writer, request, &input) {
		return
	}
	if strings.TrimSpace(input.EventID) == "" {
		failure(writer, request, domain.Fail(domain.Invalid, "Validation failed: eventId: Event ID must not be blank"))
		return
	}
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	game, err := s.rounds.ActivateGameplayEvent(
		request.Context(),
		request.PathValue("code"),
		identifier,
		input.EventID,
	)
	respondGame(writer, request, game, err)
}

func (s *server) customEvent(writer http.ResponseWriter, request *http.Request) {
	var input customEventRequest
	if !body(writer, request, &input) {
		return
	}
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	game, err := s.rounds.ActivateCustomGameplayEvent(
		request.Context(),
		request.PathValue("code"),
		identifier,
		input.Title,
		input.Description,
	)
	respondGame(writer, request, game, err)
}

func (s *server) endEvent(writer http.ResponseWriter, request *http.Request) {
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	game, err := s.rounds.EndGameplayEvent(request.Context(), request.PathValue("code"), identifier)
	respondGame(writer, request, game, err)
}
