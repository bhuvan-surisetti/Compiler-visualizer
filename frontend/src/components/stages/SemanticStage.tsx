import { motion } from 'framer-motion'
import { type SemanticResult, type SemanticCheck } from '../../services/api'
import { staggerContainer, staggerItem } from '../../animations/variants'

interface SemanticStageProps {
  data: SemanticResult
  onLineClick?: (line: number) => void
}

function CheckRow({ check, index, onLineClick }: { check: SemanticCheck; index: number; onLineClick?: (l: number) => void }) {
  const icon = check.status === 'ok'
    ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
    : check.status === 'warning'
    ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
    : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>

  const textColor = check.status === 'ok' ? 'text-text-primary' :
    check.status === 'warning' ? 'text-warning' : 'text-error'
  const bgColor = check.status === 'ok' ? 'hover:bg-bg-hover' :
    check.status === 'warning' ? 'bg-warning/5 hover:bg-warning/10' : 'bg-error/5 hover:bg-error/10'

  return (
    <motion.div custom={index} variants={staggerItem} initial="hidden" animate="visible"
      onClick={() => check.line && onLineClick?.(check.line)}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-150
                  cursor-pointer border border-transparent
                  ${bgColor}
                  ${check.status !== 'ok' ? 'border-opacity-30' : ''}`}>
      <div className="flex-shrink-0">{icon}</div>
      <div className="flex-1 text-sm">
        <span className={`${textColor}`}>{check.message}</span>
      </div>
      {check.line && (
        <div className="flex-shrink-0">
          <span className="px-2 py-0.5 text-xs rounded bg-bg-card border border-bg-border text-text-muted mono">
            L{check.line}
          </span>
        </div>
      )}
    </motion.div>
  )
}

export default function SemanticStage({ data, onLineClick }: SemanticStageProps) {
  const summary = {
    passed:   data.checks.filter(c => c.status === 'ok').length,
    warnings: data.warnings.length,
    errors:   data.errors.length,
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Summary bar */}
      <div className="flex gap-3 flex-wrap">
        {[
          { label: 'Passed',   value: summary.passed,   color: '#10B981', icon: '✓' },
          { label: 'Warnings', value: summary.warnings, color: '#F59E0B', icon: '⚠' },
          { label: 'Errors',   value: summary.errors,   color: '#EF4444', icon: '✗' },
        ].map(s => (
          <div key={s.label}
            className="glass flex items-center gap-2.5 px-4 py-2.5 rounded-xl flex-1 min-w-[100px]">
            <span style={{ color: s.color, fontSize: 18, fontWeight: 700 }}>{s.icon}</span>
            <div>
              <div className="font-bold text-xl mono" style={{ color: s.color }}>{s.value}</div>
              <div className="text-xs text-text-muted">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Overall status */}
      <div className={`px-4 py-2.5 rounded-lg border text-sm font-medium flex items-center gap-2
        ${data.has_errors
          ? 'bg-error/8 border-error/30 text-error'
          : 'bg-success/8 border-success/30 text-success'}`}>
        {data.has_errors
          ? '✗ Semantic analysis found errors'
          : '✓ All semantic checks passed'}
      </div>

      {/* Checks list */}
      <div className="flex-1 overflow-auto flex flex-col gap-1 pr-1">
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="flex flex-col gap-1">
          {data.checks.map((check, i) => (
            <CheckRow key={i} check={check} index={i} onLineClick={onLineClick} />
          ))}
        </motion.div>
        {data.checks.length === 0 && (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">
            No semantic checks performed.
          </div>
        )}
      </div>
    </div>
  )
}
