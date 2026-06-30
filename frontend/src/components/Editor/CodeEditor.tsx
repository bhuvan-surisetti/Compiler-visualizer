import { useCallback, useRef, useEffect } from 'react'
import Editor from '@monaco-editor/react'
import { type OnMount } from '@monaco-editor/react'
import { type editor } from 'monaco-editor'

export interface DiagnosticMarker {
  line: number | null
  column?: number
  token?: string
  message: string
  severity: 'error' | 'warning'
}

interface CodeEditorProps {
  value: string
  onChange: (value: string) => void
  onEditorMount?: (editor: editor.IStandaloneCodeEditor) => void
  markers?: DiagnosticMarker[]
  height?: string
}

export default function CodeEditor({ value, onChange, onEditorMount, markers = [], height = '100%' }: CodeEditorProps) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const monacoRef = useRef<any>(null)

  const handleMount: OnMount = useCallback((editor, monaco) => {
    editorRef.current = editor
    monacoRef.current = monaco

    // Set C language configuration
    monaco.languages.setLanguageConfiguration('c', {
      comments: { lineComment: '//', blockComment: ['/*', '*/'] },
      brackets: [['(', ')'], ['{', '}'], ['[', ']']],
      autoClosingPairs: [
        { open: '(', close: ')' },
        { open: '{', close: '}' },
        { open: '[', close: ']' },
        { open: '"', close: '"' },
        { open: "'", close: "'" },
      ],
      surroundingPairs: [
        { open: '(', close: ')' },
        { open: '{', close: '}' },
        { open: '[', close: ']' },
        { open: '"', close: '"' },
        { open: "'", close: "'" },
      ],
      wordPattern: /(-?\d*\.\d\w*)|([^\`\~\!\#\%\^\&\*\(\)\-\=\+\[\{\]\}\\\|\;\:\'\"\,\.\<\>\/\?\s]+)/g,
      indentationRules: {
        increaseIndentPattern: /^.*\{[^}"']*$/,
        decreaseIndentPattern: /^(.*\*\/)?\s*\}/,
      },
    })

    if (onEditorMount) {
      onEditorMount(editor)
    }

    // Focus the editor
    editor.focus()
  }, [onEditorMount])

  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return
    const model = editorRef.current.getModel()
    if (!model) return

    const monacoMarkers = markers.map(m => {
      const lineVal = m.line || 1
      const colVal = m.column || 1
      const len = m.token ? m.token.length : 1
      return {
        startLineNumber: lineVal,
        startColumn: colVal,
        endLineNumber: lineVal,
        endColumn: colVal + len,
        message: m.message,
        severity: m.severity === 'warning'
          ? monacoRef.current.MarkerSeverity.Warning
          : monacoRef.current.MarkerSeverity.Error,
      }
    })

    monacoRef.current.editor.setModelMarkers(model, 'compiler-diagnostics', monacoMarkers)
  }, [markers])

  return (
    <Editor
      height={height}
      defaultLanguage="c"
      language="c"
      value={value}
      onChange={v => onChange(v ?? '')}
      onMount={handleMount}
      theme="vs"
      options={{
        // Font
        fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, monospace",
        fontSize: 14,
        fontLigatures: true,
        lineHeight: 22,
        // Editor features
        lineNumbers: 'on',
        glyphMargin: true,
        folding: true,
        foldingStrategy: 'indentation',
        wordWrap: 'on',
        wordWrapColumn: 120,
        minimap: { enabled: true, scale: 1 },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        cursorBlinking: 'phase',
        cursorSmoothCaretAnimation: 'on',
        cursorStyle: 'line',
        renderLineHighlight: 'gutter',
        // Brackets
        bracketPairColorization: { enabled: true },
        matchBrackets: 'always',
        // Code quality
        formatOnPaste: true,
        formatOnType: true,
        autoIndent: 'full',
        tabSize: 4,
        insertSpaces: true,
        detectIndentation: true,
        // Visuals
        rulers: [],
        renderWhitespace: 'none',
        occurrencesHighlight: 'singleFile',
        selectionHighlight: true,
        // Scrollbar
        scrollbar: {
          verticalScrollbarSize: 8,
          horizontalScrollbarSize: 8,
          useShadows: false,
        },
        // Suggestions
        suggest: { showKeywords: true },
        quickSuggestions: true,
        // Padding
        padding: { top: 16, bottom: 16 },
      }}
    />
  )
}
