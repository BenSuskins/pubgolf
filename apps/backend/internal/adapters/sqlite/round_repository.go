package sqlite

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/url"

	"github.com/BenSuskins/pubgolf/backend/internal/adapters/telemetry"
	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

type RoundRepository struct{ database *sql.DB }

func Open(path string) (*RoundRepository, error) {
	address := "file:" + (&url.URL{Path: path}).EscapedPath()
	database, err := telemetry.OpenDatabase(
		address + "?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)",
	)
	if err != nil {
		return nil, err
	}
	database.SetMaxOpenConns(1)
	repository := &RoundRepository{database: database}
	if err = errors.Join(repository.migrate(), telemetry.WatchDatabase(database)); err != nil {
		return nil, errors.Join(err, database.Close())
	}
	return repository, nil
}

func (r *RoundRepository) Close() error { return r.database.Close() }

func (r *RoundRepository) FindByCode(ctx context.Context, code string) (*domain.Round, error) {
	transaction, err := r.database.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return nil, err
	}
	defer rollback(transaction)
	game, err := loadGame(ctx, transaction, code)
	if err != nil {
		return nil, err
	}
	if err = transaction.Commit(); err != nil {
		return nil, err
	}
	return game, nil
}

func (r *RoundRepository) Save(ctx context.Context, game *domain.Round) error {
	transaction, err := r.database.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer rollback(transaction)
	snapshot := game.Snapshot()
	if err = saveGame(ctx, transaction, snapshot); err != nil {
		return err
	}
	if err = replaceChildren(ctx, transaction, snapshot); err != nil {
		return err
	}
	if err = transaction.Commit(); err != nil {
		return err
	}
	game.AdvanceVersion()
	return nil
}

func rollback(transaction *sql.Tx) {
	if err := transaction.Rollback(); err != nil && !errors.Is(err, sql.ErrTxDone) {
		slog.Error("transaction rollback failed", "error", err)
	}
}

func encode(value any) (sql.NullString, error) {
	encoded, err := json.Marshal(value)
	if err != nil {
		return sql.NullString{}, err
	}
	return sql.NullString{String: string(encoded), Valid: string(encoded) != "null"}, nil
}

func decode(value sql.NullString, destination any) error {
	if !value.Valid {
		return nil
	}
	return json.Unmarshal([]byte(value.String), destination)
}

func gameNotFound(code string, err error) error {
	if errors.Is(err, sql.ErrNoRows) {
		return domain.Fail(domain.NotFound, fmt.Sprintf("Game `%s` not found.", code))
	}
	return err
}
