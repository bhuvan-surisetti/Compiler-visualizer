import { useState, type ReactElement } from 'react'
import { motion } from 'framer-motion'
import { type TACResult, type TACInstruction } from '../../services/api'
import { staggerContainer, staggerItem } from '../../animations/variants'

interface IntermediateCodeStageProps {
  data: TACResult
  onInstructionClick?: (line: number | null) => void
}

function highlightTAC(instruction: string, kind: string) {
  if (kind === 'comment') {
    return <span className="tac-comment">{instruction}</span>
  }
  if (kind === 'label') {
    return <span className="tac-label">{instruction}</span>
  }

  // Tokenize the instruction for syntax highlighting
  const parts: ReactElement[] = []
  let i = 0
  const tokens = instruction.split(/\s+/)

  tokens.forEach((tok, idx) => {
    const space = idx > 0 ? ' ' : ''
    if (/^t\d+$/.test(tok)) {
      parts.push(<span key={idx}>{space}<span className="tac-temp">{tok}</span></span>)
    } else if (/^-?\d+(\.\d+)?$/.test(tok)) {
      parts.push(<span key={idx}>{space}<span className="tac-num">{tok}</span></span>)
    } else if (['=', '+', '-', '*', '/', '%', '==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(tok)) {
      parts.push(<span key={idx}>{space}<span className="tac-op">{tok}</span></span>)
    } else if (['goto', 'if', 'IfFalse', 'If', 'Return', 'Call', 'PushParam', 'PopParams',
                'BeginFunc', 'EndFunc', 'Switch', 'Case', 'Default'].includes(tok)) {
      parts.push(<span key={idx}>{space}<span className="tac-keyword">{tok}</span></span>)
    } else if (/^L\d+$/.test(tok)) {
      parts.push(<span key={idx}>{space}<span className="tac-label">{tok}</span></span>)
    } else {
      parts.push(<span key={idx}>{space}<span className="tac-ident">{tok}</span></span>)
    }
  })

  return <>{parts}</>
}

export default function IntermediateCodeStage({ data, onInstructionClick }: IntermediateCodeStageProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    const text = data.instructions
      .map(i => i.kind === 'label' ? `\n${i.instruction}` : `    ${i.instruction}`)
      .join('\n')
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const realInstructions = data.instructions.filter(i => i.kind !== 'comment')

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex gap-3">
          <div className="glass px-3 py-2 rounded-lg text-center">
            <div className="text-xl font-bold mono text-primary">{data.count}</div>
            <div className="text-xs text-text-muted">Instructions</div>
          </div>
          <div className="glass px-3 py-2 rounded-lg text-center">
            <div className="text-xl font-bold mono text-text-primary">{realInstructions.filter(i => i.kind === 'label').length}</div>
            <div className="text-xs text-text-muted">Labels</div>
          </div>
        </div>
        <button onClick={handleCopy}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm
                     bg-bg-card border border-bg-border text-text-secondary
                     hover:text-text-primary hover:border-primary/40 transition-all">
          {copied ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              Copied!
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              Copy
            </>
          )}
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs">
        {[
          { label: 'Temporaries', color: '#60A5FA', sample: 't1, t2' },
          { label: 'Labels', color: '#F59E0B', sample: 'L1:' },
          { label: 'Keywords', color: '#c084fc', sample: 'goto, Return' },
          { label: 'Identifiers', color: '#34D399', sample: 'x, y' },
          { label: 'Numbers', color: '#a5d6ff', sample: '42' },
        ].map(l => (
          <div key={l.label} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: l.color }}/>
            <span className="text-text-muted">{l.label}</span>
            <span className="mono text-xs" style={{ color: l.color }}>{l.sample}</span>
          </div>
        ))}
      </div>

      {/* Code view */}
      <div className="flex-1 overflow-auto rounded-xl border border-bg-border bg-bg-surface"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}>
        <div className="px-3 py-2 border-b border-bg-border bg-bg-card flex items-center justify-between">
          <span className="text-xs text-text-muted font-medium">Three Address Code</span>
          <span className="text-xs text-text-muted mono">{data.count} instructions</span>
        </div>
        <motion.div
          variants={staggerContainer} initial="hidden" animate="visible"
          className="p-4 flex flex-col gap-0.5">
          {data.instructions.map((instr, i) => (
            <motion.div key={i}
              custom={i} variants={staggerItem}
              onClick={() => onInstructionClick?.(instr.source_line)}
              className={`tac-line flex items-start gap-3 px-3 py-1 rounded transition-colors
                          cursor-pointer hover:bg-bg-hover group
                          ${instr.kind === 'label' ? 'mt-2' : ''}`}>
              <span className="text-text-muted text-xs w-7 text-right flex-shrink-0 mt-0.5 select-none">
                {instr.kind !== 'comment' ? instr.index : ''}
              </span>
              <span className="flex-1">
                {highlightTAC(instr.instruction, instr.kind)}
              </span>
              {instr.source_line && (
                <span className="text-text-muted text-xs opacity-0 group-hover:opacity-100 transition-opacity mono">
                  L{instr.source_line}
                </span>
              )}
            </motion.div>
          ))}
        </motion.div>
        {data.instructions.length === 0 && (
          <div className="flex items-center justify-center h-32 text-text-muted text-sm">
            No instructions generated.
          </div>
        )}
      </div>
    </div>
  )
}
