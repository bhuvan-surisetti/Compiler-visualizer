import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { type OptimizationResult, type Optimization } from '../../services/api'
import { staggerContainer, staggerItem } from '../../animations/variants'

interface OptimizationStageProps {
  data: OptimizationResult
}

function TACLine({ instruction, kind }: { instruction: string; kind: string }) {
  if (kind === 'label')   return <span className="tac-label">{instruction}</span>
  if (kind === 'comment') return <span className="tac-comment">{instruction}</span>
  return (
    <span>
      {instruction.split(/\s+/).map((tok, i) => {
        const space = i > 0 ? ' ' : ''
        if (/^t\d+$/.test(tok))   return <span key={i}>{space}<span className="tac-temp">{tok}</span></span>
        if (/^-?\d/.test(tok))     return <span key={i}>{space}<span className="tac-num">{tok}</span></span>
        if (/^L\d+$/.test(tok))   return <span key={i}>{space}<span className="tac-label">{tok}</span></span>
        if (['goto','if','IfFalse','If','Return','Call','PushParam','PopParams','BeginFunc','EndFunc'].includes(tok))
          return <span key={i}>{space}<span className="tac-keyword">{tok}</span></span>
        return <span key={i}>{space}<span className="tac-ident">{tok}</span></span>
      })}
    </span>
  )
}

const OPT_COLORS: Record<string, string> = {
  'Constant Folding':                 '#3B82F6',
  'Constant Propagation':             '#8B5CF6',
  'Copy Propagation':                 '#06B6D4',
  'Dead Code Elimination':            '#EF4444',
  'Common Subexpression Elimination': '#F59E0B',
  'Algebraic Simplification':         '#10B981',
  'Strength Reduction':               '#F97316',
  'Redundant Assignment Removal':     '#EC4899',
}

function OptCard({ opt, index }: { opt: Optimization; index: number }) {
  const [open, setOpen] = useState(false)
  const color = OPT_COLORS[opt.name] || '#3B82F6'

  return (
    <motion.div custom={index} variants={staggerItem} initial="hidden" animate="visible"
      className="glass rounded-xl border border-bg-border overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-bg-hover transition-colors">
        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }}/>
        <span className="flex-1 text-sm font-medium" style={{ color }}>{opt.name}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          className={`transition-transform duration-200 text-text-muted ${open ? 'rotate-180' : ''}`}>
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="border-t border-bg-border overflow-hidden">
            <div className="p-4 grid grid-cols-2 gap-3">
              <div className="bg-bg-base rounded-lg p-3">
                <div className="text-xs text-error mb-1.5 font-medium">Before</div>
                <div className="tac-line mono text-xs"><TACLine instruction={opt.before} kind="instruction"/></div>
              </div>
              <div className="bg-bg-base rounded-lg p-3">
                <div className="text-xs text-success mb-1.5 font-medium">After</div>
                <div className="tac-line mono text-xs">
                  {opt.after === '(removed)'
                    ? <span className="text-error italic text-xs">(removed)</span>
                    : <TACLine instruction={opt.after} kind="instruction"/>}
                </div>
              </div>
              <div className="col-span-2 bg-primary/8 rounded-lg px-3 py-2 text-xs text-primary">
                <span className="font-medium">Reason:</span> {opt.reason}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function OptimizationStage({ data }: OptimizationStageProps) {
  const [view, setView] = useState<'optimizations' | 'compare'>('optimizations')

  // Count by type
  const countByType = data.optimizations.reduce((acc, o) => {
    acc[o.name] = (acc[o.name] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Stats */}
      <div className="flex gap-3 flex-wrap">
        <div className="glass px-4 py-2.5 rounded-xl">
          <div className="text-2xl font-bold mono text-success">{data.count}</div>
          <div className="text-xs text-text-muted">Optimizations Applied</div>
        </div>
        <div className="glass px-4 py-2.5 rounded-xl">
          <div className="text-2xl font-bold mono text-text-primary">{data.original_count}</div>
          <div className="text-xs text-text-muted">Original Instructions</div>
        </div>
        <div className="glass px-4 py-2.5 rounded-xl">
          <div className="text-2xl font-bold mono text-primary">{data.optimized_count}</div>
          <div className="text-xs text-text-muted">After Optimization</div>
        </div>
        {data.reduction > 0 && (
          <div className="glass px-4 py-2.5 rounded-xl">
            <div className="text-2xl font-bold mono text-warning">-{data.reduction}</div>
            <div className="text-xs text-text-muted">Instructions Removed</div>
          </div>
        )}
      </div>

      {/* Type distribution */}
      {Object.keys(countByType).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(countByType).map(([name, cnt]) => (
            <div key={name} className="flex items-center gap-1.5 px-2 py-1 rounded bg-bg-card border border-bg-border text-xs">
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: OPT_COLORS[name] || '#6B7280' }}/>
              <span className="text-text-secondary">{name}</span>
              <span className="font-bold text-text-primary">{cnt}</span>
            </div>
          ))}
        </div>
      )}

      {/* View toggle */}
      <div className="flex gap-1 p-1 bg-bg-card rounded-lg border border-bg-border w-fit">
        {(['optimizations', 'compare'] as const).map(v => (
          <button key={v} onClick={() => setView(v)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors capitalize
              ${view === v ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'}`}>
            {v === 'optimizations' ? 'Optimization Log' : 'Side-by-Side'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {view === 'optimizations' ? (
          <motion.div variants={staggerContainer} initial="hidden" animate="visible"
            className="flex flex-col gap-2">
            {data.optimizations.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-text-muted text-sm glass rounded-xl">
                No optimizations were applied to this code.
              </div>
            ) : (
              data.optimizations.map((opt, i) => (
                <OptCard key={i} opt={opt} index={i} />
              ))
            )}
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {/* Original */}
            <div className="rounded-xl border border-bg-border overflow-hidden">
              <div className="px-3 py-2 bg-error/10 border-b border-error/20 text-xs text-error font-medium">
                Original TAC ({data.original_count} instructions)
              </div>
              <div className="p-3 overflow-auto" style={{ maxHeight: 500 }}>
                {data.original.map((instr, i) => (
                  <div key={i} className={`tac-line px-2 py-0.5 ${instr.kind === 'label' ? 'mt-2' : ''}`}>
                    <span className="text-text-muted text-xs w-5 inline-block text-right mr-2">{instr.index}</span>
                    <TACLine instruction={instr.instruction} kind={instr.kind} />
                  </div>
                ))}
              </div>
            </div>
            {/* Optimized */}
            <div className="rounded-xl border border-bg-border overflow-hidden">
              <div className="px-3 py-2 bg-success/10 border-b border-success/20 text-xs text-success font-medium">
                Optimized TAC ({data.optimized_count} instructions)
              </div>
              <div className="p-3 overflow-auto" style={{ maxHeight: 500 }}>
                {data.optimized.map((instr, i) => (
                  <div key={i} className={`tac-line px-2 py-0.5 ${instr.kind === 'label' ? 'mt-2' : ''}`}>
                    <span className="text-text-muted text-xs w-5 inline-block text-right mr-2">{instr.index}</span>
                    <TACLine instruction={instr.instruction} kind={instr.kind} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
