package httpapi

import (
	"net/http"

	"github.com/getkin/kin-openapi/openapi3"
)

type endpoint struct {
	pattern        string
	operationID    string
	summary        string
	handler        http.HandlerFunc
	request        any
	response       any
	status         int
	playerIdentity bool
	documentation  endpointDocumentation
}

type endpointDocumentation struct {
	parameters openapi3.Parameters
	stream     bool
	failures   []int
}

func (s *server) endpoints() []endpoint {
	endpoints := s.gameEndpoints()
	endpoints = append(endpoints, s.gameplayEndpoints()...)
	endpoints = append(endpoints, s.courseEndpoints()...)
	return append(endpoints, s.configurationEndpoints()...)
}

func (s *server) gameEndpoints() []endpoint {
	return []endpoint{
		{
			"POST /api/v1/games",
			"createGame",
			"Create a game",
			s.create,
			createGameRequest{},
			gameIdentityResponse{},
			http.StatusCreated,
			false,
			endpointDocumentation{},
		},
		{
			"POST /api/v1/games/{code}/players",
			"joinGame",
			"Join or rejoin a game",
			s.join,
			joinGameRequest{},
			gameIdentityResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{},
		},
		{
			"GET /api/v1/games/{code}",
			"gameState",
			"Read the game state",
			s.state,
			nil,
			gameResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{},
		},
		{
			"POST /api/v1/games/{code}/scores",
			"submitScore",
			"Submit a score",
			s.score,
			submitScoreRequest{},
			nil,
			http.StatusNoContent,
			true,
			endpointDocumentation{},
		},
		{
			"POST /api/v1/games/{code}/randomise",
			"randomise",
			"Randomise a player",
			s.randomise,
			nil,
			randomiseResponse{},
			http.StatusOK,
			true,
			endpointDocumentation{},
		},
	}
}

func (s *server) gameplayEndpoints() []endpoint {
	return []endpoint{
		{
			"PATCH /api/v1/games/{code}",
			"updateGameStatus",
			"Complete a game",
			s.complete,
			updateGameStatusRequest{},
			gameResponse{},
			http.StatusOK,
			true,
			endpointDocumentation{},
		},
		{
			"GET /api/v1/games/{code}/events",
			"getAvailableEvents",
			"List gameplay events",
			s.events,
			nil,
			eventsResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{failures: []int{http.StatusBadRequest}},
		},
		{
			"GET /api/v1/games/{code}/events/active",
			"getActiveEvent",
			"Read the active gameplay event",
			s.activeEvent,
			nil,
			activeEventStateResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{},
		},
		{
			"PUT /api/v1/games/{code}/active-event",
			"setActiveEvent",
			"Activate a gameplay event",
			s.activateEvent,
			activateEventRequest{},
			gameResponse{},
			http.StatusOK,
			true,
			endpointDocumentation{},
		},
		{
			"PUT /api/v1/games/{code}/active-event/custom",
			"setCustomActiveEvent",
			"Activate a custom gameplay event",
			s.customEvent,
			customEventRequest{},
			gameResponse{},
			http.StatusOK,
			true,
			endpointDocumentation{},
		},
	}
}

func (s *server) courseEndpoints() []endpoint {
	return []endpoint{
		{
			"DELETE /api/v1/games/{code}/active-event",
			"deleteActiveEvent",
			"End the active gameplay event",
			s.endEvent,
			nil,
			gameResponse{},
			http.StatusOK,
			true,
			endpointDocumentation{},
		},
		{
			"PUT /api/v1/games/{code}/holes",
			"setHoles",
			"Set the course",
			s.course,
			setCourseRequest{},
			gameResponse{},
			http.StatusOK,
			true,
			endpointDocumentation{},
		},
		{
			"PUT /api/v1/games/{code}/pubs",
			"setPubs",
			"Set the pub route",
			s.pubs,
			setPubsRequest{},
			nil,
			http.StatusCreated,
			true,
			endpointDocumentation{},
		},
		{
			"GET /api/v1/games/{code}/route",
			"getRoute",
			"Read the pub route",
			s.route,
			nil,
			routeResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{},
		},
		{
			"GET /api/v1/games/{code}/stream",
			"streamGameState",
			"Stream committed game snapshots",
			s.stream,
			nil,
			nil,
			http.StatusOK,
			false,
			endpointDocumentation{stream: true, failures: []int{http.StatusNotFound, http.StatusInternalServerError}},
		},
	}
}

func (s *server) configurationEndpoints() []endpoint {
	return []endpoint{
		{
			"GET /api/v1/config/round",
			"roundConfiguration",
			"Read default course, scoring limits and round options",
			s.roundConfiguration,
			nil,
			roundConfigResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{},
		},
		{
			"GET /api/v1/config/routes",
			"routes",
			"Read the default course",
			s.configuredCourse,
			nil,
			routesResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{failures: []int{http.StatusBadRequest}},
		},
		{
			"GET /api/v1/config/randomise-options",
			"randomiseOptions",
			"List randomise outcomes",
			s.randomiseOptions,
			nil,
			randomiseOptionsResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{failures: []int{http.StatusBadRequest}},
		},
		{
			"GET /api/v1/config/penalty-options",
			"penaltyOptions",
			"List penalties",
			s.penaltyOptions,
			nil,
			penaltyOptionsResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{failures: []int{http.StatusBadRequest}},
		},
		{
			"GET /api/v1/places/search",
			"search",
			"Search for places",
			s.search,
			nil,
			[]placeResponse{},
			http.StatusOK,
			false,
			endpointDocumentation{
				parameters: placeSearchParameters(),
				failures:   []int{http.StatusBadRequest, http.StatusServiceUnavailable, http.StatusInternalServerError},
			},
		},
	}
}
