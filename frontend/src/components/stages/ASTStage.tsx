import { useCallback, useMemo } from 'react'
import ReactFlow, {
  Controls, Background, BackgroundVariant, MiniMap,
  useNodesState, useEdgesState, useReactFlow, ReactFlowProvider,
  Handle, Position,
  type NodeProps,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { type ASTResult } from '../../services/api'
import { treeToFlow, getNodeStyle } from '../../utils/treeLayout'

// ── Custom AST Node ───────────────────────────────────────────────────────────

function ASTNodeComponent({ data }: NodeProps) {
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

const NODE_TYPES = { treeNode: ASTNodeComponent }

// ── Legend ───────────────────────────────────────────────────────────────────

const LEGEND = [
  { label: 'Program/Function', dot: '#3B82F6' },
  { label: 'Declaration', dot: '#EAB308' },
  { label: 'Statement', dot: '#7C3AED' },
  { label: 'Control', dot: '#EA580C' },
  { label: 'Expression', dot: '#EC4899' },
  { label: 'Terminal', dot: '#22C55E' },
]

// ── Toolbar ───────────────────────────────────────────────────────────────────

function ASTControls() {
  const { fitView, zoomIn, zoomOut } = useReactFlow()
  return (
    <div style={{
      position: 'absolute', top: 12, right: 12, zIndex: 10,
      display: 'flex', gap: 6,
    }}>
      <button onClick={() => fitView({ padding: 0.15, duration: 300 })} style={btnStyle}>
        ⊡ Fit
      </button>
      <button onClick={() => zoomIn({ duration: 200 })} style={btnStyle}>+ Zoom In</button>
      <button onClick={() => zoomOut({ duration: 200 })} style={btnStyle}>− Zoom Out</button>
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
  fontFamily: 'Inter, system-ui, sans-serif',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
}

// ── Inner AST flow ────────────────────────────────────────────────────────────

interface ASTInnerProps {
  data: ASTResult
  onNodeClick?: (line: number) => void
}

function ASTFlowInner({ data, onNodeClick }: ASTInnerProps) {
  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => treeToFlow(data.ast_root as never, 300),
    [data.ast_root]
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
        <ASTControls />
      </ReactFlow>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

interface ASTStageProps {
  data: ASTResult
  onNodeClick?: (line: number) => void
}

export default function ASTStage({ data, onNodeClick }: ASTStageProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Stats row */}
      <div style={{
        display: 'flex', gap: 16, padding: '8px 14px',
        borderBottom: '1px solid #E5E5E5', flexShrink: 0, background: '#FAFAFA',
        alignItems: 'center',
      }}>
        <div>
          <span style={{ fontSize: 10, color: '#9CA3AF', fontFamily: 'Inter, system-ui, sans-serif', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 500 }}>
            Total Nodes
          </span>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#111', fontFamily: 'Inter, system-ui, sans-serif', lineHeight: 1.2 }}>
            {data.node_count}
          </div>
        </div>
        <div style={{ width: 1, height: 30, background: '#E5E5E5' }} />
        <div>
          <span style={{ fontSize: 10, color: '#9CA3AF', fontFamily: 'Inter, system-ui, sans-serif', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 500 }}>
            Tree Depth
          </span>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#111', fontFamily: 'Inter, system-ui, sans-serif', lineHeight: 1.2 }}>
            {data.depth}
          </div>
        </div>
      </div>

      {/* Tree viewport */}
      {data.ast_root ? (
        <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
          <ReactFlowProvider>
            <ASTFlowInner data={data} onNodeClick={onNodeClick} />
          </ReactFlowProvider>
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF', fontSize: 13 }}>
          No AST available — check for syntax errors.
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
