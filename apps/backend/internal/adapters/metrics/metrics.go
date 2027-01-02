package metrics

import (
	"context"
	"strconv"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
	"github.com/prometheus/client_golang/prometheus"
)

// Metrics counts what players did. Package telemetry measures the requests.
type Metrics struct {
	created, joined, randomised, completed prometheus.Counter
	scores                                 *prometheus.CounterVec
}

func New(registry prometheus.Registerer) *Metrics {
	counter := func(name string) prometheus.Counter {
		value := prometheus.NewCounter(prometheus.CounterOpts{Name: name, Help: "Committed Pub Golf actions."})
		registry.MustRegister(value)
		return value
	}
	metrics := &Metrics{
		created:    counter("pubgolf_game_started_total"),
		joined:     counter("pubgolf_player_joined_total"),
		randomised: counter("pubgolf_game_randomise_total"),
		completed:  counter("pubgolf_game_completed_total"),
	}
	metrics.scores = prometheus.NewCounterVec(
		prometheus.CounterOpts{Name: "pubgolf_score_submitted_total", Help: "Committed scores by hole."},
		[]string{"hole"},
	)
	registry.MustRegister(metrics.scores)
	for hole := 1; hole <= domain.HoleCount; hole++ {
		metrics.scores.WithLabelValues(strconv.Itoa(hole))
	}
	return metrics
}

func (m *Metrics) PublishDomainEvents(_ context.Context, events []domain.DomainEvent) error {
	for _, event := range events {
		switch event := event.(type) {
		case domain.RoundCreated:
			m.created.Inc()
		case domain.PlayerJoined:
			m.joined.Inc()
		case domain.ScoreSubmitted:
			m.scores.WithLabelValues(strconv.Itoa(event.Hole)).Inc()
		case domain.WildcardUsed:
			m.randomised.Inc()
		case domain.RoundCompleted:
			m.completed.Inc()
		}
	}
	return nil
}
