package httpapi_test

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
	"time"

	"github.com/BenSuskins/pubgolf/backend/internal/adapters/httpapi"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/metrics"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/nominatim"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/roundupdates"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/sqlite"
	"github.com/BenSuskins/pubgolf/backend/internal/application"
)

func server(t *testing.T) *httptest.Server {
	t.Helper()
	counter := 0
	broadcaster := roundupdates.New(8)
	t.Cleanup(broadcaster.Close)
	repository, err := sqlite.Open(filepath.Join(t.TempDir(), "games.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { closeResource(t, repository) })
	newIdentifier := func() string { counter++; return fmt.Sprintf("00000000-0000-4000-8000-%012d", counter) }
	rounds := application.NewService(repository, application.Dependencies{
		NewRoundID:            newIdentifier,
		NewPlayerID:           newIdentifier,
		NewRoundCode:          func() string { return "PAR001" },
		Now:                   func() time.Time { return time.Unix(42, 0).UTC() },
		ChooseWildcardOutcome: func() string { return "Tequila" },
		RoundStates:           broadcaster,
		Subscriptions:         broadcaster,
	})
	server := httptest.NewServer(
		httpapi.New(rounds, application.NewPlaceSearch(nil), httpapi.Options{Heartbeat: 20 * time.Millisecond}),
	)
	t.Cleanup(server.Close)
	return server
}

func TestKotlinRESTCharacterization(t *testing.T) {
	client := scenarioClient{server: server(t), variables: map[string]string{}}
	for index, step := range kotlinContract(t) {
		t.Run(fmt.Sprintf("%02d %s %s", index, step.Method, step.Path), func(t *testing.T) { client.check(t, step) })
	}
}

func normalise(value any, variables map[string]string) any {
	switch value := value.(type) {
	case string:
		for key, item := range variables {
			value = strings.ReplaceAll(value, item, "${"+key+"}")
		}
		return value
	case map[string]any:
		for key, item := range value {
			if isAdditiveField(key) {
				delete(value, key)
				continue
			}
			if key == "activatedAt" {
				value[key] = "${timestamp}"
			} else {
				value[key] = normalise(item, variables)
			}
		}
		return value
	case []any:
		for index, item := range value {
			value[index] = normalise(item, variables)
		}
		return value
	default:
		return value
	}
}

// Captured Kotlin responses predate these additive fields.
func isAdditiveField(key string) bool {
	switch key {
	case "capabilities", "currentHole", "rank", "holesPlayed":
		return true
	default:
		return false
	}
}

func TestStreamSendsInitialAndCommittedSnapshotsAndRecoversOnReconnect(t *testing.T) {
	server := server(t)
	response, err := server.Client().
		Post(server.URL+"/api/v1/games", "application/json", strings.NewReader(`{"host":"Alice"}`))
	if err != nil {
		t.Fatal(err)
	}
	var identity map[string]string
	if err := json.NewDecoder(response.Body).Decode(&identity); err != nil {
		t.Fatal(err)
	}
	closeResource(t, response.Body)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	stream := connectStream(t, ctx, server, identity["gameCode"])
	defer closeResource(t, stream.Body)
	reader := bufio.NewReader(stream.Body)
	initial := readSnapshot(t, reader)
	if initial["gameCode"] != "PAR001" {
		t.Fatal(initial)
	}
	request := newRequest(
		t,
		"POST",
		server.URL+"/api/v1/games/PAR001/scores",
		strings.NewReader(`{"hole":1,"score":3}`),
	)
	request.Header.Set("PubGolf-Player-Id", identity["playerId"])
	result, err := server.Client().Do(request)
	if err != nil {
		t.Fatal(err)
	}
	closeResource(t, result.Body)
	if result.StatusCode != http.StatusNoContent {
		t.Fatal(result.StatusCode)
	}
	changed := readSnapshot(t, reader)
	players := changed["players"].([]any)
	actions := players[0].(map[string]any)["capabilities"].(map[string]any)
	if actions["canEndRound"] != true || actions["canSubmitScore"] != true {
		t.Fatal(actions)
	}
	if players[0].(map[string]any)["totalScore"] != float64(3) {
		t.Fatal(changed)
	}
	closeResource(t, stream.Body)
	reconnected := connectStream(t, ctx, server, identity["gameCode"])
	defer closeResource(t, reconnected.Body)
	latest := readSnapshot(t, bufio.NewReader(reconnected.Body))
	if !reflect.DeepEqual(changed, latest) {
		t.Fatal("reconnect missed committed state")
	}
}

func TestSSEFlushesThroughHTTP2ReverseProxy(t *testing.T) {
	backend := server(t)
	target, err := url.Parse(backend.URL)
	if err != nil {
		t.Fatal(err)
	}
	reverse := httputil.NewSingleHostReverseProxy(target)
	reverse.FlushInterval = -1
	proxy := httptest.NewUnstartedServer(reverse)
	proxy.EnableHTTP2 = true
	proxy.StartTLS()
	defer proxy.Close()
	response, err := proxy.Client().
		Post(proxy.URL+"/api/v1/games", "application/json", strings.NewReader(`{"host":"Alice"}`))
	if err != nil {
		t.Fatal(err)
	}
	closeResource(t, response.Body)
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	request := newRequest(t, "GET", proxy.URL+"/api/v1/games/PAR001/stream", nil).WithContext(ctx)
	response, err = proxy.Client().Do(request)
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, response.Body)
	if response.ProtoMajor != 2 {
		t.Fatal("proxy did not use HTTP/2")
	}
	reader := bufio.NewReader(response.Body)
	line, err := reader.ReadString('\n')
	if err != nil || line != "event: game-state\n" {
		t.Fatal(line, err)
	}
	for {
		line, err = reader.ReadString('\n')
		if err != nil {
			t.Fatal(err)
		}
		if line == ": heartbeat\n" {
			break
		}
	}
}

func TestPlaceSearchHTTPWithRealProviderAdapter(t *testing.T) {
	provider := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		if request.URL.Query().Get("q") != "Pub & Wine" {
			t.Error(request.URL)
		}
		if _, err := fmt.Fprint(writer, `[{"display_name":"Test Pub","lat":"51.5","lon":"-0.1"}]`); err != nil {
			t.Error(err)
		}
	}))
	defer provider.Close()
	repository, err := sqlite.Open(filepath.Join(t.TempDir(), "games.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, repository)
	rounds := application.NewService(repository, application.Dependencies{})
	places := application.NewPlaceSearch(nominatim.NewPlaceSearcher(provider.URL, provider.Client(), time.Millisecond))
	api := httptest.NewServer(httpapi.New(rounds, places, httpapi.Options{}))
	defer api.Close()
	request := newRequest(t, "GET", api.URL+"/api/v1/places/search?q=Pub%20%26%20Wine", nil)
	response, err := api.Client().Do(request)
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, response.Body)
	contents, err := io.ReadAll(response.Body)
	if err != nil {
		t.Fatal(err)
	}
	validateContract(t, request, response, contents)
	if response.StatusCode != http.StatusOK || !strings.Contains(string(contents), `"name":"Test Pub"`) {
		t.Fatal(response.StatusCode, string(contents))
	}
}

