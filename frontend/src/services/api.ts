import axios from 'axios'

const client = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

export interface AnalyzeResponse {
  tokens:       TokensResult
  syntax:       SyntaxResult
  semantic:     SemanticResult
  symbol_table: SymbolTableResult
  ast:          ASTResult
  tac:          TACResult
  optimization: OptimizationResult
  report:       ReportResult
}

export interface TokensResult {
  tokens: Token[]
  stats: TokenStats
  errors: string[]
}

export interface Token {
  num: number
  lexeme: string
  type: string
  line: number
  col: number
}

export interface TokenStats {
  total: number
  keywords: number
  identifiers: number
  constants: number
  operators: number
  separators: number
  comments: number
}

export interface SyntaxResult {
  success: boolean
  parse_tree: ParseNode | null
  errors: SyntaxError[]
}

export interface SyntaxError {
  message: string
  line: number | null
  token: string
}

export interface ParseNode {
  id: string
  kind: string
  label: string
  line: number | null
  children: ParseNode[]
  name?: string
  value?: string | number
  return_type?: string
}

export interface SemanticResult {
  checks: SemanticCheck[]
  errors: SemanticCheck[]
  warnings: SemanticCheck[]
  has_errors: boolean
  function_table: Record<string, { return_type: string; line: number }>
}

export interface SemanticCheck {
  status: 'ok' | 'error' | 'warning'
  message: string
  line: number | null
  severity: 'info' | 'error' | 'warning'
}

export interface SymbolTableResult {
  entries: SymbolEntry[]
  count: number
}

export interface SymbolEntry {
  identifier: string
  type: string
  scope: string
  line: number | null
  address: string
  value: string
  size: number
  kind: string
}

export interface ASTResult {
  ast_root: ASTNode | null
  node_count: number
  depth: number
  category_colors: Record<string, string>
}

export interface ASTNode {
  id: string
  label: string
  kind: string
  category: string
  color: string
  line: number | null
  depth: number
  children: ASTNode[]
  name?: string
  value?: string | number
}

export interface TACResult {
  instructions: TACInstruction[]
  count: number
}

export interface TACInstruction {
  index: number
  instruction: string
  source_line: number | null
  kind: 'instruction' | 'label' | 'comment'
}

export interface OptimizationResult {
  original: TACInstruction[]
  optimized: TACInstruction[]
  optimizations: Optimization[]
  count: number
  original_count: number
  optimized_count: number
  reduction: number
}

export interface Optimization {
  name: string
  before: string
  after: string
  reason: string
}

export interface ReportResult {
  status: 'Success' | 'Error'
  has_errors: boolean
  execution_time_ms: number
  memory_bytes: number
  memory_human: string
  counts: {
    total_tokens: number
    keywords: number
    identifiers: number
    constants: number
    operators: number
    separators: number
    comments: number
    functions: number
    variables: number
    parameters: number
    tac_instructions: number
    optimized_instructions: number
    optimizations_applied: number
    errors: number
    warnings: number
    symbol_table_entries: number
  }
  errors: SemanticCheck[]
  warnings: SemanticCheck[]
}

export async function analyzeCode(source: string): Promise<AnalyzeResponse> {
  const response = await client.post<AnalyzeResponse>('/analyze', { source })
  return response.data
}

export async function checkHealth(): Promise<boolean> {
  try {
    await client.get('/health')
    return true
  } catch {
    return false
  }
}
