-- Market capacity is what is left for plants to bid on once committed capacity
-- is used. When committed capacity exceeds demand that is zero, not negative.
-- PostgreSQL 16 cannot alter a generated expression, so the column is rebuilt;
-- its stored values are recomputed from demand and committed capacity.
ALTER TABLE demand_slots DROP COLUMN market_capacity_mw;
ALTER TABLE demand_slots
    ADD COLUMN market_capacity_mw NUMERIC(10,2)
    GENERATED ALWAYS AS (GREATEST(total_demand_mw - committed_capacity_mw, 0)) STORED;
