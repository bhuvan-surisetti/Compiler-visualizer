/**
 * treeLayout.ts — Dagre-based top-down tree layout for React Flow nodes.
 */
import { type Node, type Edge } from 'reactflow'

interface TreeNode {
  id: string
  label: string
  kind?: string
  category?: string
  color?: string
  line?: number | null
  children?: TreeNode[]
  [key: string]: unknown
}

// ── Color map by kind (mirrors backend categories) ─────────────────────────

const KIND_COLORS: Record<string, { bg: string; border: string; text: string; dot: string }> = {
  // Program level – blue
  program:   { bg: '#DBEAFE', border: '#93C5FD', text: '#1E40AF', dot: '#3B82F6' },
  function:  { bg: '#DBEAFE', border: '#93C5FD', text: '#1E40AF', dot: '#3B82F6' },

  // Declarations – yellow/amber
  declaration:       { bg: '#FEF9C3', border: '#FDE047', text: '#713F12', dot: '#EAB308' },
  init_declarator:   { bg: '#FEF9C3', border: '#FDE047', text: '#713F12', dot: '#EAB308' },
  declarator:        { bg: '#FEF9C3', border: '#FDE047', text: '#713F12', dot: '#EAB308' },
  array_declarator:  { bg: '#FEF9C3', border: '#FDE047', text: '#713F12', dot: '#EAB308' },
  pointer_declarator:{ bg: '#FEF9C3', border: '#FDE047', text: '#713F12', dot: '#EAB308' },
  param:             { bg: '#FEF9C3', border: '#FDE047', text: '#713F12', dot: '#EAB308' },
  type:              { bg: '#FEF9C3', border: '#FDE047', text: '#713F12', dot: '#EAB308' },

  // Statements – purple
  block:       { bg: '#EDE9FE', border: '#C4B5FD', text: '#4C1D95', dot: '#7C3AED' },
  expr_stmt:   { bg: '#EDE9FE', border: '#C4B5FD', text: '#4C1D95', dot: '#7C3AED' },
  for_init:    { bg: '#EDE9FE', border: '#C4B5FD', text: '#4C1D95', dot: '#7C3AED' },
  empty_stmt:  { bg: '#EDE9FE', border: '#C4B5FD', text: '#4C1D95', dot: '#7C3AED' },
  empty:       { bg: '#EDE9FE', border: '#C4B5FD', text: '#4C1D95', dot: '#7C3AED' },
  seq:         { bg: '#EDE9FE', border: '#C4B5FD', text: '#4C1D95', dot: '#7C3AED' },
  initializer_list: { bg: '#EDE9FE', border: '#C4B5FD', text: '#4C1D95', dot: '#7C3AED' },

  // Control flow – orange
  if:       { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  if_else:  { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  while:    { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  do_while: { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  for:      { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  switch:   { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  case:     { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  default:  { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  return:   { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  break:    { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },
  continue: { bg: '#FFEDD5', border: '#FDBA74', text: '#7C2D12', dot: '#EA580C' },

  // Expressions – pink
  assign:     { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  binary:     { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  unary:      { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  unary_post: { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  ternary:    { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  index:      { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  member:     { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  paren:      { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  call:       { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  sizeof:     { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },
  arrow:      { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', dot: '#EC4899' },

  // Terminals – green
  identifier: { bg: '#DCFCE7', border: '#86EFAC', text: '#14532D', dot: '#22C55E' },
  int_const:  { bg: '#DCFCE7', border: '#86EFAC', text: '#14532D', dot: '#22C55E' },
  float_const:{ bg: '#DCFCE7', border: '#86EFAC', text: '#14532D', dot: '#22C55E' },
  char_const: { bg: '#DCFCE7', border: '#86EFAC', text: '#14532D', dot: '#22C55E' },
  string_const:{ bg: '#DCFCE7', border: '#86EFAC', text: '#14532D', dot: '#22C55E' },
}

const DEFAULT_STYLE = { bg: '#F3F4F6', border: '#D1D5DB', text: '#374151', dot: '#6B7280' }

export function getNodeStyle(kind?: string) {
  if (!kind) return DEFAULT_STYLE
  return KIND_COLORS[kind] || DEFAULT_STYLE
}

// ── Layout constants ────────────────────────────────────────────────────────

const NODE_W = 110  // node width in layout
const NODE_H = 56   // node height in layout
const H_GAP  = 16   // minimum horizontal gap between nodes
const V_GAP  = 60   // vertical gap between levels

// ── Subtree width measurement ───────────────────────────────────────────────

function subtreeWidth(node: TreeNode): number {
  if (!node.children || node.children.length === 0) return NODE_W
  const childrenW = node.children.reduce((sum, c) => sum + subtreeWidth(c) + H_GAP, -H_GAP)
  return Math.max(childrenW, NODE_W)
}

interface LayoutNode {
  id: string
  x: number
  y: number
  data: TreeNode
}

function assignPositions(node: TreeNode, cx: number, y: number, result: LayoutNode[]): void {
  result.push({ id: node.id, x: cx - NODE_W / 2, y, data: node })

  if (!node.children || node.children.length === 0) return

  const totalW = node.children.reduce((sum, c) => sum + subtreeWidth(c) + H_GAP, -H_GAP)
  let x = cx - totalW / 2

  for (const child of node.children) {
    const w = subtreeWidth(child)
    assignPositions(child, x + w / 2, y + NODE_H + V_GAP, result)
    x += w + H_GAP
  }
}

function collectEdges(node: TreeNode, edges: Edge[]): void {
  if (!node.children) return
  for (const child of node.children) {
    edges.push({
      id: `e-${node.id}-${child.id}`,
      source: node.id,
      target: child.id,
      type: 'smoothstep',
      style: { stroke: '#94A3B8', strokeWidth: 1.5 },
      markerEnd: undefined,
    })
    collectEdges(child, edges)
  }
}

function pruneTree(node: TreeNode, max: number, count: { v: number }): TreeNode | null {
  if (count.v >= max) return null
  count.v++
  const children = (node.children || [])
    .map(c => pruneTree(c, max, count))
    .filter(Boolean) as TreeNode[]
  return { ...node, children }
}

export function treeToFlow(
  root: TreeNode | null,
  maxNodes = 300
): { nodes: Node[]; edges: Edge[] } {
  if (!root) return { nodes: [], edges: [] }

  const pruned = pruneTree(root, maxNodes, { v: 0 })
  if (!pruned) return { nodes: [], edges: [] }

  const layoutNodes: LayoutNode[] = []
  assignPositions(pruned, 0, 0, layoutNodes)

  const nodes: Node[] = layoutNodes.map(ln => ({
    id: ln.id,
    type: 'treeNode',
    position: { x: ln.x, y: ln.y },
    data: {
      label: ln.data.label,
      kind: ln.data.kind,
      category: ln.data.category,
      color: ln.data.color,
      line: ln.data.line,
      name: (ln.data as any).name,
    },
  }))

  const edges: Edge[] = []
  collectEdges(pruned, edges)

  return { nodes, edges }
}
