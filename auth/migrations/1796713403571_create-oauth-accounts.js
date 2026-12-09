exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE oauth_accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider VARCHAR(50) NOT NULL,
      provider_user_id VARCHAR(255) NOT NULL,
      provider_email VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT uq_oauth_provider_user
        UNIQUE (provider, provider_user_id),

      CONSTRAINT uq_oauth_user_provider
        UNIQUE (user_id, provider)
    );

    CREATE INDEX idx_oauth_accounts_user_id
      ON oauth_accounts(user_id);
  `)
}

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS oauth_accounts;
  `)
}
