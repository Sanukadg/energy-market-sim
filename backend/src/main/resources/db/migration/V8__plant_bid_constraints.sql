ALTER TABLE power_plants ADD COLUMN min_bid_percent DECIMAL(6, 2);
ALTER TABLE power_plants ADD COLUMN max_bid_percent DECIMAL(6, 2);

CREATE TABLE plant_allowed_bid_hours (
    plant_id UUID NOT NULL REFERENCES power_plants(id),
    hour_period SMALLINT NOT NULL,
    PRIMARY KEY (plant_id, hour_period)
);
