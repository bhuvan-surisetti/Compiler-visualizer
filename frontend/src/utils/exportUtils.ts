import { type Token, type SymbolEntry, type TACInstruction, type ReportResult } from '../services/api'

// ── CSV ──────────────────────────────────────────────────────────────────────

function escapeCsv(val: unknown): string {
  const s = String(val ?? '')
  return s.includes(',') || s.includes('"') || s.includes('\n')
    ? `"${s.replace(/"/g, '""')}"`
    : s
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return [
    headers.map(escapeCsv).join(','),
    ...rows.map(row => row.map(escapeCsv).join(',')),
  ].join('\n')
}

function downloadText(content: string, filename: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ── Public exports ────────────────────────────────────────────────────────────

export function exportTokensCsv(tokens: Token[]) {
  const csv = toCsv(
    ['#', 'Lexeme', 'Type', 'Line', 'Column'],
    tokens.map(t => [t.num, t.lexeme, t.type, t.line, t.col])
  )
  downloadText(csv, 'tokens.csv', 'text/csv')
}

export function exportSymbolTableCsv(entries: SymbolEntry[]) {
  const csv = toCsv(
    ['Identifier', 'Type', 'Scope', 'Line', 'Address', 'Value', 'Size (bytes)', 'Kind'],
    entries.map(e => [
      e.identifier, e.type, e.scope, e.line ?? '—',
      e.address, e.value, e.size, e.kind,
    ])
  )
  downloadText(csv, 'symbol_table.csv', 'text/csv')
}

export function exportTacTxt(instructions: TACInstruction[]) {
  const lines = instructions.map(i => {
    if (i.kind === 'label') return `\n${i.instruction}`
    if (i.kind === 'comment') return `    ${i.instruction}`
    return `    ${i.instruction}`
  })
  downloadText(lines.join('\n'), 'three_address_code.txt')
}

export function exportReport(report: ReportResult) {
  const c = report.counts
  const lines = [
    '===== COMPILER VISUALIZER REPORT =====',
    '',
    `Status:           ${report.status}`,
    `Execution Time:   ${report.execution_time_ms} ms`,
    `Memory (Est.):    ${report.memory_human}`,
    '',
    '--- TOKEN STATISTICS ---',
    `Total Tokens:     ${c.total_tokens}`,
    `Keywords:         ${c.keywords}`,
    `Identifiers:      ${c.identifiers}`,
    `Constants:        ${c.constants}`,
    `Operators:        ${c.operators}`,
    `Separators:       ${c.separators}`,
    `Comments:         ${c.comments}`,
    '',
    '--- SYMBOL TABLE ---',
    `Functions:        ${c.functions}`,
    `Variables:        ${c.variables}`,
    `Parameters:       ${c.parameters}`,
    `Total Entries:    ${c.symbol_table_entries}`,
    '',
    '--- CODE GENERATION ---',
    `TAC Instructions: ${c.tac_instructions}`,
    `After Optim.:     ${c.optimized_instructions}`,
    `Optimizations:    ${c.optimizations_applied}`,
    '',
    '--- DIAGNOSTICS ---',
    `Errors:           ${c.errors}`,
    `Warnings:         ${c.warnings}`,
    '',
    '===== END OF REPORT =====',
  ]
  downloadText(lines.join('\n'), 'compiler_report.txt')
}

export async function exportElementAsPng(elementId: string, filename: string) {
  const { default: html2canvas } = await import('html2canvas')
  const el = document.getElementById(elementId)
  if (!el) return
  const canvas = await html2canvas(el, {
    backgroundColor: '#0d1117',
    scale: 2,
  })
  const url = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}

export async function exportPdfReport(report: ReportResult) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const c = report.counts

  doc.setFillColor(13, 17, 23)
  doc.rect(0, 0, 595, 842, 'F')

  doc.setTextColor(230, 237, 243)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('Compiler Visualizer Report', 40, 50)

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(139, 148, 158)
  doc.text(`Status: ${report.status}  |  Time: ${report.execution_time_ms}ms  |  Memory: ${report.memory_human}`, 40, 70)

  const sections: Array<{ title: string; items: [string, string | number][] }> = [
    {
      title: 'Token Statistics',
      items: [
        ['Total Tokens', c.total_tokens],
        ['Keywords', c.keywords],
        ['Identifiers', c.identifiers],
        ['Constants', c.constants],
        ['Operators', c.operators],
        ['Separators', c.separators],
        ['Comments', c.comments],
      ],
    },
    {
      title: 'Symbol Table',
      items: [
        ['Functions', c.functions],
        ['Variables', c.variables],
        ['Parameters', c.parameters],
        ['Total Entries', c.symbol_table_entries],
      ],
    },
    {
      title: 'Code Generation',
      items: [
        ['TAC Instructions', c.tac_instructions],
        ['After Optimization', c.optimized_instructions],
        ['Optimizations Applied', c.optimizations_applied],
      ],
    },
    {
      title: 'Diagnostics',
      items: [
        ['Errors', c.errors],
        ['Warnings', c.warnings],
      ],
    },
  ]

  let y = 100
  for (const section of sections) {
    doc.setFontSize(13)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(59, 130, 246)
    doc.text(section.title, 40, y)
    y += 16

    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    for (const [label, value] of section.items) {
      doc.setTextColor(230, 237, 243)
      doc.text(`${label}:`, 50, y)
      doc.setTextColor(96, 165, 250)
      doc.text(String(value), 200, y)
      y += 14
    }
    y += 10
  }

  doc.save('compiler_report.pdf')
}
