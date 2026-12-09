exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE outbox_events (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      event_id UUID NOT NULL UNIQUE,
      event_type VARCHAR(255) NOT NULL,
      aggregate_type VARCHAR(100) NOT NULL,
      aggregate_id UUID NOT NULL,
      payload JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      published_at TIMESTAMPTZ,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT
    );

    CREATE INDEX idx_outbox_events_pending
      ON outbox_events(created_at)
      WHERE published_at IS NULL;
  `)
}

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS outbox_events;
  `)
}
