import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { type TokensResult, type Token } from '../../services/api'
import { staggerContainer, staggerItem } from '../../animations/variants'

interface LexicalStageProps {
  data: TokensResult
  onTokenClick?: (token: Token) => void
}

const TYPE_ORDER = ['Keyword', 'Identifier', 'Constant', 'Operator', 'Separator', 'Comment']

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <motion.div variants={staggerItem}
      className="glass flex flex-col items-center p-3 rounded-xl min-w-[90px]">
      <div className="text-2xl font-bold mono" style={{ color }}>{value}</div>
      <div className="text-xs text-text-muted mt-0.5 text-center">{label}</div>
    </motion.div>
  )
}

const BADGE_CLASS: Record<string, string> = {
  Keyword: 'badge-keyword', Identifier: 'badge-identifier',
  Constant: 'badge-constant', Operator: 'badge-operator',
  Separator: 'badge-separator', Comment: 'badge-comment',
}

export default function LexicalStage({ data, onTokenClick }: LexicalStageProps) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [sortCol, setSortCol] = useState<'num' | 'type' | 'line'>('num')
  const [sortAsc, setSortAsc] = useState(true)

  const filteredTokens = useMemo(() => {
    let tokens = data.tokens
    if (search) {
      const q = search.toLowerCase()
      tokens = tokens.filter(t =>
        t.lexeme.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q)
      )
    }
    if (typeFilter !== 'All') {
      tokens = tokens.filter(t => t.type === typeFilter)
    }
    return [...tokens].sort((a, b) => {
      let cmp = 0
      if (sortCol === 'num')  cmp = a.num  - b.num
      if (sortCol === 'type') cmp = a.type.localeCompare(b.type)
      if (sortCol === 'line') cmp = a.line - b.line
      return sortAsc ? cmp : -cmp
    })
  }, [data.tokens, search, typeFilter, sortCol, sortAsc])

  const toggleSort = (col: typeof sortCol) => {
    if (sortCol === col) setSortAsc(a => !a)
    else { setSortCol(col); setSortAsc(true) }
  }

  const s = data.stats

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Stats */}
      <motion.div variants={staggerContainer} initial="hidden" animate="visible"
        className="flex flex-wrap gap-2">
        <StatCard label="Total"       value={s.total}       color="#e6edf3" />
        <StatCard label="Keywords"    value={s.keywords}    color="#ff7b72" />
        <StatCard label="Identifiers" value={s.identifiers} color="#79c0ff" />
        <StatCard label="Constants"   value={s.constants}   color="#a5d6ff" />
        <StatCard label="Operators"   value={s.operators}   color="#ff9a6c" />
        <StatCard label="Separators"  value={s.separators}  color="#8b949e" />
        <StatCard label="Comments"    value={s.comments}    color="#6e7681" />
      </motion.div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[160px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-3.5 h-3.5"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search tokens…"
            className="w-full pl-8 pr-3 py-2 text-sm bg-bg-card border border-bg-border
                       rounded-lg text-text-primary placeholder-text-muted
                       focus:outline-none focus:border-primary/60 transition-colors" />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-bg-card border border-bg-border rounded-lg
                     text-text-primary focus:outline-none focus:border-primary/60 transition-colors">
          <option>All</option>
          {TYPE_ORDER.map(t => <option key={t}>{t}</option>)}
        </select>
        <span className="text-xs text-text-muted">{filteredTokens.length} tokens</span>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto rounded-xl border border-bg-border">
        <table className="cv-table">
          <thead>
            <tr>
              {[
                { label: '#',    col: 'num'  as const },
                { label: 'Lexeme',    col: null },
                { label: 'Type',      col: 'type' as const },
                { label: 'Line',      col: 'line' as const },
              ].map(({ label, col }) => (
                <th key={label}
                  onClick={() => col && toggleSort(col)}
                  className={col ? 'cursor-pointer select-none hover:text-text-primary' : ''}>
                  <span className="flex items-center gap-1">
                    {label}
                    {col && sortCol === col && (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="3">
                        {sortAsc
                          ? <polyline points="18 15 12 9 6 15"/>
                          : <polyline points="6 9 12 15 18 9"/>}
                      </svg>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredTokens.map((token, i) => (
              <motion.tr key={`${token.num}-${i}`}
                custom={i} variants={staggerItem} initial="hidden" animate="visible"
                onClick={() => onTokenClick?.(token)}
                className="cursor-pointer group">
                <td className="text-text-muted mono text-xs">{token.num}</td>
                <td className="mono font-medium text-text-primary">{token.lexeme}</td>
                <td>
                  <span className={`px-2 py-0.5 rounded-md text-xs font-medium
                                   ${BADGE_CLASS[token.type] || 'badge-separator'}`}>
                    {token.type}
                  </span>
                </td>
                <td className="text-text-muted">{token.line}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        {filteredTokens.length === 0 && (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">
            No tokens match your search.
          </div>
        )}
      </div>
    </div>
  )
}
