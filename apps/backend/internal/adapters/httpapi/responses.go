package httpapi

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strings"

	"github.com/BenSuskins/pubgolf/backend/internal/adapters/telemetry"
	"github.com/BenSuskins/pubgolf/backend/internal/domain"
	"github.com/google/uuid"
)

func write(writer http.ResponseWriter, status int, value any) {
	if value == nil {
		writer.WriteHeader(status)
		return
	}
	writer.Header().Set("Content-Type", "application/json")
	writer.WriteHeader(status)
	if err := json.NewEncoder(writer).Encode(value); err != nil {
		slog.Debug("response interrupted", "error", err)
	}
}

func failure(writer http.ResponseWriter, request *http.Request, err error) {
	status := http.StatusInternalServerError
	message := "Something went wrong — please try again"
	var value *domain.Failure
	if errors.As(err, &value) {
		message = value.Message
		switch value.Kind {
		case domain.Invalid:
			status = http.StatusBadRequest
		case domain.NotFound:
			status = http.StatusNotFound
		case domain.Forbidden:
			status = http.StatusForbidden
			// The message names the player and the game, so it stays out of the log.
			telemetry.Refused(request.Context(), "not allowed in this game")
		case domain.Conflict, domain.StaleVersion, domain.DuplicateCode:
			status = http.StatusConflict
		case domain.Unavailable:
			status = http.StatusServiceUnavailable
		}
	}
	if status == http.StatusInternalServerError {
		slog.ErrorContext(request.Context(), "request failed", "error", err)
	}
	write(writer, status, errorResponse{Message: message})
}

func body(writer http.ResponseWriter, request *http.Request, value any) bool {
	decoder := json.NewDecoder(http.MaxBytesReader(writer, request.Body, 1<<20))
	if err := decoder.Decode(value); err != nil {
		write(writer, http.StatusBadRequest, errorResponse{Message: "Malformed request body"})
		return false
	}
	var extra any
	if err := decoder.Decode(&extra); err != io.EOF {
		write(writer, http.StatusBadRequest, errorResponse{Message: "Malformed request body"})
		return false
	}
	return true
}

func actor(writer http.ResponseWriter, request *http.Request) (string, bool) {
	identifier := request.Header.Get("PubGolf-Player-Id")
	if identifier == "" {
		telemetry.Refused(request.Context(), "missing player ID")
		write(writer, http.StatusUnauthorized, errorResponse{Message: "Missing required header: PubGolf-Player-Id"})
		return "", false
	}
	if !validUUID(identifier) {
		telemetry.Refused(request.Context(), "malformed player ID")
		write(
			writer,
			http.StatusUnauthorized,
			errorResponse{Message: "Invalid player ID format in header: " + identifier},
		)
		return "", false
	}
	return strings.ToLower(identifier), true
}

func validUUID(value string) bool {
	return len(value) == 36 && uuid.Validate(value) == nil
}

func respondGame(writer http.ResponseWriter, request *http.Request, game *domain.Round, err error) {
	if err != nil {
		failure(writer, request, err)
		return
	}
	write(writer, http.StatusOK, stateResponse(game.Snapshot()))
}