func TestRoundStateReportsPlayerProgress(t *testing.T) {
	server := server(t)
	response, err := server.Client().
		Post(server.URL+"/api/v1/games", "application/json", strings.NewReader(`{"host":"Alice"}`))
	if err != nil {
		t.Fatal(err)
	}
	var identity map[string]string
	if err := json.NewDecoder(response.Body).Decode(&identity); err != nil {
		t.Fatal(err)
	}
	closeResource(t, response.Body)
	request := newRequest(
		t,
		http.MethodPost,
		server.URL+"/api/v1/games/"+identity["gameCode"]+"/scores",
		strings.NewReader(`{"hole":1,"score":0}`),
	)
	request.Header.Set("Content-Type", "application/json")
	request.Header.Set("PubGolf-Player-Id", identity["playerId"])
	response, _ = perform(t, server, request)
	if response.StatusCode != http.StatusNoContent {
		t.Fatal(response.StatusCode)
	}
	response, err = server.Client().Get(server.URL + "/api/v1/games/" + identity["gameCode"])
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, response.Body)
	var state struct {
		Players []struct {
			CurrentHole int `json:"currentHole"`
			Rank        int `json:"rank"`
			HolesPlayed int `json:"holesPlayed"`
		} `json:"players"`
	}
	if err := json.NewDecoder(response.Body).Decode(&state); err != nil {
		t.Fatal(err)
	}
	if len(state.Players) != 1 || state.Players[0].CurrentHole != 2 || state.Players[0].Rank != 1 ||
		state.Players[0].HolesPlayed != 1 {
		t.Fatalf("want current hole 2 after a zero score, got %+v", state.Players)
	}
}

func TestRoundConfigAgreesWithIndividualCatalogues(t *testing.T) {
	api := server(t)
	status, config := callAPI(t, api, "GET", "/api/v1/config/round", "", "")
	if status != http.StatusOK || config["minScore"] != -10.0 || config["maxScore"] != 10.0 {
		t.Fatal(status, config)
	}
	for _, item := range []struct{ key, path, field string }{
		{"holes", "/config/routes", "holes"},
		{"penalties", "/config/penalty-options", "penalties"},
		{"wildcards", "/config/randomise-options", "options"},
		{"events", "/games/PAR001/events", "events"},
	} {
		code, legacy := callAPI(t, api, "GET", "/api/v1"+item.path, "", "")
		if code != http.StatusOK || !reflect.DeepEqual(config[item.key], legacy[item.field]) {
			t.Errorf("round config mismatch for %s", item.key)
		}
	}
}

func TestRequestsAreMeasuredByMatchedRoute(t *testing.T) {
	measurements := metrics.New()
	handler := httpapi.New(nil, nil, httpapi.Options{
		Metrics: measurements.Handler(),
		Observe: measurements.Middleware,
	})
	serve := func(method, path string) *httptest.ResponseRecorder {
		response := httptest.NewRecorder()
		handler.ServeHTTP(response, httptest.NewRequest(method, path, nil))
		return response
	}
	for _, request := range []struct {
		method, path string
		status       int
	}{
		{"GET", "/actuator/health", http.StatusOK},
		{"HEAD", "/actuator/health", http.StatusOK},
		{"POST", "/actuator/health", http.StatusMethodNotAllowed},
		{"GET", "/missing", http.StatusNotFound},
	} {
		if got := serve(request.method, request.path).Code; got != request.status {
			t.Errorf("%s %s: got %d, want %d", request.method, request.path, got, request.status)
		}
	}
	scrape := serve("GET", "/actuator/prometheus").Body.String()
	for _, labels := range []string{
		`{method="GET",status="200",uri="GET /actuator/health"}`,
		`{method="GET",status="404",uri="unmatched"}`,
	} {
		if !strings.Contains(scrape, "http_server_requests_seconds_count"+labels+" 1") {
			t.Error("missing", labels)
		}
	}
}
