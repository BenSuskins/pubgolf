package httpapi

import (
	"net/http"
	"strings"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (server *server) create(writer http.ResponseWriter, request *http.Request) {
	var input createGameRequest
	if !body(writer, request, &input) {
		return
	}
	if input.Host == nil {
		write(writer, 400, errorResponse{Message: "Malformed request body"})
		return
	}
	game, err := server.commands.CreateConfiguredRound(request.Context(), *input.Host, domain.RoundOptions{
		SingleTrack:       input.SingleTrack,
		PenaltiesDisabled: input.PenaltiesDisabled,
		WildcardsDisabled: input.WildcardsDisabled,
	})
	if err != nil {
		failure(writer, err)
		return
	}
	write(writer, 201, identityResponse(game, game.Snapshot().Players[0]))
}

func (server *server) join(writer http.ResponseWriter, request *http.Request) {
	var input joinGameRequest
	if !body(writer, request, &input) {
		return
	}
	if input.Name == nil {
		write(writer, 400, errorResponse{Message: "Malformed request body"})
		return
	}
	game, err := server.commands.JoinRound(request.Context(), request.PathValue("code"), *input.Name, input.Rejoin)
	if err != nil {
		failure(writer, err)
		return
	}
	for _, player := range game.Snapshot().Players {
		if strings.EqualFold(player.Name, *input.Name) {
			write(writer, 200, identityResponse(game, player))
			return
		}
	}
}

func (server *server) state(writer http.ResponseWriter, request *http.Request) {
	game, err := server.queries.GetRound(request.Context(), request.PathValue("code"))
	if err != nil {
		failure(writer, err)
		return
	}
	write(writer, 200, stateResponse(game))
}

func (server *server) score(writer http.ResponseWriter, request *http.Request) {
	var input submitScoreRequest
	if !body(writer, request, &input) {
		return
	}
	if input.Hole == nil || input.Score == nil {
		write(writer, 400, errorResponse{Message: "Malformed request body"})
		return
	}
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	_, err := server.commands.SubmitScore(
		request.Context(),
		request.PathValue("code"),
		identifier,
		*input.Hole,
		*input.Score,
		input.Penalty,
	)
	if err != nil {
		failure(writer, err)
		return
	}
	write(writer, 204, nil)
}

func (server *server) randomise(writer http.ResponseWriter, request *http.Request) {
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	game, err := server.commands.UseWildcard(request.Context(), request.PathValue("code"), identifier)
	if err != nil {
		failure(writer, err)
		return
	}
	for _, player := range game.Snapshot().Players {
		if player.ID == identifier {
			write(writer, 200, randomiseResponse{player.Wildcard.Hole, player.Wildcard.Result})
			return
		}
	}
}

func (server *server) complete(writer http.ResponseWriter, request *http.Request) {
	var input updateGameStatusRequest
	if !body(writer, request, &input) {
		return
	}
	if input.Status != "COMPLETED" {
		failure(writer, domain.Fail(domain.Invalid, "Only a transition to COMPLETED is supported"))
		return
	}
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	game, err := server.commands.CompleteRound(request.Context(), request.PathValue("code"), identifier)
	respondGame(writer, game, err)
}
