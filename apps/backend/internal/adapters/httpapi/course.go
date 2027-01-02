package httpapi

import (
	"net/http"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *server) course(writer http.ResponseWriter, request *http.Request) {
	var input setCourseRequest
	if !body(writer, request, &input) {
		return
	}
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	course := make([]domain.CourseHoleSnapshot, 0, len(input.Holes))
	for _, hole := range input.Holes {
		course = append(
			course,
			domain.CourseHoleSnapshot{
				Hole:   hole.Hole,
				Par:    hole.Par,
				Drinks: []domain.DrinkChoiceSnapshot(hole.Drinks),
			},
		)
	}
	game, err := s.rounds.SetCourse(request.Context(), request.PathValue("code"), identifier, course)
	respondGame(writer, request, game, err)
}

func (s *server) pubs(writer http.ResponseWriter, request *http.Request) {
	var input setPubsRequest
	if !body(writer, request, &input) {
		return
	}
	identifier, ok := actor(writer, request)
	if !ok {
		return
	}
	pubs := make([]domain.PubSnapshot, 0, len(input.Pubs))
	for _, pub := range input.Pubs {
		pubs = append(pubs, domain.PubSnapshot{Name: pub.Name, Latitude: pub.Latitude, Longitude: pub.Longitude})
	}
	_, err := s.rounds.SetPubRoute(request.Context(), request.PathValue("code"), identifier, pubs)
	if err != nil {
		failure(writer, request, err)
		return
	}
	write(writer, http.StatusCreated, nil)
}

func (s *server) route(writer http.ResponseWriter, request *http.Request) {
	game, err := s.rounds.Round(request.Context(), request.PathValue("code"))
	if err != nil {
		failure(writer, request, err)
		return
	}
	pubs := make([]pubResponse, 0, len(game.PubRoute.Pubs))
	for _, pub := range game.PubRoute.Pubs {
		pubs = append(pubs, pubResponse{pub.Hole, pub.Name, pub.Latitude, pub.Longitude})
	}
	var route *geometryResponse
	if game.PubRoute.Geometry != nil {
		route = &geometryResponse{Type: game.PubRoute.Geometry.Type, Coordinates: game.PubRoute.Geometry.Coordinates}
	}
	write(writer, http.StatusOK, routeResponse{Pubs: pubs, Route: route})
}
