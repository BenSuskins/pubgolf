package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/tmaxmax/go-sse"

	"github.com/BenSuskins/pubgolf/backend/internal/application"
	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func (s *server) stream(writer http.ResponseWriter, request *http.Request) {
	game, subscription, err := s.rounds.Subscribe(request.Context(), request.PathValue("code"))
	if err != nil {
		failure(writer, request, err)
		return
	}
	defer subscription.Cancel()
	session, err := sse.Upgrade(writer, request)
	if err != nil {
		failure(writer, request, err)
		return
	}
	writer.Header().Set("Cache-Control", "no-cache")
	writer.Header().Set("X-Accel-Buffering", "no")
	stream := snapshotStream{
		session:    session,
		controller: http.NewResponseController(writer),
		heartbeat:  s.options.Heartbeat,
	}
	stream.run(request.Context(), subscription, game)
}

type snapshotStream struct {
	session    *sse.Session
	controller *http.ResponseController
	heartbeat  time.Duration
}

func (s snapshotStream) run(
	ctx context.Context,
	subscription application.RoundStateSubscription,
	game domain.RoundSnapshot,
) {
	if err := s.sendSnapshot(game); err != nil {
		return
	}
	heartbeat := time.NewTicker(s.heartbeat)
	defer heartbeat.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case updated, open := <-subscription.Updates:
			if !open {
				return
			}
			latest, err := s.sendNewer(updated, game)
			if err != nil {
				return
			}
			game = latest
		case <-heartbeat.C:
			if err := s.sendHeartbeat(); err != nil {
				return
			}
		}
	}
}

func (s snapshotStream) sendNewer(updated, current domain.RoundSnapshot) (domain.RoundSnapshot, error) {
	if updated.Version <= current.Version {
		return current, nil
	}
	return updated, s.sendSnapshot(updated)
}

func (s snapshotStream) sendSnapshot(game domain.RoundSnapshot) error {
	payload, err := json.Marshal(stateResponse(game))
	if err != nil {
		return err
	}
	message := &sse.Message{Type: sse.Type("game-state")}
	message.AppendData(string(payload))
	return s.send(message)
}

func (s snapshotStream) sendHeartbeat() error {
	message := &sse.Message{}
	message.AppendComment("heartbeat")
	return s.send(message)
}

func (s snapshotStream) send(message *sse.Message) error {
	err := s.controller.SetWriteDeadline(time.Now().Add(10 * time.Second))
	if err != nil && !errors.Is(err, http.ErrNotSupported) {
		return err
	}
	if err = s.session.Send(message); err != nil {
		return err
	}
	return s.session.Flush()
}
