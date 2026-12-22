package sqlite_test

import (
	"context"
	"database/sql"
	"errors"
	"io"
	"os"
	"path/filepath"
	"testing"

	"github.com/BenSuskins/pubgolf/backend/internal/adapters/sqlite"
	"github.com/BenSuskins/pubgolf/backend/internal/application"
	"github.com/BenSuskins/pubgolf/backend/internal/contract"
	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func closeResource(t *testing.T, resource io.Closer) {
	t.Helper()
	if err := resource.Close(); err != nil {
		t.Error(err)
	}
}

func TestGameRepositoryContract(t *testing.T) {
	contract.RoundRepository(t, func(t *testing.T) application.RoundRepository {
		repository, err := sqlite.Open(filepath.Join(t.TempDir(), "games.db"))
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { closeResource(t, repository) })
		return repository
	})
}

func TestPersistenceSurvivesRestart(t *testing.T) {
	path := filepath.Join(t.TempDir(), "games.db")
	repository, err := sqlite.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	saved, err := repository.Save(context.Background(), contract.Aggregate(t), 0)
	if err != nil {
		t.Fatal(err)
	}
	closeResource(t, repository)
	repository, err = sqlite.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, repository)
	loaded, err := repository.FindByCode(context.Background(), "PAR001")
	if err != nil || loaded.ID() != saved.ID() || loaded.Version() != 1 {
		t.Fatal(loaded, err)
	}
}

func TestFailedChildWriteRollsBackTheWholeGame(t *testing.T) {
	path := filepath.Join(t.TempDir(), "games.db")
	repository, err := sqlite.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, repository)
	ctx := context.Background()
	original, err := repository.Save(ctx, contract.Aggregate(t), 0)
	if err != nil {
		t.Fatal(err)
	}
	database, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, database)
	_, err = database.Exec(
		"CREATE TRIGGER reject_scores BEFORE INSERT ON scores BEGIN SELECT RAISE(ABORT,'injected storage failure'); END;",
	)
	if err != nil {
		t.Fatal(err)
	}
	state := original.Snapshot()
	state.Players[0].Name = "Must roll back"
	updated, err := domain.RestoreRound(state)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = repository.Save(ctx, updated, original.Version()); err == nil {
		t.Fatal("child write did not fail")
	}
	loaded, err := repository.FindByCode(ctx, original.Code())
	if err != nil {
		t.Fatal(err)
	}
	if loaded.Version() != original.Version() || loaded.Snapshot().Players[0].Name != "Alice" {
		t.Fatal("partial write escaped transaction")
	}
}

func TestPreRefactorDatabaseCanBeReadAndUpdated(t *testing.T) {
	path := filepath.Join(t.TempDir(), "legacy.db")
	database, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	fixture, err := os.ReadFile("testdata/pre-domain-refactor.sql")
	if err != nil {
		t.Fatal(err)
	}
	_, err = database.Exec(string(fixture))
	closeResource(t, database)
	if err != nil {
		t.Fatal(err)
	}
	repository, err := sqlite.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, repository)
	game, err := repository.FindByCode(context.Background(), "par123")
	if err != nil {
		t.Fatal(err)
	}
	assertLegacyState(t, game.Snapshot())
	saved, err := repository.Save(context.Background(), game, game.Version())
	if err != nil {
		t.Fatal(err)
	}
	restored, err := repository.FindByCode(context.Background(), saved.Code())
	if err != nil {
		t.Fatal(err)
	}
	assertLegacyState(t, restored.Snapshot())
}

func assertLegacyState(t *testing.T, state domain.RoundSnapshot) {
	t.Helper()
	if state.Players[0].Name != "Alice" || state.Players[0].Scores[1].Value != 0 {
		t.Fatal("player or score changed")
	}
	if state.Players[1].Penalties[2] != "SKIP" || state.Players[1].Wildcard.Result != "Tequila" {
		t.Fatal("penalty or randomise changed")
	}
	if state.ActiveGameplayEvent.Title != "Custom" || len(state.Holes) != 9 ||
		state.Holes[0].Drinks[0].TrackName != "Route A" {
		t.Fatal("event or course changed")
	}
	if len(state.PubRoute.Pubs) != 9 || state.PubRoute.Geometry.Coordinates[1][0] != -0.2 {
		t.Fatal("pub route changed")
	}
}

func TestCorruptStoredGameIsNotReportedAsADomainFailure(t *testing.T) {
	path := filepath.Join(t.TempDir(), "games.db")
	repository, err := sqlite.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, repository)
	saved, err := repository.Save(context.Background(), contract.Aggregate(t), 0)
	if err != nil {
		t.Fatal(err)
	}
	database, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	defer closeResource(t, database)
	if _, err = database.Exec("UPDATE players SET name=''"); err != nil {
		t.Fatal(err)
	}
	_, err = repository.FindByCode(context.Background(), saved.Code())
	var failure *domain.Failure
	if err == nil || errors.As(err, &failure) {
		t.Fatalf("want an internal error, got %v", err)
	}
}
