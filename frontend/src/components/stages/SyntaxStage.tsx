import { useCallback, useMemo, useRef } from 'react'
import ReactFlow, {
  Controls, Background, BackgroundVariant, MiniMap,
  useNodesState, useEdgesState, useReactFlow, ReactFlowProvider,
  Handle, Position,
  type NodeProps,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { type SyntaxResult } from '../../services/api'
import { treeToFlow, getNodeStyle } from '../../utils/treeLayout'

// ── Node styles matching the reference screenshot ────────────────────────────

function TreeNode({ data }: NodeProps) {
  const style = getNodeStyle(data.kind)
  return (
    <div
      style={{
        background: style.bg,
        border: `1.5px solid ${style.border}`,
        borderRadius: 8,
        padding: '6px 10px',
        minWidth: 90,
        maxWidth: 130,
        textAlign: 'center',
        cursor: 'pointer',
        boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
        userSelect: 'none',
        position: 'relative',
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: 'transparent', border: 'none', top: -1 }}
      />
      <div style={{
        fontSize: 9,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
        color: style.text,
        fontFamily: 'Inter, system-ui, sans-serif',
        lineHeight: 1.2,
        marginBottom: 3,
        opacity: 0.75,
      }}>
        {data.kind?.replace(/_/g, '_') || '—'}
      </div>
      <div style={{
        fontSize: 11,
        fontWeight: 600,
        color: style.text,
        fontFamily: 'Inter, system-ui, sans-serif',
        wordBreak: 'break-all',
        lineHeight: 1.3,
      }}>
        {data.label}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: 'transparent', border: 'none', bottom: -1 }}
      />
    </div>
  )
}

const NODE_TYPES = { treeNode: TreeNode }

// ── Legend ───────────────────────────────────────────────────────────────────

const LEGEND = [
  { label: 'Program', dot: '#3B82F6' },
  { label: 'Declaration', dot: '#EAB308' },
  { label: 'Expression', dot: '#EC4899' },
  { label: 'Statement', dot: '#7C3AED' },
  { label: 'Control', dot: '#EA580C' },
  { label: 'Terminal', dot: '#22C55E' },
]

// ── Controls toolbar ─────────────────────────────────────────────────────────

function TreeControls({ nodeCount, depth }: { nodeCount?: number; depth?: number }) {
  const { fitView, zoomIn, zoomOut } = useReactFlow()
  return (
    <div style={{
      position: 'absolute', top: 12, right: 12, zIndex: 10,
      display: 'flex', gap: 6,
    }}>
      <button
        onClick={() => fitView({ padding: 0.15, duration: 300 })}
        style={btnStyle}
      >⊡ Fit</button>
      <button onClick={() => zoomIn({ duration: 200 })} style={btnStyle}>+ Zoom In</button>
      <button onClick={() => zoomOut({ duration: 200 })} style={btnStyle}>− Zoom Out</button>
      {nodeCount !== undefined && (
        <div style={{ ...btnStyle, cursor: 'default', color: '#555', gap: 8 }}>
          <span>Nodes: <b>{nodeCount}</b></span>
          {depth !== undefined && <span style={{ marginLeft: 8 }}>Depth: <b>{depth}</b></span>}
        </div>
      )}
    </div>
  )
}

const btnStyle: React.CSSProperties = {
  padding: '4px 10px',
  fontSize: 11,
  fontWeight: 500,
  border: '1px solid #E5E5E5',
  borderRadius: 6,
  background: '#fff',
  color: '#111',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  fontFamily: 'Inter, system-ui, sans-serif',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
}

// ── Inner component that uses useReactFlow ────────────────────────────────────

interface SyntaxInnerProps {
  data: SyntaxResult
  onNodeClick?: (line: number) => void
}

function SyntaxFlowInner({ data, onNodeClick }: SyntaxInnerProps) {
  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => treeToFlow(data.parse_tree as never, 300),
    [data.parse_tree]
  )

  const [nodes, , onNodesChange] = useNodesState(initialNodes)
  const [edges, , onEdgesChange] = useEdgesState(initialEdges)

  const handleNodeClick = useCallback((_: unknown, node: { data: { line?: number } }) => {
    if (node.data.line && onNodeClick) onNodeClick(node.data.line)
  }, [onNodeClick])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick as never}
        nodeTypes={NODE_TYPES}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.05}
        maxZoom={2.5}
        defaultEdgeOptions={{ type: 'smoothstep' }}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Lines} color="#F3F4F6" gap={40} size={1} />
        <MiniMap
          nodeColor={n => getNodeStyle(n.data?.kind).dot}
          maskColor="rgba(255,255,255,0.75)"
          style={{ borderRadius: 8, border: '1px solid #E5E5E5' }}
        />
        <TreeControls />
      </ReactFlow>
    </div>
  )
}

// ── Main exported component ────────────────────────────────────────────────────

interface SyntaxStageProps {
  data: SyntaxResult
  onNodeClick?: (line: number) => void
}

export default function SyntaxStage({ data, onNodeClick }: SyntaxStageProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 0 }}>
      {/* Status header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
        borderBottom: '1px solid #E5E5E5', flexShrink: 0,
        background: data.success ? '#F0FDF4' : '#FEF2F2',
      }}>
        <span style={{
          width: 7, height: 7, borderRadius: '50%',
          background: data.success ? '#16A34A' : '#DC2626',
          display: 'inline-block', flexShrink: 0,
        }} />
        <span style={{ fontSize: 12, fontWeight: 600, color: data.success ? '#15803D' : '#B91C1C', fontFamily: 'Inter, system-ui, sans-serif' }}>
          {data.success ? 'Parsing completed successfully. No syntax errors found.' : 'Parsing failed.'}
        </span>
      </div>

      {/* Errors list */}
      {data.errors.length > 0 && (
        <div style={{ padding: '8px 12px', borderBottom: '1px solid #E5E5E5', flexShrink: 0 }}>
          {data.errors.map((err, i) => (
            <div key={i} style={{
              fontSize: 11, color: '#DC2626', padding: '4px 8px',
              background: '#FEF2F2', borderRadius: 6, marginBottom: 4,
              border: '1px solid #FECACA', fontFamily: 'Inter, system-ui, sans-serif',
            }}>
              <b>Syntax Error:</b> {err.message}
              {err.line && <span style={{ marginLeft: 6, color: '#9CA3AF' }}>line {err.line}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Tree viewport */}
      {data.parse_tree ? (
        <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
          <ReactFlowProvider>
            <SyntaxFlowInner data={data} onNodeClick={onNodeClick} />
          </ReactFlowProvider>
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF', fontSize: 13 }}>
          No parse tree available.
        </div>
      )}

      {/* Legend */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16, padding: '8px 14px',
        borderTop: '1px solid #E5E5E5', background: '#FAFAFA', flexShrink: 0, flexWrap: 'wrap',
      }}>
        <span style={{ fontSize: 10, color: '#9CA3AF', fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          Node Types
        </span>
        {LEGEND.map(l => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: l.dot, flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: '#555', fontFamily: 'Inter, system-ui, sans-serif' }}>{l.label}</span>
          </div>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 10, color: '#9CA3AF', fontFamily: 'Inter, system-ui, sans-serif' }}>
          Click on any node to highlight in editor
        </span>
      </div>
    </div>
  )
}
