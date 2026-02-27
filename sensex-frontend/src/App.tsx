import { useState, useEffect, useCallback } from 'react'
import { TrendingUp, TrendingDown, RefreshCw, Clock, BarChart3 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

interface Stock {
  ticker: string
  name: string
  current_price: number
  previous_close: number
  change: number
  change_pct: number
}

interface TopMoversData {
  top_gainers: Stock[]
  top_losers: Stock[]
  all_stocks: Stock[]
  last_updated: string
  total_stocks: number
}

function StockCard({ stock, rank }: { stock: Stock; rank: number }) {
  const isPositive = stock.change_pct >= 0
  return (
    <div className="flex items-center justify-between p-4 rounded-lg border bg-white hover:shadow-md transition-shadow">
      <div className="flex items-center gap-4">
        <span className="text-lg font-bold text-gray-400 w-8">#{rank}</span>
        <div>
          <p className="font-semibold text-gray-900">{stock.name}</p>
          <p className="text-sm text-gray-500">{stock.ticker.replace('.BO', '')}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-bold text-lg text-gray-900">
          {'\u20B9'}{stock.current_price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </p>
        <div className={`flex items-center justify-end gap-1 ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
          {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          <span className="font-medium text-sm">
            {isPositive ? '+' : ''}{stock.change.toFixed(2)} ({isPositive ? '+' : ''}{stock.change_pct.toFixed(2)}%)
          </span>
        </div>
      </div>
    </div>
  )
}

function StockTable({ stocks }: { stocks: Stock[] }) {
  return (
    <div className="rounded-lg border bg-white overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead className="font-semibold">#</TableHead>
            <TableHead className="font-semibold">Stock</TableHead>
            <TableHead className="font-semibold text-right">Price ({'\u20B9'})</TableHead>
            <TableHead className="font-semibold text-right">Prev Close ({'\u20B9'})</TableHead>
            <TableHead className="font-semibold text-right">Change ({'\u20B9'})</TableHead>
            <TableHead className="font-semibold text-right">Change %</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {stocks.map((stock, i) => {
            const isPositive = stock.change_pct >= 0
            return (
              <TableRow key={stock.ticker} className="hover:bg-gray-50">
                <TableCell className="font-medium text-gray-500">{i + 1}</TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium text-gray-900">{stock.name}</p>
                    <p className="text-xs text-gray-500">{stock.ticker.replace('.BO', '')}</p>
                  </div>
                </TableCell>
                <TableCell className="text-right font-medium">
                  {stock.current_price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right text-gray-500">
                  {stock.previous_close.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className={`text-right font-medium ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
                  {isPositive ? '+' : ''}{stock.change.toFixed(2)}
                </TableCell>
                <TableCell className="text-right">
                  <Badge
                    variant={isPositive ? 'default' : 'destructive'}
                    className={`${isPositive ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : 'bg-red-100 text-red-700 hover:bg-red-100'}`}
                  >
                    {isPositive ? '+' : ''}{stock.change_pct.toFixed(2)}%
                  </Badge>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

function App() {
  const [data, setData] = useState<TopMoversData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${API_URL}/api/top-movers?limit=10`)
      if (!response.ok) throw new Error('Failed to fetch data')
      const result: TopMoversData = await response.json()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(() => fetchData(true), 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchData])

  const formatTime = (isoString: string) => {
    const date = new Date(isoString)
    return date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 rounded-lg p-2">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Sensex Top Movers</h1>
                <p className="text-sm text-gray-500">BSE Sensex 30 - Daily Gainers & Losers</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {data && (
                <div className="hidden sm:flex items-center gap-1 text-sm text-gray-500">
                  <Clock className="w-4 h-4" />
                  <span>Updated: {formatTime(data.last_updated)}</span>
                </div>
              )}
              <button
                onClick={() => fetchData(true)}
                disabled={refreshing}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        {loading && !data && (
          <div className="flex flex-col items-center justify-center py-20">
            <RefreshCw className="w-10 h-10 text-blue-600 animate-spin mb-4" />
            <p className="text-gray-600 text-lg">Loading market data...</p>
            <p className="text-gray-400 text-sm mt-1">Fetching Sensex 30 stocks</p>
          </div>
        )}

        {error && !data && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="bg-red-100 text-red-700 rounded-lg p-6 text-center max-w-md">
              <p className="font-semibold text-lg mb-2">Failed to load data</p>
              <p className="text-sm mb-4">{error}</p>
              <button
                onClick={() => fetchData()}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {data && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <Card className="bg-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">Total Stocks Tracked</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-gray-900">{data.total_stocks}</p>
                  <p className="text-xs text-gray-400 mt-1">BSE Sensex 30 constituents</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-emerald-600 flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" /> Top Gainers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-emerald-600">{data.top_gainers.length}</p>
                  {data.top_gainers.length > 0 && (
                    <p className="text-xs text-gray-400 mt-1">
                      Best: {data.top_gainers[0].name} (+{data.top_gainers[0].change_pct.toFixed(2)}%)
                    </p>
                  )}
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-red-600 flex items-center gap-1">
                    <TrendingDown className="w-4 h-4" /> Top Losers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-red-600">{data.top_losers.length}</p>
                  {data.top_losers.length > 0 && (
                    <p className="text-xs text-gray-400 mt-1">
                      Worst: {data.top_losers[0].name} ({data.top_losers[0].change_pct.toFixed(2)}%)
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Tabs for different views */}
            <Tabs defaultValue="cards" className="space-y-4">
              <TabsList className="bg-white border">
                <TabsTrigger value="cards">Card View</TabsTrigger>
                <TabsTrigger value="table">Table View</TabsTrigger>
              </TabsList>

              <TabsContent value="cards">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Top Gainers */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp className="w-5 h-5 text-emerald-600" />
                      <h2 className="text-xl font-bold text-gray-900">Top Gainers</h2>
                    </div>
                    <div className="space-y-3">
                      {data.top_gainers.length > 0 ? (
                        data.top_gainers.map((stock, i) => (
                          <StockCard key={stock.ticker} stock={stock} rank={i + 1} />
                        ))
                      ) : (
                        <p className="text-gray-500 text-center py-8">No gainers today</p>
                      )}
                    </div>
                  </div>

                  {/* Top Losers */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingDown className="w-5 h-5 text-red-600" />
                      <h2 className="text-xl font-bold text-gray-900">Top Losers</h2>
                    </div>
                    <div className="space-y-3">
                      {data.top_losers.length > 0 ? (
                        data.top_losers.map((stock, i) => (
                          <StockCard key={stock.ticker} stock={stock} rank={i + 1} />
                        ))
                      ) : (
                        <p className="text-gray-500 text-center py-8">No losers today</p>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="table">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-4">All Sensex 30 Stocks (Sorted by Change %)</h2>
                  <StockTable stocks={data.all_stocks} />
                </div>
              </TabsContent>
            </Tabs>

            {/* Mobile last updated */}
            <div className="sm:hidden mt-6 text-center">
              <div className="flex items-center justify-center gap-1 text-sm text-gray-400">
                <Clock className="w-3 h-3" />
                <span>Updated: {formatTime(data.last_updated)}</span>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t bg-white mt-8">
        <div className="max-w-6xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-400">
            Data sourced from Yahoo Finance. Prices may be delayed. Auto-refreshes every 5 minutes.
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
