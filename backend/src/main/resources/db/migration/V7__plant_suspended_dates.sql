CREATE TABLE plant_suspended_dates (
    plant_id UUID NOT NULL REFERENCES power_plants(id),
    suspended_date DATE NOT NULL,
    PRIMARY KEY (plant_id, suspended_date)
);

ALTER TABLE power_plants DROP COLUMN suspended_until;
