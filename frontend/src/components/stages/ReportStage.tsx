import { motion } from 'framer-motion'
import { type ReportResult } from '../../services/api'
import { staggerContainer, staggerItem } from '../../animations/variants'
import {
  exportTokensCsv, exportSymbolTableCsv, exportTacTxt,
  exportReport, exportPdfReport
} from '../../utils/exportUtils'
import { type Token, type SymbolEntry, type TACInstruction } from '../../services/api'

interface ReportStageProps {
  data: ReportResult
  tokens: Token[]
  symbolEntries: SymbolEntry[]
  tacInstructions: TACInstruction[]
}

interface StatCardProps {
  label: string
  value: string | number
  color?: string
  icon: string
  description?: string
}

function StatCard({ label, value, color = '#e6edf3', icon, description }: StatCardProps) {
  return (
    <motion.div variants={staggerItem}
      className="glass rounded-xl p-4 flex flex-col gap-2 hover:border-primary/30 transition-colors border border-bg-border">
      <div className="flex items-center justify-between">
        <span className="text-2xl">{icon}</span>
        <span className="text-2xl font-bold mono" style={{ color }}>{value}</span>
      </div>
      <div>
        <div className="text-sm font-medium text-text-primary">{label}</div>
        {description && <div className="text-xs text-text-muted mt-0.5">{description}</div>}
      </div>
    </motion.div>
  )
}

function DownloadBtn({
  label, icon, onClick, color = 'primary'
}: { label: string; icon: string; onClick: () => void; color?: string }) {
  const colorMap: Record<string, string> = {
    primary: 'border-primary/30 text-primary hover:bg-primary/10',
    success: 'border-success/30 text-success hover:bg-success/10',
    warning: 'border-warning/30 text-warning hover:bg-warning/10',
    purple:  'border-purple-500/30 text-purple-400 hover:bg-purple-500/10',
    cyan:    'border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10',
    orange:  'border-orange-500/30 text-orange-400 hover:bg-orange-500/10',
  }
  return (
    <button onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium
                  transition-all duration-200 bg-bg-card
                  ${colorMap[color] || colorMap.primary}`}>
      <span>{icon}</span>
      {label}
    </button>
  )
}

export default function ReportStage({ data, tokens, symbolEntries, tacInstructions }: ReportStageProps) {
  const c = data.counts

  const cards: StatCardProps[] = [
    { icon: '🔤', label: 'Total Tokens',     value: c.total_tokens,           color: '#e6edf3' },
    { icon: '🏷️',  label: 'Identifiers',      value: c.identifiers,            color: '#79c0ff' },
    { icon: '📌',  label: 'Keywords',          value: c.keywords,               color: '#ff7b72' },
    { icon: '➕',  label: 'Operators',         value: c.operators,              color: '#ff9a6c' },
    { icon: '🔧',  label: 'Functions',         value: c.functions,              color: '#3B82F6' },
    { icon: '📦',  label: 'Variables',         value: c.variables,              color: '#10B981' },
    { icon: '⚠️',  label: 'Warnings',          value: c.warnings,               color: '#F59E0B' },
    { icon: '❌',  label: 'Errors',            value: c.errors,                 color: '#EF4444' },
    { icon: '⚡',  label: 'Optimizations',     value: c.optimizations_applied,  color: '#A78BFA' },
    { icon: '⏱️',  label: 'Execution Time',    value: `${data.execution_time_ms}ms`, color: '#06B6D4' },
    { icon: '💾',  label: 'Est. Memory',       value: data.memory_human,        color: '#F97316' },
    { icon: data.status === 'Success' ? '✅' : '❌',
                   label: 'Compilation',       value: data.status,
                   color: data.status === 'Success' ? '#10B981' : '#EF4444' },
  ]

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Status banner */}
      <div className={`flex items-center gap-3 px-5 py-4 rounded-xl border
        ${data.status === 'Success'
          ? 'bg-success/10 border-success/30'
          : 'bg-error/10 border-error/30'}`}>
        <span className="text-3xl">{data.status === 'Success' ? '✅' : '❌'}</span>
        <div>
          <div className={`text-lg font-bold ${data.status === 'Success' ? 'text-success' : 'text-error'}`}>
            Compilation {data.status}
          </div>
          <div className="text-sm text-text-muted">
            {data.status === 'Success'
              ? `Analysis completed in ${data.execution_time_ms}ms with ${c.warnings} warning${c.warnings !== 1 ? 's' : ''}`
              : `${c.errors} error${c.errors !== 1 ? 's' : ''} found during compilation`}
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <motion.div
        variants={staggerContainer} initial="hidden" animate="visible"
        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {cards.map(card => (
          <StatCard key={card.label} {...card} />
        ))}
      </motion.div>

      {/* Errors & Warnings */}
      {(data.errors.length > 0 || data.warnings.length > 0) && (
        <div className="flex flex-col gap-2">
          <div className="text-sm font-semibold text-text-primary">Diagnostics</div>
          <div className="flex flex-col gap-1.5 max-h-40 overflow-auto pr-1">
            {[...data.errors, ...data.warnings].map((d, i) => (
              <div key={i} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border
                ${d.severity === 'error' ? 'bg-error/8 border-error/20 text-error' : 'bg-warning/8 border-warning/20 text-warning'}`}>
                <span>{d.severity === 'error' ? '✗' : '⚠'}</span>
                <span>{d.message}</span>
                {d.line && <span className="ml-auto text-text-muted">L{d.line}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Downloads */}
      <div>
        <div className="text-sm font-semibold text-text-primary mb-3">Export Options</div>
        <div className="flex flex-wrap gap-2">
          <DownloadBtn icon="📄" label="PDF Report"         color="primary"  onClick={() => exportPdfReport(data)} />
          <DownloadBtn icon="📊" label="Tokens CSV"         color="success"  onClick={() => exportTokensCsv(tokens)} />
          <DownloadBtn icon="📋" label="Symbol Table CSV"   color="warning"  onClick={() => exportSymbolTableCsv(symbolEntries)} />
          <DownloadBtn icon="⚙️" label="TAC .txt"           color="purple"   onClick={() => exportTacTxt(tacInstructions)} />
          <DownloadBtn icon="📑" label="Report .txt"        color="cyan"     onClick={() => exportReport(data)} />
        </div>
      </div>
    </div>
  )
}
