package httpapi

import (
	"net/http"
	"strings"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *server) create(writer http.ResponseWriter, request *http.Request) {
	var input createGameRequest
	if !body(writer, request, &input) {
		return
	}
	if input.Host == nil {
		write(writer, http.StatusBadRequest, errorResponse{Message: "Malformed request body"})
		return
	}
	game, err := s.rounds.CreateRound(request.Context(), *input.Host, domain.RoundOptions{
		SingleTrack:       input.SingleTrack,
		PenaltiesDisabled: input.PenaltiesDisabled,
		WildcardsDisabled: input.WildcardsDisabled,
	})
	if err != nil {
		failure(writer, request, err)
		return
	}
	write(writer, http.StatusCreated, identityResponse(game, game.Snapshot().Players[0]))
}

func (s *server) join(writer http.ResponseWriter, request *http.Request) {
	var input joinGameRequest
	if !body(writer, request, &input) {
		return
	}
	if input.Name == nil {
		write(writer, http.StatusBadRequest, errorResponse{Message: "Malformed request body"})
		return
	}
	game, err := s.rounds.JoinRound(request.Context(), request.PathValue("code"), *input.Name, input.Rejoin)
	if err != nil {
		failure(writer, request, err)
		return
	}
	for _, player := range game.Snapshot().Players {
		if strings.EqualFold(player.Name, *input.Name) {
			write(writer, http.StatusOK, identityResponse(game, player))
			return
		}
	}
}

func (s *server) state(writer http.ResponseWriter, request *http.Request) {
	game, err := s.rounds.Round(request.Context(), request.PathValue("code"))
	if err != nil {
		failure(writer, request, err)
		return
	}
	write(writer, http.StatusOK, stateResponse(game))
}

func (s *server) score(writer http.ResponseWriter, request *http.Request) {
	var input submitScoreRequest
	if !body(writer, request, &input) {
		return
	}
	if input.Hole == nil || input.Score == nil {
		write(writer, http.StatusBadRequest, errorResponse{Message: "Malformed request body"})
		return
	}
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	_, err := s.rounds.SubmitScore(
		request.Context(),
		request.PathValue("code"),
		identifier,
		*input.Hole,
		*input.Score,
		input.Penalty,
	)
	if err != nil {
		failure(writer, request, err)
		return
	}
	write(writer, http.StatusNoContent, nil)
}

func (s *server) randomise(writer http.ResponseWriter, request *http.Request) {
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	game, err := s.rounds.UseWildcard(request.Context(), request.PathValue("code"), identifier)
	if err != nil {
		failure(writer, request, err)
		return
	}
	for _, player := range game.Snapshot().Players {
		if player.ID == identifier {
			write(writer, http.StatusOK, randomiseResponse{player.Wildcard.Hole, player.Wildcard.Result})
			return
		}
	}
}

func (s *server) complete(writer http.ResponseWriter, request *http.Request) {
	var input updateGameStatusRequest
	if !body(writer, request, &input) {
		return
	}
	if domain.Status(input.Status) != domain.StatusCompleted {
		failure(writer, request, domain.Fail(domain.Invalid, "Only a transition to COMPLETED is supported"))
		return
	}
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	game, err := s.rounds.CompleteRound(request.Context(), request.PathValue("code"), identifier)
	respondGame(writer, request, game, err)
}
