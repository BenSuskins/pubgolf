package metrics_test

import (
	"context"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/BenSuskins/pubgolf/backend/internal/adapters/metrics"
	"github.com/BenSuskins/pubgolf/backend/internal/domain"
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promhttp"
)

func TestScrapePreservesCommittedGameMetricNamesAndHoleLabels(t *testing.T) {
	registry := prometheus.NewRegistry()
	adapter := metrics.New(registry)
	err := adapter.PublishDomainEvents(context.Background(), []domain.DomainEvent{
		domain.RoundCreated{},
		domain.PlayerJoined{},
		domain.ScoreSubmitted{Hole: 2},
		domain.WildcardUsed{},
		domain.RoundCompleted{},
	})
	if err != nil {
		t.Fatal(err)
	}
	response := httptest.NewRecorder()
	promhttp.HandlerFor(registry, promhttp.HandlerOpts{}).
		ServeHTTP(response, httptest.NewRequest("GET", "/metrics", nil))
	text := response.Body.String()
	for _, line := range []string{"pubgolf_game_started_total 1", "pubgolf_player_joined_total 1", `pubgolf_score_submitted_total{hole="2"} 1`, "pubgolf_game_randomise_total 1", "pubgolf_game_completed_total 1"} {
		if !strings.Contains(text, line) {
			t.Error("missing metric", line)
		}
	}
}
