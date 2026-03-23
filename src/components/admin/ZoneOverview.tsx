import Link from 'next/link'
import { ArrowRight, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Zone {
  id: string
  name: string
  distributor_count: number
  consumer_count: number
  plant_count: number
}

export default function ZoneOverview({ zones }: { zones: Zone[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-surface-200">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Zone Overview</h2>
          <p className="text-xs text-gray-400 mt-0.5">Active operational zones</p>
        </div>
        <Link
          href="/admin/zones"
          className="flex items-center gap-1 text-xs text-forest-700 font-medium hover:text-forest-900"
        >
          Manage zones <ArrowRight size={12} />
        </Link>
      </div>

      {zones.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <MapPin size={20} className="text-gray-300 mb-2" />
          <p className="text-sm text-gray-500">No zones configured yet</p>
          <Link href="/admin/zones" className="btn-primary mt-3 text-xs py-1.5">
            Add first zone
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-surface-50">
                <th className="table-th">Zone</th>
                <th className="table-th text-right">Plants</th>
                <th className="table-th text-right">Distributors</th>
                <th className="table-th text-right">Consumers</th>
                <th className="table-th text-right">Coverage</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((zone, i) => {
                const coverage = Math.min(
                  100,
                  Math.round((zone.consumer_count / Math.max(zone.distributor_count * 50, 1)) * 100)
                )
                return (
                  <tr
                    key={zone.id}
                    className={cn('hover:bg-surface-50 transition-colors', i > 0 && 'border-t border-surface-200')}
                  >
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-forest-50 border border-forest-100 flex items-center justify-center">
                          <MapPin size={11} className="text-forest-700" />
                        </div>
                        <Link
                          href={`/admin/zones/${zone.id}`}
                          className="font-medium text-gray-800 hover:text-forest-700 transition-colors"
                        >
                          {zone.name}
                        </Link>
                      </div>
                    </td>
                    <td className="table-td text-right tabular-nums">{zone.plant_count}</td>
                    <td className="table-td text-right tabular-nums">{zone.distributor_count}</td>
                    <td className="table-td text-right tabular-nums">{zone.consumer_count.toLocaleString('en-IN')}</td>
                    <td className="table-td text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 bg-surface-300 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-forest-600 rounded-full"
                            style={{ width: `${coverage}%` }}
                          />
                        </div>
                        <span className="text-xs tabular-nums text-gray-500">{coverage}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
