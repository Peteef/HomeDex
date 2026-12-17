-- No upper bound: a slot is a partner while its art file exists.
ALTER TABLE users ADD COLUMN partner_slot INTEGER CHECK (partner_slot >= 1);
