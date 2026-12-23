package httpapi

import (
	"net/http"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *server) configuredCourse(writer http.ResponseWriter, request *http.Request) {
	write(writer, http.StatusOK, routesResponse{Holes: holesResponse(domain.DefaultCourse().Holes())})
}

func (s *server) randomiseOptions(writer http.ResponseWriter, request *http.Request) {
	write(writer, http.StatusOK, randomiseOptionsResponse{Options: wildcardOptions()})
}

func wildcardOptions() []randomiseOptionResponse {
	options := make([]randomiseOptionResponse, 0, len(domain.WildcardOptions()))
	for _, outcome := range domain.WildcardOptions() {
		options = append(options, randomiseOptionResponse{Option: outcome.Label, OptionSize: outcome.Weight})
	}
	return options
}

func (s *server) penaltyOptions(writer http.ResponseWriter, request *http.Request) {
	write(writer, http.StatusOK, penaltyOptionsResponse{Penalties: penalties()})
}

func penalties() []penaltyOptionResponse {
	options := make([]penaltyOptionResponse, 0, len(domain.PenaltyOptions()))
	for _, penalty := range domain.PenaltyOptions() {
		options = append(options, penaltyOptionResponse{Type: penalty.Type, Name: penalty.Name, Points: penalty.Points})
	}
	return options
}

type roundConfigResponse struct {
	Holes     []courseHole              `json:"holes"     required:"true"`
	MinScore  int                       `json:"minScore"  required:"true"`
	MaxScore  int                       `json:"maxScore"  required:"true"`
	Penalties []penaltyOptionResponse   `json:"penalties" required:"true"`
	Wildcards []randomiseOptionResponse `json:"wildcards" required:"true"`
	Events    []eventOptionResponse     `json:"events"    required:"true"`
}

func (s *server) roundConfiguration(writer http.ResponseWriter, _ *http.Request) {
	write(writer, http.StatusOK, roundConfigResponse{
		Holes:     holesResponse(domain.DefaultCourse().Holes()),
		MinScore:  domain.MinimumScore,
		MaxScore:  domain.MaximumScore,
		Penalties: penalties(),
		Wildcards: wildcardOptions(),
		Events:    eventOptions(),
	})
}
