'use client'

import { useEffect, useState } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { createClient } from '@/lib/supabase/client'
import { format, subDays } from 'date-fns'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface ChartPoint {
  date: string
  dateLabel: string
  gas: number
  target: number
}

const CUSTOM_TOOLTIP = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-surface-300 rounded-lg p-3 shadow-card text-sm">
      <p className="font-medium text-gray-700 mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-gray-500 capitalize">{p.name}:</span>
          <span className="font-medium text-gray-800">{p.value.toFixed(1)} m³</span>
        </div>
      ))}
    </div>
  )
}

export default function ProductionChart() {
  const supabase = createClient()
  const [data, setData] = useState<ChartPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<14 | 30>(14)

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period])

  async function loadData() {
    setLoading(true)
    const from = subDays(new Date(), period).toISOString().split('T')[0]

    const { data: logs } = await supabase
      .from('production_logs')
      .select('date, gas_produced_m3')
      .gte('date', from)
      .order('date')

    // Aggregate by date
    const byDate: Record<string, number> = {}
    for (let i = 0; i < period; i++) {
      const d = subDays(new Date(), period - 1 - i).toISOString().split('T')[0]
      byDate[d] = 0
    }
    ;(logs ?? []).forEach(log => {
      if (byDate[log.date] !== undefined) {
        byDate[log.date] += log.gas_produced_m3
      }
    })

    const points: ChartPoint[] = Object.entries(byDate).map(([date, gas]) => ({
      date,
      dateLabel: format(new Date(date), 'd MMM'),
      gas: Math.round(gas * 10) / 10,
      target: 450, // example target line
    }))

    setData(points)
    setLoading(false)
  }

  // Trend calc
  const recent = data.slice(-7).reduce((s, d) => s + d.gas, 0)
  const prior  = data.slice(-14, -7).reduce((s, d) => s + d.gas, 0)
  const trend  = prior > 0 ? ((recent - prior) / prior) * 100 : 0
  const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus
  const trendColor = trend > 0 ? 'text-green-600' : trend < 0 ? 'text-red-500' : 'text-gray-400'

  return (
    <div className="card p-5 h-full">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Gas Production</h2>
          <div className="flex items-center gap-2 mt-1">
            <TrendIcon size={13} className={trendColor} />
            <span className={`text-xs font-medium ${trendColor}`}>
              {trend > 0 ? '+' : ''}{trend.toFixed(1)}% vs prior period
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-surface-100 rounded-md p-0.5">
          {([14, 30] as const).map(d => (
            <button
              key={d}
              onClick={() => setPeriod(d)}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                period === d
                  ? 'bg-white text-gray-800 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-[220px] flex items-end gap-1 pb-4">
          {Array.from({ length: period }).map((_, i) => (
            <div
              key={i}
              className="skeleton flex-1"
              style={{ height: `${30 + Math.random() * 60}%` }}
            />
          ))}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="gasGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#1B5E3B" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#1B5E3B" stopOpacity={0}    />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E2DB" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              tick={{ fontSize: 11, fill: '#9CA3AF' }}
              tickLine={false}
              axisLine={false}
              interval={period === 14 ? 1 : 4}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#9CA3AF' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={v => `${v}`}
            />
            <Tooltip content={<CUSTOM_TOOLTIP />} />
            <Area
              type="monotone"
              dataKey="gas"
              name="Produced"
              stroke="#1B5E3B"
              strokeWidth={2}
              fill="url(#gasGrad)"
              dot={false}
              activeDot={{ r: 4, fill: '#1B5E3B', strokeWidth: 2, stroke: '#fff' }}
            />
            <Area
              type="monotone"
              dataKey="target"
              name="Target"
              stroke="#D4860B"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              fill="none"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
