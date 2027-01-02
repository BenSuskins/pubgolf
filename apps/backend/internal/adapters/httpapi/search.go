package httpapi

import (
	"net/http"
	"strconv"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *server) search(writer http.ResponseWriter, request *http.Request) {
	parameters := request.URL.Query()
	if !parameters.Has("q") {
		failure(writer, request, domain.Fail(domain.Invalid, "Required parameter 'q' is not present."))
		return
	}
	coordinate := func(name string) (*float64, error) {
		if !parameters.Has(name) {
			return nil, nil
		}
		value, err := strconv.ParseFloat(parameters.Get(name), 64)
		if err != nil {
			return nil, domain.Fail(domain.Invalid, "Invalid value for parameter `"+name+"`")
		}
		return &value, nil
	}
	latitude, err := coordinate("lat")
	if err != nil {
		failure(writer, request, err)
		return
	}
	longitude, err := coordinate("lng")
	if err != nil {
		failure(writer, request, err)
		return
	}
	places, err := s.places.SearchPlaces(request.Context(), parameters.Get("q"), latitude, longitude)
	if err != nil {
		failure(writer, request, err)
		return
	}
	result := make([]placeResponse, 0, len(places))
	for _, place := range places {
		result = append(
			result,
			placeResponse{Name: place.Name, Latitude: place.Latitude, Longitude: place.Longitude},
		)
	}
	write(writer, http.StatusOK, result)
}
