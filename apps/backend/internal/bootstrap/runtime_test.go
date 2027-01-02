package bootstrap

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/prometheus/client_golang/prometheus"

	"github.com/BenSuskins/pubgolf/backend/internal/adapters/metrics"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/roundupdates"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/sqlite"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/telemetry"
)

func startService(test testing.TB, logs io.Writer) http.Handler {
	test.Helper()
	previous := slog.Default()
	slog.SetDefault(slog.New(telemetry.NewLogHandler(logs, slog.LevelDebug)))
	test.Cleanup(func() { slog.SetDefault(previous) })
	repository, err := sqlite.Open(filepath.Join(test.TempDir(), "rounds.db"))
	if err != nil {
		test.Fatal(err)
	}
	broadcaster := roundupdates.New(1)
	test.Cleanup(func() {
		broadcaster.Close()
		if err := repository.Close(); err != nil {
			test.Error(err)
		}
	})
	return buildHandler(Configuration{}, repository, broadcaster, metrics.New(prometheus.NewRegistry()))
}

func send(test testing.TB, handler http.Handler, path, player, body string) map[string]any {
	test.Helper()
	request := httptest.NewRequest(http.MethodPost, path, strings.NewReader(body))
	if player != "" {
		request.Header.Set("PubGolf-Player-Id", player)
	}
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, request)
	if response.Code >= http.StatusBadRequest {
		test.Fatalf("%s: %d %s", path, response.Code, response.Body)
	}
	var result map[string]any
	if response.Body.Len() > 0 {
		if err := json.Unmarshal(response.Body.Bytes(), &result); err != nil {
			test.Fatal(err)
		}
	}
	return result
}

func startGame(test testing.TB, handler http.Handler) (code, player string) {
	test.Helper()
	game := send(test, handler, "/api/v1/games", "", `{"host":"Marmaduke"}`)
	code, hasCode := game["gameCode"].(string)
	player, hasPlayer := game["playerId"].(string)
	if !hasCode || !hasPlayer {
		test.Fatalf("no code or player in %v", game)
	}
	return code, player
}

const score = `{"hole":1,"score":3}`

func TestLogsDoNotIdentifyPlayersOrGames(t *testing.T) {
	var logs bytes.Buffer
	handler := startService(t, &logs)
	code, player := startGame(t, handler)
	send(t, handler, "/api/v1/games/"+code+"/scores", player, score)
	for _, personal := range []string{"Marmaduke", code, player} {
		if strings.Contains(logs.String(), personal) {
			t.Errorf("%q is in the log:\n%s", personal, logs.String())
		}
	}
	for _, expected := range []string{"RoundCreated", "ScoreSubmitted", `"route":"/api/v1/games/{code}/scores"`} {
		if !strings.Contains(logs.String(), expected) {
			t.Errorf("missing %s in:\n%s", expected, logs.String())
		}
	}
}

// Run it with: go test -run '^$' -bench . -benchmem ./internal/bootstrap
func BenchmarkSubmitScore(b *testing.B) {
	handler := startService(b, io.Discard)
	code, player := startGame(b, handler)
	for b.Loop() {
		send(b, handler, "/api/v1/games/"+code+"/scores", player, score)
	}
}
