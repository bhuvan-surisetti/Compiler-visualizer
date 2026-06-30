import { motion } from 'framer-motion'
import { type StageState, type StageStatus } from '../../hooks/useAnalysis'

const STAGE_ICONS: Record<string, string> = {
  source:       '📄',
  lexical:      '🔤',
  syntax:       '🌳',
  semantic:     '🔍',
  symbol_table: '📊',
  ast:          '🌐',
  tac:          '⚙️',
  optimization: '⚡',
  report:       '📋',
}

function StatusDot({ status }: { status: StageStatus }) {
  if (status === 'running') {
    return (
      <span className="flex h-2.5 w-2.5 relative">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"/>
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"/>
      </span>
    )
  }
  if (status === 'done') {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
    )
  }
  if (status === 'error') {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    )
  }
  return <span className="h-2 w-2 rounded-full bg-bg-border inline-block"/>
}

function getStageClass(status: StageStatus) {
  switch (status) {
    case 'running': return 'stage-active border-primary/60 bg-primary/5'
    case 'done':    return 'stage-done border-success/50 bg-success/5'
    case 'error':   return 'stage-error border-error/50 bg-error/5'
    default:        return 'border-bg-border bg-bg-card opacity-60'
  }
}

interface PipelinePanelProps {
  stages: StageState[]
  activeStage: string | null
  onStageClick?: (stageId: string) => void
}

export default function PipelinePanel({ stages, activeStage, onStageClick }: PipelinePanelProps) {
  return (
    <div className="flex flex-col gap-0 relative">
      {/* Vertical connector line */}
      <div className="absolute left-[19px] top-6 bottom-6 w-px bg-bg-border z-0"/>

      {stages.map((stage, i) => (
        <div key={stage.id} className="relative z-10">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05, duration: 0.35 }}
            onClick={() => onStageClick?.(stage.id)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border mb-1
                        cursor-pointer transition-all duration-300
                        ${getStageClass(stage.status)}
                        ${stage.status !== 'pending' ? 'hover:brightness-110' : ''}`}
          >
            {/* Icon circle */}
            <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm
              ${stage.status === 'running' ? 'bg-primary/20' :
                stage.status === 'done'    ? 'bg-success/15' :
                stage.status === 'error'   ? 'bg-error/15' : 'bg-bg-hover'}`}>
              {STAGE_ICONS[stage.id]}
            </div>

            {/* Label */}
            <span className={`flex-1 text-xs font-medium leading-tight
              ${stage.status === 'running' ? 'text-primary' :
                stage.status === 'done'    ? 'text-success' :
                stage.status === 'error'   ? 'text-error' :
                                             'text-text-muted'}`}>
              {stage.label}
            </span>

            {/* Status indicator */}
            <StatusDot status={stage.status} />
          </motion.div>

          {/* Arrow connector */}
          {i < stages.length - 1 && (
            <div className="flex justify-center py-0.5">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#30363d" strokeWidth="2">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
