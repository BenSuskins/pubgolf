package bootstrap

import (
	"context"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"github.com/BenSuskins/pubgolf/backend/internal/adapters/httpapi"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/metrics"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/nominatim"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/osrm"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/random"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/roundupdates"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/sqlite"
	"github.com/BenSuskins/pubgolf/backend/internal/adapters/telemetry"
	"github.com/BenSuskins/pubgolf/backend/internal/application"
)

func Run(ctx context.Context, configuration Configuration) error {
	observability, err := telemetry.Start(ctx, "pubgolf-backend")
	if err != nil {
		return err
	}
	runError := run(ctx, configuration, metrics.New(observability.Registry()))
	shutdown, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	return errors.Join(runError, observability.Shutdown(shutdown))
}

func run(ctx context.Context, configuration Configuration, measurements *metrics.Metrics) error {
	if err := os.MkdirAll(filepath.Dir(configuration.DatabasePath), 0o750); err != nil {
		return err
	}
	repository, err := sqlite.Open(configuration.DatabasePath)
	if err != nil {
		return err
	}
	defer func() {
		if err := repository.Close(); err != nil {
			slog.ErrorContext(ctx, "database close failed", "error", err)
		}
	}()
	broadcaster := roundupdates.New(16)
	defer broadcaster.Close()
	handler := buildHandler(configuration, repository, broadcaster, measurements)
	server := &http.Server{
		Addr:              ":" + configuration.Port,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		IdleTimeout:       60 * time.Second,
		BaseContext:       func(net.Listener) context.Context { return ctx },
	}
	return serve(ctx, server)
}

func buildHandler(
	configuration Configuration,
	repository application.RoundRepository,
	broadcaster *roundupdates.Broadcaster,
	measurements *metrics.Metrics,
) http.Handler {
	pubRouteCalculator := osrm.PubRouteCalculator{
		BaseURL: configuration.RoutingBaseURL,
		Profile: configuration.RoutingProfile,
		Client:  telemetry.Client("pub_routes", providerHTTPClient()),
	}
	placeSearcher := nominatim.NewPlaceSearcher(
		configuration.SearchBaseURL,
		telemetry.Client("place_search", providerHTTPClient()),
		time.Second,
	)
	rounds := application.NewService(repository, application.Dependencies{
		NewRoundID:            random.NewRoundID,
		NewPlayerID:           random.NewPlayerID,
		NewRoundCode:          random.NewRoundCode,
		Now:                   func() time.Time { return time.Now().UTC() },
		ChooseWildcardOutcome: random.ChooseWildcardOutcome,
		DomainEvents:          domainEventPublishers{measurements},
		RoundStates:           broadcaster,
		Subscriptions:         broadcaster,
		PubRoutes:             pubRouteCalculator,
	})
	return httpapi.New(
		rounds,
		application.NewPlaceSearch(placeSearcher),
		httpapi.Options{
			Origins: configuration.Origins,
			Observe: telemetry.Middleware(httpapi.HealthPath),
		},
	)
}

func providerHTTPClient() *http.Client {
	return &http.Client{
		Timeout: 10 * time.Second,
		Transport: &http.Transport{
			DialContext:           (&net.Dialer{Timeout: 3 * time.Second}).DialContext,
			ResponseHeaderTimeout: 10 * time.Second,
			IdleConnTimeout:       90 * time.Second,
		},
	}
}
