-- No upper bound here (the accounts domain checks it): a CHECK cannot change without rebuilding
-- users, which other tables reference.
ALTER TABLE users ADD COLUMN partner_slot INTEGER CHECK (partner_slot >= 1);
