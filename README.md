# Sri Lankan Electricity Market Simulation

A research tool to study how **merit-order bidding competition** would affect clearing prices, plant profits, and dispatch patterns in the Sri Lankan generation fleet.

This is **not** an operational bidding platform — it runs automated multi-day simulations with rule-based plant agents competing in a model of the spec's 10-plant fleet.

## What it simulates

- **Fleet:** 10 plants from the spec (coal, LNG, hydro, diesel, BESS, etc.)
- **Demand:** Spec §7.3 24-hour Sri Lankan system profile (900 MW committed, peak ~2600 MW)
- **Clearing:** Merit-order dispatch with partial fill and market clearing price (MCP)
- **Agents:** Simple rule-based bid strategies per plant

## Bid strategies

| Strategy | Behaviour |
|----------|-----------|
| **Marginal Cost** | Bid at energy cost — competitive baseline |
| **Markup** | Cost × 1.15 — typical thermal IPP |
| **Historical** | Use plant's rolling average bid rate |
| **Strategic** | Bid 10% below historical rate to increase acceptance |

## Quick Start

```bash
export JWT_SECRET="dev-secret-change-in-production-min-32-chars!!"
docker compose up --build -d
```

- **Simulation Lab:** http://localhost:8888/simulation (login: `admin` / `admin123`)
- **API:** http://localhost:8080/api/v1/simulation/run

## Configure fleet & demand

On the Simulation Lab page:

- **Plant Fleet** — expand to edit the 10-plant list (name, fuel, capacity, costs). Use **Load defaults** for the spec example, or add/remove plants.
- **Demand Profile** — expand to edit committed capacity and 24 hourly MW values (spec §7.3 defaults pre-loaded).
- **Reset DB fleet** — restores the default 10 plants in the database.

Each run saves the plant/demand config used (stored on the run record).

## Delete past runs

Click **Delete** next to any run in the Past Runs table.

## Run a simulation (API)

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}' | jq -r .token)

curl -X POST http://localhost:8080/api/v1/simulation/run \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"All marginal cost","startDate":"2026-01-01","days":30,"defaultStrategy":"MARGINAL_COST"}'
```

## Compare scenarios

Run multiple simulations with different strategies and compare:

- Daily MCP curves (avg vs peak evening)
- System cost (Rs/day)
- Profit distribution by plant and fuel type
- Market share (% of dispatched MWh)

## Stack

Spring Boot · PostgreSQL · React · Recharts · Docker

## Manual market ops (optional)

The original operator/NSO workflow (`/nso/*`, `/plant/*`) remains available for debugging individual days.
