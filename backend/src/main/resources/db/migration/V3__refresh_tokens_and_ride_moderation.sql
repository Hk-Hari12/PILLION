-- Add persistent refresh tokens for rotation/revocation and soft-moderation columns on rides

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens (user_id);

ALTER TABLE rides
    ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS moderation_reason TEXT;
