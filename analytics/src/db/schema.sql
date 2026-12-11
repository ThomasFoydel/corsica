CREATE TABLE IF NOT EXISTS analytics_events (
    event_id UUID PRIMARY KEY,
    event_type VARCHAR(255) NOT NULL,
    user_id UUID NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL,
    received_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    payload JSONB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_type_occurred_at
    ON analytics_events (event_type, occurred_at);

CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id
    ON analytics_events (user_id);