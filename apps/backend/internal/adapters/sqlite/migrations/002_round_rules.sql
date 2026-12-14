-- +goose Up
ALTER TABLE games ADD COLUMN penalties_disabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE games ADD COLUMN wildcards_disabled INTEGER NOT NULL DEFAULT 0;

-- +goose Down
ALTER TABLE games DROP COLUMN wildcards_disabled;
ALTER TABLE games DROP COLUMN penalties_disabled;
