import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { type SymbolTableResult, type SymbolEntry } from '../../services/api'
import { staggerContainer, staggerItem } from '../../animations/variants'

interface SymbolTableStageProps {
  data: SymbolTableResult
  onSymbolClick?: (entry: SymbolEntry) => void
}

const KIND_COLORS: Record<string, string> = {
  function:  '#3B82F6',
  variable:  '#10B981',
  parameter: '#F59E0B',
}

export default function SymbolTableStage({ data, onSymbolClick }: SymbolTableStageProps) {
  const [search, setSearch] = useState('')
  const [selectedKind, setSelectedKind] = useState('All')

  const filtered = useMemo(() => {
    let entries = data.entries
    if (search) {
      const q = search.toLowerCase()
      entries = entries.filter(e =>
        e.identifier.toLowerCase().includes(q) ||
        e.type.toLowerCase().includes(q) ||
        e.scope.toLowerCase().includes(q)
      )
    }
    if (selectedKind !== 'All') {
      entries = entries.filter(e => e.kind === selectedKind)
    }
    return entries
  }, [data.entries, search, selectedKind])

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header stats */}
      <div className="flex gap-2 flex-wrap">
        {['function', 'variable', 'parameter'].map(kind => {
          const count = data.entries.filter(e => e.kind === kind).length
          return (
            <div key={kind}
              className="glass flex items-center gap-2 px-3 py-2 rounded-lg">
              <div className="w-2 h-2 rounded-full" style={{ background: KIND_COLORS[kind] }}/>
              <span className="text-xs text-text-muted capitalize">{kind}s</span>
              <span className="text-sm font-bold mono" style={{ color: KIND_COLORS[kind] }}>{count}</span>
            </div>
          )
        })}
        <div className="glass flex items-center gap-2 px-3 py-2 rounded-lg ml-auto">
          <span className="text-xs text-text-muted">Total</span>
          <span className="text-sm font-bold text-text-primary mono">{data.count}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-3.5 h-3.5"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search symbols…"
            className="w-full pl-8 pr-3 py-2 text-sm bg-bg-card border border-bg-border
                       rounded-lg text-text-primary placeholder-text-muted
                       focus:outline-none focus:border-primary/60 transition-colors" />
        </div>
        <select value={selectedKind} onChange={e => setSelectedKind(e.target.value)}
          className="px-3 py-2 text-sm bg-bg-card border border-bg-border rounded-lg
                     text-text-primary focus:outline-none focus:border-primary/60">
          <option>All</option>
          <option value="function">Functions</option>
          <option value="variable">Variables</option>
          <option value="parameter">Parameters</option>
        </select>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto rounded-xl border border-bg-border">
        <table className="cv-table">
          <thead>
            <tr>
              <th>Identifier</th>
              <th>Type</th>
              <th>Scope</th>
              <th>Line</th>
              <th>Address</th>
              <th>Value</th>
              <th>Size</th>
            </tr>
          </thead>
          <motion.tbody variants={staggerContainer} initial="hidden" animate="visible">
            {filtered.map((entry, i) => (
              <motion.tr key={`${entry.identifier}-${i}`}
                custom={i} variants={staggerItem}
                onClick={() => onSymbolClick?.(entry)}
                className="cursor-pointer">
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ background: KIND_COLORS[entry.kind] || '#6B7280' }}/>
                    <span className="mono font-medium text-text-primary">{entry.identifier}</span>
                  </div>
                </td>
                <td className="mono text-sm" style={{ color: '#A78BFA' }}>{entry.type}</td>
                <td className="text-text-muted text-xs mono">{entry.scope}</td>
                <td className="text-text-muted text-sm">{entry.line ?? '—'}</td>
                <td className="mono text-xs" style={{ color: '#06B6D4' }}>{entry.address}</td>
                <td className="mono text-sm text-text-secondary">{entry.value}</td>
                <td className="text-text-muted text-xs">{entry.size}B</td>
              </motion.tr>
            ))}
          </motion.tbody>
        </table>
        {filtered.length === 0 && (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">
            No symbols found.
          </div>
        )}
      </div>
    </div>
  )
}
