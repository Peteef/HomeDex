-- The accounts domain checks the upper limit: a CHECK cannot change later without rebuilding
-- users, which other tables reference.
ALTER TABLE users ADD COLUMN partner_slot INTEGER CHECK (partner_slot >= 1);
