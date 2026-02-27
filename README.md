# Sensex Top Movers

A fullstack web app that displays daily top gainers and losers from the BSE Sensex 30 index.

## Features

- Tracks all 30 BSE Sensex constituent stocks
- Shows top gainers and losers with card view and table view
- Prices displayed in INR with color-coded changes
- Auto-refreshes every 5 minutes
- Responsive design

## Tech Stack

- **Backend**: Python, FastAPI, yfinance
- **Frontend**: React, TypeScript, Tailwind CSS, shadcn/ui

## Setup

### Backend
```bash
cd sensex-backend
poetry install
poetry run fastapi dev app/main.py
```

### Frontend
```bash
cd sensex-frontend
npm install
npm run dev
```

## Deployed URLs

- **Frontend**: https://sensex-movers-app-wdp0zv14.devinapps.com
- **Backend API**: https://app-axciomwg.fly.dev/api/top-movers
