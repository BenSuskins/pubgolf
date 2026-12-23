package domain

type FailureKind string

const (
	Invalid       FailureKind = "invalid"
	NotFound      FailureKind = "not-found"
	Forbidden     FailureKind = "forbidden"
	Conflict      FailureKind = "conflict"
	DuplicateCode FailureKind = "duplicate-code"
	StaleVersion  FailureKind = "stale-version"
	Unavailable   FailureKind = "unavailable"
)

// Failure is a broken rule or an expected problem, with a message that is safe to show to players.
type Failure struct {
	Kind    FailureKind
	Message string
}

func (f *Failure) Error() string                  { return f.Message }
func Fail(kind FailureKind, message string) error { return &Failure{kind, message} }
