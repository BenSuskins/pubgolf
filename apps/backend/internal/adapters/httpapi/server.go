package httpapi

import (
	"embed"
	"io"
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	chimiddleware "github.com/go-chi/chi/v5/middleware"

	"github.com/BenSuskins/pubgolf/backend/internal/application"
)

//go:embed openapi.json
var specification embed.FS

// HealthPath answers the container health check and Gatus.
const HealthPath = "/actuator/health"

type Options struct {
	Origins []string
	// Observe records each request. It runs inside the router so it can read the matched route.
	Observe   func(http.Handler) http.Handler
	Heartbeat time.Duration
}
type server struct {
	rounds  *application.Service
	places  *application.PlaceSearch
	options Options
}

func New(rounds *application.Service, places *application.PlaceSearch, options Options) http.Handler {
	if options.Heartbeat == 0 {
		options.Heartbeat = 15 * time.Second
	}
	server := &server{
		rounds:  rounds,
		places:  places,
		options: options,
	}
	router := chi.NewRouter()
	if options.Observe != nil {
		router.Use(options.Observe)
	}
	router.Use(server.cors, chimiddleware.GetHead)
	for _, endpoint := range server.endpoints() {
		router.HandleFunc(endpoint.pattern, endpoint.handler)
	}
	server.registerOperations(router)
	return router
}

func (s *server) registerOperations(router chi.Router) {
	router.HandleFunc("GET "+HealthPath, func(writer http.ResponseWriter, request *http.Request) {
		write(writer, http.StatusOK, healthResponse{Status: "UP"})
	})
	router.HandleFunc(
		"GET /actuator/info",
		func(writer http.ResponseWriter, request *http.Request) { write(writer, http.StatusOK, infoResponse{}) },
	)
	router.HandleFunc("GET /v3/api-docs", func(writer http.ResponseWriter, request *http.Request) {
		data, err := specification.ReadFile("openapi.json")
		if err != nil {
			failure(writer, request, err)
			return
		}
		writer.Header().Set("Content-Type", "application/json")
		if _, err := writer.Write(data); err != nil {
			slog.DebugContext(request.Context(), "response interrupted", "error", err)
		}
	})
	router.HandleFunc("GET /swagger-ui/index.html", func(writer http.ResponseWriter, request *http.Request) {
		writer.Header().Set("Content-Type", "text/html; charset=utf-8")
		if _, err := io.WriteString(
			writer,
			`<!doctype html><html><head><title>Pub Golf API</title><link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"></head><body><div id="swagger-ui"></div><script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script><script>SwaggerUIBundle({url:'/v3/api-docs',dom_id:'#swagger-ui'});</script></body></html>`,
		); err != nil {
			slog.DebugContext(request.Context(), "response interrupted", "error", err)
		}
	})
}
