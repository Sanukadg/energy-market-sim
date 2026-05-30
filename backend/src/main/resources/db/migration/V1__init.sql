-- Users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Power Plants
CREATE TABLE power_plants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL UNIQUE,
    fuel_type VARCHAR(30) NOT NULL,
    total_capacity_mw NUMERIC(10,2) NOT NULL,
    committed_capacity_mw NUMERIC(10,2) NOT NULL DEFAULT 0,
    approved_capacity_cost_per_hour NUMERIC(12,2),
    avg_energy_cost_per_kwh NUMERIC(10,4) NOT NULL,
    avg_bid_rate_per_kwh NUMERIC(10,4),
    registered_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    active BOOLEAN NOT NULL DEFAULT true
);

ALTER TABLE users ADD COLUMN plant_id UUID REFERENCES power_plants(id);

-- Demand Schedules
CREATE TABLE demand_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_date DATE NOT NULL,
    published_at TIMESTAMPTZ,
    published_by UUID REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    market_type VARCHAR(20) NOT NULL DEFAULT 'ENERGY',
    UNIQUE (schedule_date, market_type)
);

-- Demand Slots (24 per schedule)
CREATE TABLE demand_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_id UUID NOT NULL REFERENCES demand_schedules(id) ON DELETE CASCADE,
    period SMALLINT NOT NULL CHECK (period BETWEEN 1 AND 24),
    total_demand_mw NUMERIC(10,2) NOT NULL,
    committed_capacity_mw NUMERIC(10,2) NOT NULL,
    market_capacity_mw NUMERIC(10,2) GENERATED ALWAYS AS (total_demand_mw - committed_capacity_mw) STORED,
    UNIQUE (schedule_id, period)
);

-- Bid Submissions
CREATE TABLE bid_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id UUID NOT NULL REFERENCES power_plants(id),
    bid_date DATE NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    submitted_by UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'SUBMITTED',
    market_type VARCHAR(20) NOT NULL DEFAULT 'ENERGY',
    UNIQUE (plant_id, bid_date, market_type)
);

-- Hourly Bids
CREATE TABLE hourly_bids (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES bid_submissions(id) ON DELETE CASCADE,
    period SMALLINT NOT NULL CHECK (period BETWEEN 1 AND 24),
    is_bidding BOOLEAN NOT NULL DEFAULT true,
    reason_code VARCHAR(30),
    bid_capacity_mw NUMERIC(10,2),
    bid_rate_per_kwh NUMERIC(10,4),
    UNIQUE (submission_id, period)
);

-- Bid Results
CREATE TABLE bid_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_date DATE NOT NULL,
    period SMALLINT NOT NULL CHECK (period BETWEEN 1 AND 24),
    plant_id UUID NOT NULL REFERENCES power_plants(id),
    market_type VARCHAR(20) NOT NULL DEFAULT 'ENERGY',
    accepted_capacity_mw NUMERIC(10,2) NOT NULL DEFAULT 0,
    accepted_rate_per_kwh NUMERIC(10,4),
    market_clearing_price NUMERIC(10,4),
    energy_cost_per_kwh NUMERIC(10,4),
    price1 NUMERIC(15,2),
    price2 NUMERIC(15,2),
    profit1 NUMERIC(15,2),
    profit2 NUMERIC(15,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (schedule_date, period, plant_id, market_type)
);

CREATE INDEX idx_bid_submissions_date ON bid_submissions(bid_date);
CREATE INDEX idx_bid_results_date ON bid_results(schedule_date);
CREATE INDEX idx_bid_results_plant ON bid_results(plant_id);
CREATE INDEX idx_hourly_bids_submission ON hourly_bids(submission_id);
