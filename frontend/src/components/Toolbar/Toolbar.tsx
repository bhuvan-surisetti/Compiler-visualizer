import { useRef } from 'react'
import { motion } from 'framer-motion'

interface ToolbarProps {
  onAnalyze: () => void
  onClear: () => void
  onUpload: (code: string) => void
  onDownload: () => void
  isAnalyzing: boolean
  canDownload: boolean
  hasCode: boolean
}

export default function Toolbar({
  onAnalyze, onClear, onUpload, onDownload,
  isAnalyzing, canDownload, hasCode
}: ToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.name.endsWith('.c') && !file.name.endsWith('.h')) {
      alert('Please upload a .c or .h file.')
      return
    }
    const reader = new FileReader()
    reader.onload = ev => onUpload(ev.target?.result as string)
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {/* Analyze */}
      <motion.button
        id="btn-analyze"
        onClick={onAnalyze}
        disabled={isAnalyzing || !hasCode}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm
                   bg-primary hover:bg-primary-dark text-white
                   disabled:opacity-50 disabled:cursor-not-allowed
                   transition-colors duration-200 shadow-glow">
        {isAnalyzing ? (
          <>
            <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="60" strokeDashoffset="20" strokeLinecap="round"/>
            </svg>
            Analyzing…
          </>
        ) : (
          <>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            Analyze
          </>
        )}
      </motion.button>

      {/* Clear */}
      <motion.button
        id="btn-clear"
        onClick={onClear}
        disabled={isAnalyzing}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm
                   bg-bg-card border border-bg-border text-text-secondary
                   hover:text-text-primary hover:border-primary/40
                   disabled:opacity-50 disabled:cursor-not-allowed
                   transition-all duration-200">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
        </svg>
        Clear Editor
      </motion.button>

      {/* Upload */}
      <motion.button
        id="btn-upload"
        onClick={() => fileInputRef.current?.click()}
        disabled={isAnalyzing}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm
                   bg-bg-card border border-bg-border text-text-secondary
                   hover:text-text-primary hover:border-primary/40
                   disabled:opacity-50 disabled:cursor-not-allowed
                   transition-all duration-200">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
          <polyline points="17 8 12 3 7 8"/>
          <line x1="12" y1="3" x2="12" y2="15"/>
        </svg>
        Upload .c File
      </motion.button>
      <input ref={fileInputRef} type="file" accept=".c,.h" className="hidden" onChange={handleFile} />

      {/* Download Report */}
      <motion.button
        id="btn-download"
        onClick={onDownload}
        disabled={!canDownload}
        whileHover={canDownload ? { scale: 1.02 } : {}}
        whileTap={canDownload ? { scale: 0.97 } : {}}
        className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm
                   border transition-all duration-200
                   disabled:opacity-40 disabled:cursor-not-allowed
                   enabled:bg-success/10 enabled:border-success/40 enabled:text-success
                   enabled:hover:bg-success/20
                   disabled:bg-bg-card disabled:border-bg-border disabled:text-text-muted">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        Download Report
      </motion.button>
    </div>
  )
}
