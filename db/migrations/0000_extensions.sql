-- Extensions the schema depends on, installed before any table uses them.
-- citext: case-insensitive users.email.
CREATE EXTENSION IF NOT EXISTS citext;
