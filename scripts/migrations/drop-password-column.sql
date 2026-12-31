-- Run against existing PostgreSQL fitness_user_db to drop the legacy password column
-- Example:
--   docker exec -i fitness-postgres psql -U "$POSTGRES_USER" -d fitness_user_db < scripts/migrations/drop-password-column.sql
ALTER TABLE users DROP COLUMN IF EXISTS password;
