-- Optional "price before discount" shown crossed out next to the selling price.
-- Additive only: existing products get NULL (no discount shown).
ALTER TABLE models ADD COLUMN IF NOT EXISTS compare_at_price numeric(10, 2);
