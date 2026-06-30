import { useState, useCallback, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import MainLayout from '../layouts/MainLayout'
import CodeEditor, { type DiagnosticMarker } from '../components/Editor/CodeEditor'
import DiagnosticsPanel from '../components/Editor/DiagnosticsPanel'
import LexicalStage from '../components/stages/LexicalStage'
import SyntaxStage from '../components/stages/SyntaxStage'
import SemanticStage from '../components/stages/SemanticStage'
import SymbolTableStage from '../components/stages/SymbolTableStage'
import ASTStage from '../components/stages/ASTStage'
import IntermediateCodeStage from '../components/stages/IntermediateCodeStage'
import OptimizationStage from '../components/stages/OptimizationStage'
import ReportStage from '../components/stages/ReportStage'
import { useAnalysis } from '../hooks/useAnalysis'
import { useEditorDecorations } from '../hooks/useEditorDecorations'
import { exportPdfReport } from '../utils/exportUtils'
import { type Token, type SymbolEntry } from '../services/api'
import { type editor } from 'monaco-editor'
import { fadeIn, slideUp } from '../animations/variants'

const PIPELINE_STAGES = [
  { id: 'lexical',      label: 'Lexer' },
  { id: 'syntax',       label: 'Parser' },
  { id: 'semantic',     label: 'Semantic' },
  { id: 'symbol_table', label: 'Symbols' },
  { id: 'ast',          label: 'AST' },
  { id: 'tac',          label: 'TAC' },
  { id: 'optimization', label: 'Optimizer' },
  { id: 'report',       label: 'Report' },
]

export default function Home() {
  const [code, setCode] = useState('')
  const [activeTab, setActiveTab] = useState('lexical')
  const [isExpanded, setIsExpanded] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { stages, result, isAnalyzing, error, activeStage, analyze, reset } = useAnalysis()
  const { setEditor, highlightLine, highlightToken, highlightIdentifier, clearDecorations } = useEditorDecorations()

  const handleEditorMount = useCallback((editor: editor.IStandaloneCodeEditor) => {
    setEditor(editor)
  }, [setEditor])

  const handleClear = () => {
    setCode('')
    reset()
    clearDecorations()
  }

  const handleUpload = (content: string) => {
    setCode(content)
    reset()
  }

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.name.endsWith('.c') && !file.name.endsWith('.h')) {
      alert('Please upload a .c or .h file.')
      return
    }
    const reader = new FileReader()
    reader.onload = ev => handleUpload(ev.target?.result as string)
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleDownload = () => {
    if (result?.report) exportPdfReport(result.report)
  }

  // ── Cross-highlighting callbacks ──────────────────────────────────────────

  const handleTokenClick = useCallback((token: Token) => {
    highlightToken(token.line, token.col, token.lexeme.length)
  }, [highlightToken])

  const handleLineClick = useCallback((line: number | null) => {
    if (line) highlightLine(line)
  }, [highlightLine])

  const handleSymbolClick = useCallback((entry: SymbolEntry) => {
    if (!result) return
    const lines = result.tokens.tokens
      .filter(t => t.lexeme === entry.identifier && t.type === 'Identifier')
      .map(t => t.line)
    highlightIdentifier(entry.identifier, lines)
  }, [result, highlightIdentifier])

  // Auto-switch to active stage tab during analysis
  const prevActiveStage = useRef<string | null>(null)
  if (activeStage && activeStage !== 'source' && activeStage !== prevActiveStage.current) {
    prevActiveStage.current = activeStage
    if (PIPELINE_STAGES.find(t => t.id === activeStage)) {
      setActiveTab(activeStage)
    }
  }

  const analysisComplete = result !== null

  // ── Parse compiler results to Monaco Markers ──────────────────────────────
  const markers = useMemo<DiagnosticMarker[]>(() => {
    const list: DiagnosticMarker[] = []
    if (!result) return list

    // 1. Lexical errors
    if (result.tokens?.errors) {
      result.tokens.errors.forEach((err: string) => {
        list.push({
          line: 1,
          column: 1,
          message: err,
          severity: 'error'
        })
      })
    }

    // 2. Syntax errors
    if (result.syntax?.errors) {
      result.syntax.errors.forEach((err: any) => {
        const tok = err.token || ''
        let col = 1
        if (err.line && code) {
          const lines = code.split('\n')
          const lineStr = lines[err.line - 1] || ''
          if (tok) {
            const idx = lineStr.indexOf(tok)
            if (idx !== -1) col = idx + 1
          }
        }
        list.push({
          line: err.line,
          column: col,
          token: tok,
          message: err.message,
          severity: 'error'
        })
      })
    }

    // 3. Semantic errors & warnings
    if (result.semantic?.checks) {
      result.semantic.checks.forEach((chk: any) => {
        if (chk.status === 'error' || chk.status === 'warning') {
          let col = 1
          const match = chk.message.match(/'([^']+)'/)
          const tok = match ? match[1] : ''
          if (chk.line && code) {
            const lines = code.split('\n')
            const lineStr = lines[chk.line - 1] || ''
            if (tok) {
              const idx = lineStr.indexOf(tok)
              if (idx !== -1) col = idx + 1
            }
          }
          list.push({
            line: chk.line,
            column: col,
            token: tok,
            message: chk.message,
            severity: chk.status === 'error' ? 'error' : 'warning'
          })
        }
      })
    }

    return list
  }, [result, code])

  return (
    <MainLayout>
      <div className="max-w-[1400px] w-full mx-auto px-6 py-6 flex flex-col gap-6 h-full min-h-0">
        
        {/* Horizontal Pipeline Navigation */}
        <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl p-3 flex items-center justify-between overflow-x-auto whitespace-nowrap gap-4 select-none flex-shrink-0">
          {PIPELINE_STAGES.map((stage, idx) => {
            const status = (stages as Record<string, any>)[stage.id]?.status || 'pending'
            const isActive = activeTab === stage.id
            const isDone = status === 'done'
            const isRunning = status === 'running'
            const isError = status === 'error'

            return (
              <div key={stage.id} className="flex items-center gap-4">
                <button
                  onClick={() => {
                    if (analysisComplete) setActiveTab(stage.id)
                  }}
                  disabled={!analysisComplete}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-150
                    ${isActive 
                      ? 'bg-[#111111] text-[#ffffff]' 
                      : 'text-[#555555] hover:text-[#111111] disabled:opacity-60 disabled:cursor-not-allowed'
                    }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full
                    ${isDone ? 'bg-[#16A34A]' : isRunning ? 'bg-[#2563EB] animate-pulse' : isError ? 'bg-[#DC2626]' : 'bg-[#E5E5E5]'}`}
                  />
                  {idx + 1}. {stage.label}
                </button>
                {idx < PIPELINE_STAGES.length - 1 && (
                  <span className="text-[#E5E5E5] font-light">→</span>
                )}
              </div>
            )
          })}
        </div>

        {/* Workspace Panels */}
        <div className="flex flex-1 min-h-0 gap-6">
          
          {/* Left Panel: Monaco Editor & Action Buttons */}
          {!isExpanded && (
            <div className="flex flex-col w-[65%] min-w-0 bg-[#ffffff] border border-[#E5E5E5] rounded-xl overflow-hidden p-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5] mb-4 flex-shrink-0">
                <span className="text-xs font-semibold text-[#111111] uppercase tracking-wider">C Source Code</span>
                <span className="text-xs text-[#555555]">monaco-editor</span>
              </div>
              
              {/* Editor wrapper */}
              <div className="flex-1 min-h-0 relative rounded-lg border border-[#E5E5E5] overflow-hidden">
                <CodeEditor
                  value={code}
                  onChange={setCode}
                  onEditorMount={handleEditorMount}
                  markers={markers}
                />
              </div>

              {/* Action Buttons (macOS Style) */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-[#E5E5E5] flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => analyze(code)}
                    disabled={isAnalyzing || !code.trim()}
                    className="px-5 py-2 text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer flex items-center justify-center gap-1.5 bg-[#111111] text-[#ffffff] hover:bg-[#222222] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {isAnalyzing ? 'Analyzing…' : 'Analyze'}
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isAnalyzing}
                    className="px-4 py-2 text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer flex items-center justify-center gap-1.5 bg-[#ffffff] border border-[#e5e5e5] text-[#555555] hover:text-[#111111] hover:bg-[#fafafa] active:scale-[0.98] disabled:opacity-40"
                  >
                    Upload .c File
                  </button>
                  <input ref={fileInputRef} type="file" accept=".c,.h" className="hidden" onChange={handleFile} />
                  <button
                    onClick={handleClear}
                    disabled={isAnalyzing}
                    className="px-4 py-2 text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer flex items-center justify-center gap-1.5 bg-[#ffffff] border border-[#e5e5e5] text-[#555555] hover:text-[#111111] hover:bg-[#fafafa] active:scale-[0.98] disabled:opacity-40"
                  >
                    Clear
                  </button>
                </div>

                <button
                  onClick={handleDownload}
                  disabled={!analysisComplete}
                  className="px-4 py-2 text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer flex items-center justify-center gap-1.5 bg-[#ffffff] border border-[#e5e5e5] text-[#555555] hover:text-[#111111] hover:bg-[#fafafa] active:scale-[0.98] disabled:opacity-40"
                >
                  Download Report
                </button>
              </div>

              {/* Error and suggestion panel */}
              <DiagnosticsPanel markers={markers} sourceCode={code} />
            </div>
          )}

          {/* Right Panel: Active Stage Visualizer */}
          <div className={`flex flex-col bg-[#ffffff] border border-[#E5E5E5] rounded-xl overflow-hidden p-4 min-w-0
            ${isExpanded ? 'w-full' : 'w-[35%]'}`}
          >
            {/* Stage Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5] mb-4 flex-shrink-0">
              <span className="text-xs font-semibold text-[#111111] uppercase tracking-wider">
                {activeTab === 'lexical' && '1. Lexical Analysis'}
                {activeTab === 'syntax' && '2. Syntax Analysis'}
                {activeTab === 'semantic' && '3. Semantic Analysis'}
                {activeTab === 'symbol_table' && '4. Symbol Table'}
                {activeTab === 'ast' && '5. Abstract Syntax Tree'}
                {activeTab === 'tac' && '6. Intermediate Code (TAC)'}
                {activeTab === 'optimization' && '7. Optimization'}
                {activeTab === 'report' && '8. Final Report'}
              </span>
              {analysisComplete && (
                <button
                  onClick={() => setIsExpanded(prev => !prev)}
                  className="p-1 rounded hover:bg-[#FAFAFA] border border-transparent hover:border-[#E5E5E5] text-[#555555] transition-all"
                  title={isExpanded ? 'Split View' : 'Full Screen'}
                >
                  {isExpanded ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7"/>
                    </svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/>
                    </svg>
                  )}
                </button>
              )}
            </div>

            {/* Stage content container */}
            <div className="flex-1 min-h-0 overflow-auto">
              {!analysisComplete && !isAnalyzing && (
                <motion.div variants={fadeIn} initial="hidden" animate="visible"
                  className="h-full flex flex-col items-center justify-center text-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-[#FAFAFA] border border-[#E5E5E5]
                                  flex items-center justify-center text-2xl">
                    🔬
                  </div>
                  <div>
                    <div className="text-md font-semibold text-[#111111] mb-1">
                      Ready to Analyze
                    </div>
                    <div className="text-xs text-[#555555] max-w-xs leading-relaxed">
                      Write or upload a C program, then click{' '}
                      <span className="text-[#2563EB] font-medium">Analyze</span> to
                      visualize each compiler phase.
                    </div>
                  </div>
                </motion.div>
              )}

              {isAnalyzing && !result && (
                <motion.div variants={slideUp} initial="hidden" animate="visible"
                  className="h-full flex flex-col items-center justify-center gap-4">
                  <div className="w-6 h-6 rounded-full border-2 border-[#E5E5E5] border-t-[#2563EB] animate-spin"/>
                  <div className="text-center">
                    <div className="text-[#111111] text-sm font-medium">Compiling…</div>
                    <div className="text-[#555555] text-xs mt-1">Running compiler pipeline</div>
                  </div>
                </motion.div>
              )}

              {analysisComplete && result && (
                <AnimatePresence mode="wait">
                  <motion.div key={activeTab}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="h-full"
                  >
                    {activeTab === 'lexical' && (
                      <LexicalStage data={result.tokens} onTokenClick={handleTokenClick} />
                    )}
                    {activeTab === 'syntax' && (
                      <SyntaxStage data={result.syntax} onNodeClick={handleLineClick} />
                    )}
                    {activeTab === 'semantic' && (
                      <SemanticStage data={result.semantic} onLineClick={handleLineClick} />
                    )}
                    {activeTab === 'symbol_table' && (
                      <SymbolTableStage data={result.symbol_table} onSymbolClick={handleSymbolClick} />
                    )}
                    {activeTab === 'ast' && (
                      <ASTStage data={result.ast} onNodeClick={handleLineClick} />
                    )}
                    {activeTab === 'tac' && (
                      <IntermediateCodeStage data={result.tac} onInstructionClick={handleLineClick} />
                    )}
                    {activeTab === 'optimization' && (
                      <OptimizationStage data={result.optimization} />
                    )}
                    {activeTab === 'report' && (
                      <ReportStage
                        data={result.report}
                        tokens={result.tokens.tokens}
                        symbolEntries={result.symbol_table.entries}
                        tacInstructions={result.tac.instructions}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>

          </div>

        </div>

      </div>
    </MainLayout>
  )
}

