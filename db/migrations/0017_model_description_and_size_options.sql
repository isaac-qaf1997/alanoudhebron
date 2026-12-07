-- Product description shown on the product page, and a product-level list of
-- sizes the customer chooses from when stock is counted per colour.
-- Additive only: existing products get an empty description and no size list.
ALTER TABLE models ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE models ADD COLUMN IF NOT EXISTS size_options jsonb NOT NULL DEFAULT '[]'::jsonb;
