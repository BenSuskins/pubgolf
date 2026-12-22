package main

import (
	"context"
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/BenSuskins/pubgolf/backend/internal/bootstrap"
)

func main() {
	if err := run(); err != nil {
		slog.Error("Backend stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	return bootstrap.Run(ctx, bootstrap.ConfigurationFromEnvironment())
}
