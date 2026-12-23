package roundupdates

import (
	"context"
	"strings"
	"sync"

	"github.com/BenSuskins/pubgolf/backend/internal/application"
	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

type Broadcaster struct {
	mutex       sync.Mutex
	capacity    int
	closed      bool
	subscribers map[string]map[chan domain.RoundSnapshot]struct{}
}

func New(capacity int) *Broadcaster {
	return &Broadcaster{capacity: capacity, subscribers: map[string]map[chan domain.RoundSnapshot]struct{}{}}
}

func (b *Broadcaster) SubscribeRoundState(code string) application.RoundStateSubscription {
	b.mutex.Lock()
	defer b.mutex.Unlock()
	code = strings.ToLower(code)
	updates := make(chan domain.RoundSnapshot, b.capacity)
	if b.closed {
		close(updates)
		return application.RoundStateSubscription{Updates: updates, Cancel: func() {}}
	}
	if b.subscribers[code] == nil {
		b.subscribers[code] = map[chan domain.RoundSnapshot]struct{}{}
	}
	b.subscribers[code][updates] = struct{}{}
	return application.RoundStateSubscription{
		Updates: updates,
		Cancel:  func() { b.mutex.Lock(); defer b.mutex.Unlock(); b.remove(code, updates) },
	}
}

func (b *Broadcaster) remove(code string, updates chan domain.RoundSnapshot) {
	if _, exists := b.subscribers[code][updates]; exists {
		delete(b.subscribers[code], updates)
		close(updates)
		if len(b.subscribers[code]) == 0 {
			delete(b.subscribers, code)
		}
	}
}

func (b *Broadcaster) PublishRoundState(_ context.Context, game domain.RoundSnapshot) error {
	b.mutex.Lock()
	defer b.mutex.Unlock()
	code := strings.ToLower(game.Code)
	for updates := range b.subscribers[code] {
		select {
		case updates <- game.Clone():
		default:
			b.remove(code, updates)
		}
	}
	return nil
}

func (b *Broadcaster) Close() {
	b.mutex.Lock()
	defer b.mutex.Unlock()
	b.closed = true
	for code, subscribers := range b.subscribers {
		for updates := range subscribers {
			b.remove(code, updates)
		}
	}
}
