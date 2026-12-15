-- Biometric login demo: one row per registered user.
-- No raw fingerprint or photo is stored, only a SourceAFIS template and a salted SHA-512 photo hash.
CREATE TABLE IF NOT EXISTS biometric_users (
  id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username             TEXT        NOT NULL,
  username_key         TEXT        NOT NULL UNIQUE,
  fingerprint_template TEXT        NOT NULL,
  photo_salt           TEXT        NOT NULL,
  photo_hash           TEXT        NOT NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
)
