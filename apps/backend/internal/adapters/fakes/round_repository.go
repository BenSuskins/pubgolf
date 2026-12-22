package fakes

import (
	"context"
	"fmt"
	"strings"
	"sync"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

type RoundRepository struct {
	mutex    sync.Mutex
	games    map[string]domain.RoundSnapshot
	failures []error
}

func NewRoundRepository() *RoundRepository {
	return &RoundRepository{games: map[string]domain.RoundSnapshot{}}
}

func (repository *RoundRepository) FailNext(err error) {
	repository.mutex.Lock()
	defer repository.mutex.Unlock()
	repository.failures = append(repository.failures, err)
}

func (repository *RoundRepository) FindByCode(ctx context.Context, code string) (*domain.Round, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	repository.mutex.Lock()
	defer repository.mutex.Unlock()
	game, exists := repository.games[strings.ToLower(code)]
	if !exists {
		return nil, domain.Fail(domain.NotFound, fmt.Sprintf("Game `%s` not found.", code))
	}
	return domain.RestoreRound(game)
}

func (repository *RoundRepository) Save(ctx context.Context, game *domain.Round) error {
	if err := ctx.Err(); err != nil {
		return err
	}
	repository.mutex.Lock()
	defer repository.mutex.Unlock()
	if len(repository.failures) > 0 {
		err := repository.failures[0]
		repository.failures = repository.failures[1:]
		return err
	}
	key := strings.ToLower(game.Code())
	current, exists := repository.games[key]
	if game.Version() == 0 && exists {
		return domain.Fail(domain.DuplicateCode, "Duplicate game code")
	}
	if game.Version() > 0 && (!exists || current.Version != game.Version()) {
		return domain.Fail(domain.StaleVersion, "Game was modified concurrently.")
	}
	game.AdvanceVersion()
	repository.games[key] = game.Snapshot()
	return nil
}
