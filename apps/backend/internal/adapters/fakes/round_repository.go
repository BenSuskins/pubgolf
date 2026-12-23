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

func (r *RoundRepository) FailNext(err error) {
	r.mutex.Lock()
	defer r.mutex.Unlock()
	r.failures = append(r.failures, err)
}

func (r *RoundRepository) FindByCode(ctx context.Context, code string) (*domain.Round, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	r.mutex.Lock()
	defer r.mutex.Unlock()
	game, exists := r.games[strings.ToLower(code)]
	if !exists {
		return nil, domain.Fail(domain.NotFound, fmt.Sprintf("Game `%s` not found.", code))
	}
	return domain.RestoreRound(game)
}

func (r *RoundRepository) Save(ctx context.Context, game *domain.Round) error {
	if err := ctx.Err(); err != nil {
		return err
	}
	r.mutex.Lock()
	defer r.mutex.Unlock()
	if len(r.failures) > 0 {
		err := r.failures[0]
		r.failures = r.failures[1:]
		return err
	}
	key := strings.ToLower(game.Code())
	current, exists := r.games[key]
	if game.Version() == 0 && exists {
		return domain.Fail(domain.DuplicateCode, "Duplicate game code")
	}
	if game.Version() > 0 && (!exists || current.Version != game.Version()) {
		return domain.Fail(domain.StaleVersion, "Game was modified concurrently.")
	}
	game.AdvanceVersion()
	r.games[key] = game.Snapshot()
	return nil
}
