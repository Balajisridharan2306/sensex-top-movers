from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
import yfinance as yf
from typing import Optional
import asyncio
import math
from concurrent.futures import ThreadPoolExecutor

app = FastAPI()

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

# Sensex 30 stocks with their BSE tickers
SENSEX_STOCKS = {
    "RELIANCE.BO": "Reliance Industries",
    "TCS.BO": "Tata Consultancy Services",
    "HDFCBANK.BO": "HDFC Bank",
    "INFY.BO": "Infosys",
    "ICICIBANK.BO": "ICICI Bank",
    "HINDUNILVR.BO": "Hindustan Unilever",
    "ITC.BO": "ITC",
    "SBIN.BO": "State Bank of India",
    "BHARTIARTL.BO": "Bharti Airtel",
    "KOTAKBANK.BO": "Kotak Mahindra Bank",
    "LT.BO": "Larsen & Toubro",
    "HCLTECH.BO": "HCL Technologies",
    "AXISBANK.BO": "Axis Bank",
    "ASIANPAINT.BO": "Asian Paints",
    "MARUTI.BO": "Maruti Suzuki",
    "SUNPHARMA.BO": "Sun Pharma",
    "TITAN.BO": "Titan Company",
    "BAJFINANCE.BO": "Bajaj Finance",
    "WIPRO.BO": "Wipro",
    "ULTRACEMCO.BO": "UltraTech Cement",
    "ONGC.BO": "ONGC",
    "NTPC.BO": "NTPC",
    "TATAMOTORS.BO": "Tata Motors",
    "JSWSTEEL.BO": "JSW Steel",
    "POWERGRID.BO": "Power Grid Corp",
    "M&M.BO": "Mahindra & Mahindra",
    "TATASTEEL.BO": "Tata Steel",
    "ADANIENT.BO": "Adani Enterprises",
    "BAJAJFINSV.BO": "Bajaj Finserv",
    "TECHM.BO": "Tech Mahindra",
}

executor = ThreadPoolExecutor(max_workers=5)


def is_valid_number(val: float) -> bool:
    """Check if a value is a valid finite number."""
    if val is None:
        return False
    try:
        return not (math.isnan(val) or math.isinf(val))
    except (TypeError, ValueError):
        return False


def fetch_stock_data(ticker: str) -> Optional[dict]:
    """Fetch current stock data for a given ticker."""
    try:
        stock = yf.Ticker(ticker)
        info = stock.fast_info
        current_price = info.last_price
        previous_close = info.previous_close

        if not is_valid_number(current_price) or not is_valid_number(previous_close) or previous_close == 0:
            return None

        change = current_price - previous_close
        change_pct = (change / previous_close) * 100

        if not is_valid_number(change) or not is_valid_number(change_pct):
            return None

        return {
            "ticker": ticker,
            "name": SENSEX_STOCKS.get(ticker, ticker.replace(".BO", "")),
            "current_price": round(current_price, 2),
            "previous_close": round(previous_close, 2),
            "change": round(change, 2),
            "change_pct": round(change_pct, 2),
        }
    except Exception:
        return None


def fetch_all_stocks() -> list[dict]:
    """Fetch data for all Sensex 30 stocks."""
    results = []
    tickers = list(SENSEX_STOCKS.keys())

    try:
        data = yf.download(tickers, period="2d", group_by="ticker", progress=False, threads=True)

        for ticker in tickers:
            try:
                name = SENSEX_STOCKS[ticker]
                ticker_data = data[ticker] if len(tickers) > 1 else data

                if ticker_data.empty or len(ticker_data) < 1:
                    continue

                last_row = ticker_data.iloc[-1]
                current_price = float(last_row["Close"])

                if len(ticker_data) >= 2:
                    prev_row = ticker_data.iloc[-2]
                    previous_close = float(prev_row["Close"])
                else:
                    previous_close = float(last_row["Open"])

                if not is_valid_number(current_price) or not is_valid_number(previous_close) or previous_close == 0:
                    continue

                change = current_price - previous_close
                change_pct = (change / previous_close) * 100

                if not is_valid_number(change) or not is_valid_number(change_pct):
                    continue

                results.append({
                    "ticker": ticker,
                    "name": name,
                    "current_price": round(current_price, 2),
                    "previous_close": round(previous_close, 2),
                    "change": round(change, 2),
                    "change_pct": round(change_pct, 2),
                })
            except Exception:
                continue
    except Exception:
        for ticker in tickers:
            result = fetch_stock_data(ticker)
            if result:
                results.append(result)

    return results


@app.get("/healthz")
async def healthz():
    return {"status": "ok"}


@app.get("/api/top-movers")
async def get_top_movers(limit: int = 10):
    """Get top gainers and losers from Sensex 30 stocks."""
    loop = asyncio.get_event_loop()
    stocks = await loop.run_in_executor(executor, fetch_all_stocks)

    if not stocks:
        return {
            "top_gainers": [],
            "top_losers": [],
            "all_stocks": [],
            "last_updated": datetime.now().isoformat(),
            "market_status": "Data unavailable",
        }

    sorted_by_gain = sorted(stocks, key=lambda x: x["change_pct"], reverse=True)

    top_gainers = [s for s in sorted_by_gain if s["change_pct"] > 0][:limit]
    top_losers = [s for s in reversed(sorted_by_gain) if s["change_pct"] < 0][:limit]

    return {
        "top_gainers": top_gainers,
        "top_losers": top_losers,
        "all_stocks": sorted_by_gain,
        "last_updated": datetime.now().isoformat(),
        "total_stocks": len(stocks),
    }


@app.get("/api/stock/{ticker}")
async def get_stock_detail(ticker: str):
    """Get detailed info for a specific stock."""
    if not ticker.endswith(".BO"):
        ticker = ticker + ".BO"

    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(executor, fetch_stock_data, ticker)

    if not result:
        return {"error": "Stock data not available", "ticker": ticker}

    try:
        stock = yf.Ticker(ticker)
        hist = stock.history(period="1mo")
        history = [
            {
                "date": idx.strftime("%Y-%m-%d"),
                "close": round(float(row["Close"]), 2),
                "volume": int(row["Volume"]),
            }
            for idx, row in hist.iterrows()
        ]
    except Exception:
        history = []

    result["history"] = history
    return result
