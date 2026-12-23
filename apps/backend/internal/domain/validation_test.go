package domain_test

import (
	"testing"
	"time"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

func TestInvalidInputsAreRejected(t *testing.T) {
	score := func(hole, score int) error {
		_, err := newGame(t).SubmitScore("host", hole, score, "", time.Now())
		return err
	}
	course := func(change func(*domain.CourseHoleSnapshot)) error {
		holes := domain.DefaultCourse().Holes()
		change(&holes[0])
		_, err := domain.NewCourse(holes)
		return err
	}
	cases := map[string]func() error{
		"hole zero":      func() error { return score(0, 1) },
		"hole ten":       func() error { return score(10, 1) },
		"score too low":  func() error { return score(1, -11) },
		"score too high": func() error { return score(1, 11) },
		"blank host": func() error {
			_, _, err := domain.NewRound("game", "PAR001", "host", " ", domain.RoundOptions{})
			return err
		},
		"blank player": func() error { _, err := newGame(t).Join(" ", "bob", false); return err },
		"par zero":     func() error { return course(func(hole *domain.CourseHoleSnapshot) { hole.Par = 0 }) },
		"par eleven":   func() error { return course(func(hole *domain.CourseHoleSnapshot) { hole.Par = 11 }) },
		"blank track":  func() error { return course(func(hole *domain.CourseHoleSnapshot) { hole.Drinks[0].TrackName = " " }) },
		"blank drink":  func() error { return course(func(hole *domain.CourseHoleSnapshot) { hole.Drinks[0].Name = " " }) },
		"invalid latitude": func() error {
			pubs := make([]domain.PubSnapshot, domain.HoleCount)
			for index := range pubs {
				pubs[index] = domain.PubSnapshot{Name: "Pub", Latitude: 91}
			}
			_, err := domain.NewPubRoute(pubs, nil)
			return err
		},
	}
	for name, attempt := range cases {
		t.Run(name, func(t *testing.T) {
			if err := attempt(); err == nil {
				t.Fatal("invalid input accepted")
			}
		})
	}
}

func TestPlayerNamesKeepSpacesAndCourseNamesAreTrimmed(t *testing.T) {
	game, _, err := domain.NewRound("game", "PAR001", "host", " Alice ", domain.RoundOptions{})
	if err != nil || game.Snapshot().Players[0].Name != " Alice " {
		t.Fatal(game, err)
	}
	holes := domain.DefaultCourse().Holes()
	holes[0].Drinks[0] = domain.DrinkChoiceSnapshot{TrackName: " Route A ", Name: " Beer "}
	course, err := domain.NewCourse(holes)
	if err != nil {
		t.Fatal(err)
	}
	if drink := course.Holes()[0].Drinks[0]; drink.TrackName != "Route A" || drink.Name != "Beer" {
		t.Fatal(drink)
	}
}
