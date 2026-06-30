import { useRef, useCallback } from 'react'
import { type editor } from 'monaco-editor'

export interface DecorationRange {
  startLine: number
  startCol?: number
  endLine?: number
  endCol?: number
}

export function useEditorDecorations() {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const decorationIds = useRef<string[]>([])

  const setEditor = useCallback((editor: editor.IStandaloneCodeEditor) => {
    editorRef.current = editor
  }, [])

  const clearDecorations = useCallback(() => {
    const editor = editorRef.current
    if (!editor) return
    decorationIds.current = editor.deltaDecorations(decorationIds.current, [])
  }, [])

  const highlight = useCallback((ranges: DecorationRange[], className = 'editor-token-highlight') => {
    const editor = editorRef.current
    if (!editor || ranges.length === 0) return

    clearDecorations()

    const monacoRanges: editor.IModelDeltaDecoration[] = ranges.map(r => ({
      range: {
        startLineNumber: r.startLine,
        startColumn: r.startCol ?? 1,
        endLineNumber: r.endLine ?? r.startLine,
        endColumn: r.endCol ?? 200,
      },
      options: {
        className,
        isWholeLine: !r.startCol,
        overviewRuler: {
          color: '#3B82F6',
          position: 7, // OverviewRulerLane.Full
        },
      },
    }))

    decorationIds.current = editor.deltaDecorations([], monacoRanges)

    // Scroll to first range
    if (ranges[0]) {
      editor.revealLineInCenter(ranges[0].startLine)
    }
  }, [clearDecorations])

  const highlightLine = useCallback((line: number) => {
    if (!line) return
    highlight([{ startLine: line }])
  }, [highlight])

  const highlightToken = useCallback((line: number, col: number, length: number) => {
    highlight([{
      startLine: line,
      startCol: col + 1,
      endLine: line,
      endCol: col + length + 1,
    }])
  }, [highlight])

  /** Highlight all lines where identifier name appears */
  const highlightIdentifier = useCallback((name: string, lines: number[]) => {
    const uniqueLines = [...new Set(lines)].filter(Boolean)
    highlight(uniqueLines.map(l => ({ startLine: l })))
  }, [highlight])

  return {
    setEditor,
    highlight,
    highlightLine,
    highlightToken,
    highlightIdentifier,
    clearDecorations,
  }
}
