CREATE TABLE simulation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    start_date DATE NOT NULL,
    days SMALLINT NOT NULL,
    default_strategy VARCHAR(50) NOT NULL,
    plant_strategies JSONB,
    status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE simulation_daily_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL REFERENCES simulation_runs(id) ON DELETE CASCADE,
    sim_date DATE NOT NULL,
    avg_mcp NUMERIC(10,4),
    min_mcp NUMERIC(10,4),
    max_mcp NUMERIC(10,4),
    peak_period_mcp NUMERIC(10,4),
    total_dispatched_mwh NUMERIC(12,2),
    total_system_cost NUMERIC(18,2),
    UNIQUE (run_id, sim_date)
);

CREATE TABLE simulation_plant_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL REFERENCES simulation_runs(id) ON DELETE CASCADE,
    plant_id UUID NOT NULL REFERENCES power_plants(id),
    total_accepted_mwh NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_profit1 NUMERIC(18,2) NOT NULL DEFAULT 0,
    total_profit2 NUMERIC(18,2) NOT NULL DEFAULT 0,
    dispatch_hours SMALLINT NOT NULL DEFAULT 0,
    avg_bid_rate NUMERIC(10,4),
    UNIQUE (run_id, plant_id)
);

CREATE INDEX idx_simulation_daily_run ON simulation_daily_metrics(run_id);
CREATE INDEX idx_simulation_plant_run ON simulation_plant_metrics(run_id);
