import { motion } from 'framer-motion'
import { type DiagnosticMarker } from './CodeEditor'

interface DiagnosticsPanelProps {
  markers: DiagnosticMarker[]
  sourceCode: string
}

function getSuggestedFix(m: DiagnosticMarker, snippet: string): string {
  const msg = m.message.toLowerCase()
  if (msg.includes('semicolon') || msg.includes("expected ';'") || msg.includes("missing ';'")) {
    return `Insert ';' at the end of the line: "${snippet.trim()};"`
  }
  if (msg.includes('duplicate declaration') || msg.includes('redeclared')) {
    const varName = m.token || 'variable'
    return `Rename '${varName}' or remove the duplicate declaration.`
  }
  if (msg.includes('undeclared') || msg.includes('not declared')) {
    const varName = m.token || 'variable'
    return `Declare '${varName}' before usage (e.g., "int ${varName};").`
  }
  if (msg.includes('type mismatch')) {
    return `Ensure the variable and value types match, or cast them explicitly.`
  }
  if (msg.includes('return type mismatch') || msg.includes('expects')) {
    return `Match the returned expression type to the function return type.`
  }
  if (msg.includes('division by zero')) {
    return `Modify the divisor expression to be non-zero at compile-time.`
  }
  if (msg.includes('unreachable code')) {
    return `Remove this statement or restructure the block so it can execute.`
  }
  if (msg.includes('never used') || msg.includes('unused')) {
    const varName = m.token || 'variable'
    return `Remove the unused declaration, or use '${varName}' in your code.`
  }
  if (msg.includes('missing return statement') || msg.includes('without return')) {
    return `Add a return statement at the end of the function.`
  }
  return `Verify statement syntax, brackets, and identifier declarations.`
}

export default function DiagnosticsPanel({ markers, sourceCode }: DiagnosticsPanelProps) {
  if (markers.length === 0) return null

  const lines = sourceCode.split('\n')

  return (
    <div className="flex flex-col gap-3 mt-4">
      <div className="text-xs font-semibold uppercase tracking-widest text-[#555555]">
        Diagnostics ({markers.length})
      </div>
      <div className="flex flex-col gap-2.5 max-h-[300px] overflow-y-auto pr-1">
        {markers.map((m, idx) => {
          const lineNum = m.line || 1
          const colNum = m.column || 1
          const snippet = lines[lineNum - 1] || ''
          const fix = getSuggestedFix(m, snippet)
          const isError = m.severity === 'error'

          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.05 }}
              className={`p-4 rounded-lg border text-sm flex flex-col gap-2.5 bg-[#ffffff]
                ${isError ? 'border-[#DC2626]/20' : 'border-[#F59E0B]/20'}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isError ? 'bg-[#DC2626]' : 'bg-[#F59E0B]'}`}
                  />
                  <span className="font-semibold text-[#111111]">
                    {isError ? 'Error' : 'Warning'}
                  </span>
                  <span className="text-xs text-[#555555]">
                    Line {lineNum}, Column {colNum}
                  </span>
                </div>
              </div>

              {/* Message */}
              <div className="text-[#111111] leading-relaxed">
                {m.message}
              </div>

              {/* Code Snippet */}
              {snippet.trim() && (
                <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded p-2.5 font-mono text-xs text-[#111111] overflow-x-auto relative">
                  <div className="text-[#86868b] absolute top-1.5 right-2 select-none text-[10px]">
                    L{lineNum}
                  </div>
                  <pre className="margin-0">{snippet}</pre>
                </div>
              )}

              {/* Suggested Fix */}
              <div className="flex flex-col gap-1 text-xs bg-[#FAFAFA] border border-[#E5E5E5]/60 rounded-md p-3">
                <span className="font-medium text-[#555555] uppercase tracking-wider text-[9px]">
                  Suggested Fix
                </span>
                <span className="text-[#111111]">{fix}</span>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
