import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import MainLayout from '../layouts/MainLayout'
import { staggerContainer, staggerItem, fadeIn } from '../animations/variants'

const TECH_STACK = [
  {
    category: 'Frontend',
    color: '#3B82F6',
    items: [
      { name: 'React 18', desc: 'Component-based UI' },
      { name: 'Vite', desc: 'Fast build tool' },
      { name: 'Tailwind CSS', desc: 'Utility-first styling' },
      { name: 'Framer Motion', desc: 'Smooth animations' },
      { name: 'React Flow', desc: 'Interactive node graphs' },
      { name: 'Monaco Editor', desc: 'VS Code editor engine' },
      { name: 'Axios', desc: 'HTTP client' },
    ],
  },
  {
    category: 'Backend',
    color: '#10B981',
    items: [
      { name: 'Python 3', desc: 'Core language' },
      { name: 'Flask', desc: 'REST API framework' },
      { name: 'PLY', desc: 'Python Lex-Yacc' },
      { name: 'NetworkX', desc: 'Graph algorithms' },
      { name: 'Flask-CORS', desc: 'Cross-origin requests' },
    ],
  },
]

const FEATURES = [
  { icon: '🔤', title: 'Lexical Analysis', desc: 'Searchable, filterable token table with statistics and editor cross-highlighting' },
  { icon: '🌳', title: 'Parse Tree', desc: 'Interactive React Flow graph with zoom, pan, and node collapse' },
  { icon: '🔍', title: 'Semantic Checks', desc: 'Type checking, scope analysis, undeclared variable detection' },
  { icon: '📊', title: 'Symbol Table', desc: 'Full symbol table with simulated memory addresses and click-to-highlight' },
  { icon: '🌐', title: 'Abstract Syntax Tree', desc: 'Color-coded AST with category-based node colors and animated traversal' },
  { icon: '⚙️', title: 'Three Address Code', desc: 'Syntax-highlighted TAC with label and temporary variable coloring' },
  { icon: '⚡', title: 'Code Optimization', desc: '8 optimization passes with side-by-side before/after comparison' },
  { icon: '📋', title: 'Final Report', desc: 'Dashboard with stats, diagnostics, and PDF/CSV/TXT export options' },
]

export default function About() {
  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-6 py-12">
        <motion.div variants={fadeIn} initial="hidden" animate="visible">
          {/* Hero */}
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full
                            bg-primary/10 border border-primary/30 text-primary text-sm font-medium mb-6">
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"/>
              Educational Compiler Pipeline
            </div>
            <h1 className="text-5xl font-bold text-text-primary mb-5 leading-tight">
              About <span className="text-primary">Compiler Visualizer</span>
            </h1>
            <p className="text-xl text-text-secondary max-w-3xl mx-auto leading-relaxed">
              An interactive platform that makes the internals of a C compiler tangible.
              Watch each compilation phase execute in real-time with animations,
              interactive trees, and cross-referenced source highlighting.
            </p>
            <div className="flex justify-center gap-4 mt-8">
              <Link to="/"
                className="px-6 py-3 rounded-xl bg-primary text-white font-semibold
                           hover:bg-primary-dark transition-colors shadow-glow">
                Try it Now
              </Link>
              <Link to="/docs"
                className="px-6 py-3 rounded-xl bg-bg-card border border-bg-border
                           text-text-primary font-semibold hover:border-primary/40 transition-colors">
                Read the Docs
              </Link>
            </div>
          </div>

          {/* Features grid */}
          <div className="mb-14">
            <h2 className="text-2xl font-bold text-text-primary text-center mb-8">Features</h2>
            <motion.div variants={staggerContainer} initial="hidden" animate="visible"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {FEATURES.map(f => (
                <motion.div key={f.title} variants={staggerItem}
                  className="glass rounded-xl p-5 hover:border-primary/30 transition-colors">
                  <div className="text-3xl mb-3">{f.icon}</div>
                  <h3 className="font-semibold text-text-primary mb-1.5">{f.title}</h3>
                  <p className="text-text-muted text-sm leading-relaxed">{f.desc}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Tech stack */}
          <div className="mb-14">
            <h2 className="text-2xl font-bold text-text-primary text-center mb-8">Technology Stack</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {TECH_STACK.map(stack => (
                <div key={stack.category} className="glass rounded-2xl p-6">
                  <h3 className="font-bold text-lg mb-4" style={{ color: stack.color }}>
                    {stack.category}
                  </h3>
                  <div className="flex flex-col gap-3">
                    {stack.items.map(item => (
                      <div key={item.name} className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ background: stack.color }}/>
                        <span className="font-medium text-text-primary text-sm">{item.name}</span>
                        <span className="text-text-muted text-xs ml-auto">{item.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Architecture */}
          <div className="glass rounded-2xl p-6 mb-10">
            <h2 className="text-xl font-bold text-text-primary mb-4">Architecture</h2>
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              {[
                { title: 'Single API Endpoint', desc: 'POST /api/analyze runs the entire compiler pipeline and returns a unified JSON response containing all phase results.', color: '#3B82F6' },
                { title: 'Modular Backend', desc: 'Each compiler phase is a separate Python module (lexer.py, parser.py, semantic.py, etc.) for clarity and testability.', color: '#10B981' },
                { title: 'Cross-Highlighting', desc: 'Clicking any visualization element (token, symbol, AST node, TAC instruction) highlights the corresponding source code in Monaco.', color: '#F59E0B' },
              ].map(a => (
                <div key={a.title} className="bg-bg-base rounded-xl p-4">
                  <div className="font-semibold mb-2" style={{ color: a.color }}>{a.title}</div>
                  <p className="text-text-muted leading-relaxed">{a.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-text-muted text-sm">
            Built with ❤️ for computer science education ·{' '}
            <a href="https://github.com" target="_blank" rel="noopener noreferrer"
              className="text-primary hover:underline">View on GitHub</a>
          </div>
        </motion.div>
      </div>
    </MainLayout>
  )
}
