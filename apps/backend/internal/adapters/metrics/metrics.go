package metrics

import (
	"context"
	"net/http"
	"strconv"
	"time"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/collectors"
	"github.com/prometheus/client_golang/prometheus/promhttp"
)

type Metrics struct {
	registry                               *prometheus.Registry
	created, joined, randomised, completed prometheus.Counter
	scores                                 *prometheus.CounterVec
	requests                               *prometheus.HistogramVec
}

func New() *Metrics {
	registry := prometheus.NewRegistry()
	counter := func(name string) prometheus.Counter {
		value := prometheus.NewCounter(prometheus.CounterOpts{Name: name, Help: "Committed Pub Golf actions."})
		registry.MustRegister(value)
		return value
	}
	metrics := &Metrics{
		registry:   registry,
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
	metrics.requests = prometheus.NewHistogramVec(
		prometheus.HistogramOpts{
			Name:    "http_server_requests_seconds",
			Help:    "HTTP request duration.",
			Buckets: prometheus.DefBuckets,
		},
		[]string{"method", "uri", "status"},
	)
	registry.MustRegister(metrics.requests)
	registry.MustRegister(
		collectors.NewGoCollector(),
		collectors.NewProcessCollector(collectors.ProcessCollectorOpts{}),
	)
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
			m.scores.WithLabelValues(strconv.Itoa(event.Hole.Value())).Inc()
		case domain.WildcardUsed:
			m.randomised.Inc()
		case domain.RoundCompleted:
			m.completed.Inc()
		}
	}
	return nil
}

func (m *Metrics) Handler() http.Handler {
	return promhttp.HandlerFor(m.registry, promhttp.HandlerOpts{})
}

type responseWriter struct {
	http.ResponseWriter
	status int
}

func (w *responseWriter) WriteHeader(status int) {
	if w.status == 0 {
		w.status = status
		w.ResponseWriter.WriteHeader(status)
	}
}

func (w *responseWriter) Write(data []byte) (int, error) {
	if w.status == 0 {
		w.WriteHeader(http.StatusOK)
	}
	return w.ResponseWriter.Write(data)
}
func (w *responseWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }
func (m *Metrics) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		start := time.Now()
		record := &responseWriter{ResponseWriter: writer}
		next.ServeHTTP(record, request)
		status := record.status
		if status == 0 {
			status = http.StatusOK
		}
		pattern := request.Pattern
		if pattern == "" {
			pattern = "unmatched"
		}
		m.requests.WithLabelValues(request.Method, pattern, strconv.Itoa(status)).
			Observe(time.Since(start).Seconds())
	})
}
