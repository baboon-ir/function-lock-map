# Function Lock Map (MVP)

Local-first web app to model functions, contracts, and ADRs as a strict graph, with locking + exports.

## Run

```bash
npm install
npm --prefix server install
npm --prefix client install
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:3001

## Data
- Source of truth: `data/map.json`
- API:
  - GET `/api/map`
  - POST `/api/map`
  - POST `/api/export`
