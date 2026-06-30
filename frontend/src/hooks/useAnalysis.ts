import { useState, useCallback } from 'react'
import { analyzeCode } from '../services/api'
import { type AnalyzeResponse } from '../services/api'

export type StageStatus = 'pending' | 'running' | 'done' | 'error'

export interface StageState {
  id: string
  label: string
  status: StageStatus
}

const INITIAL_STAGES: StageState[] = [
  { id: 'source',        label: 'Source Code',          status: 'pending' },
  { id: 'lexical',       label: 'Lexical Analysis',      status: 'pending' },
  { id: 'syntax',        label: 'Syntax Analysis',       status: 'pending' },
  { id: 'semantic',      label: 'Semantic Analysis',     status: 'pending' },
  { id: 'symbol_table',  label: 'Symbol Table',          status: 'pending' },
  { id: 'ast',           label: 'Abstract Syntax Tree',  status: 'pending' },
  { id: 'tac',           label: 'Intermediate Code',     status: 'pending' },
  { id: 'optimization',  label: 'Code Optimization',     status: 'pending' },
  { id: 'report',        label: 'Final Report',          status: 'pending' },
]

const STAGE_DELAY = 400 // ms between stages for visual effect

export function useAnalysis() {
  const [stages, setStages] = useState<StageState[]>(INITIAL_STAGES)
  const [result, setResult] = useState<AnalyzeResponse | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeStage, setActiveStage] = useState<string | null>(null)

  const setStageStatus = useCallback((id: string, status: StageStatus) => {
    setStages(prev => prev.map(s => s.id === id ? { ...s, status } : s))
  }, [])

  const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

  const analyze = useCallback(async (source: string) => {
    if (!source.trim()) {
      setError('Please enter a valid C program before analysis.')
      return
    }

    setIsAnalyzing(true)
    setError(null)
    setResult(null)
    setStages(INITIAL_STAGES)
    setActiveStage(null)

    // Stage: Source Code
    setActiveStage('source')
    setStageStatus('source', 'running')
    await sleep(STAGE_DELAY)
    setStageStatus('source', 'done')

    // Stage: Lexical
    setActiveStage('lexical')
    setStageStatus('lexical', 'running')
    await sleep(STAGE_DELAY)

    let data: AnalyzeResponse
    try {
      data = await analyzeCode(source)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Backend unreachable. Please start the Flask server.'
      setError(msg)
      setStageStatus('lexical', 'error')
      setIsAnalyzing(false)
      setActiveStage(null)
      return
    }

    setStageStatus('lexical', data.tokens.errors.length > 0 ? 'error' : 'done')
    await sleep(STAGE_DELAY)

    // Stage: Syntax
    setActiveStage('syntax')
    setStageStatus('syntax', 'running')
    await sleep(STAGE_DELAY)
    setStageStatus('syntax', data.syntax.success ? 'done' : 'error')
    await sleep(STAGE_DELAY)

    // Stage: Semantic
    setActiveStage('semantic')
    setStageStatus('semantic', 'running')
    await sleep(STAGE_DELAY)
    setStageStatus('semantic', data.semantic.has_errors ? 'error' : 'done')
    await sleep(STAGE_DELAY)

    // Stage: Symbol Table
    setActiveStage('symbol_table')
    setStageStatus('symbol_table', 'running')
    await sleep(STAGE_DELAY)
    setStageStatus('symbol_table', 'done')
    await sleep(STAGE_DELAY)

    // Stage: AST
    setActiveStage('ast')
    setStageStatus('ast', 'running')
    await sleep(STAGE_DELAY)
    setStageStatus('ast', data.ast.ast_root ? 'done' : 'error')
    await sleep(STAGE_DELAY)

    // Stage: TAC
    setActiveStage('tac')
    setStageStatus('tac', 'running')
    await sleep(STAGE_DELAY)
    setStageStatus('tac', 'done')
    await sleep(STAGE_DELAY)

    // Stage: Optimization
    setActiveStage('optimization')
    setStageStatus('optimization', 'running')
    await sleep(STAGE_DELAY)
    setStageStatus('optimization', 'done')
    await sleep(STAGE_DELAY)

    // Stage: Report
    setActiveStage('report')
    setStageStatus('report', 'running')
    await sleep(STAGE_DELAY)
    setStageStatus('report', 'done')

    setResult(data)
    setIsAnalyzing(false)
    setActiveStage(null)
  }, [setStageStatus])

  const reset = useCallback(() => {
    setStages(INITIAL_STAGES)
    setResult(null)
    setError(null)
    setActiveStage(null)
    setIsAnalyzing(false)
  }, [])

  return { stages, result, isAnalyzing, error, activeStage, analyze, reset }
}
