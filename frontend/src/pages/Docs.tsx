import { motion } from 'framer-motion'
import MainLayout from '../layouts/MainLayout'
import { staggerContainer, staggerItem, fadeIn } from '../animations/variants'

const PHASES = [
  {
    num: '01', title: 'Lexical Analysis', color: '#3B82F6',
    icon: '🔤',
    description: 'The lexer (scanner) reads the raw C source character-by-character and groups them into meaningful units called tokens. Each token has a type (keyword, identifier, constant, operator) and a value.',
    highlights: ['Character stream → Token stream', 'Keywords: int, if, while, return…', 'Identifiers: variable and function names', 'Constants: numbers, strings, characters', 'Comments and whitespace are stripped'],
  },
  {
    num: '02', title: 'Syntax Analysis', color: '#8B5CF6',
    icon: '🌳',
    description: 'The parser takes the token stream and checks whether the program follows the grammar rules of C. It builds a Parse Tree that represents the syntactic structure of the program.',
    highlights: ['Token stream → Parse Tree', 'Uses a context-free grammar (CFG)', 'Top-down or bottom-up parsing (PLY uses LALR(1))', 'Reports syntax errors with line numbers', 'Validates statement and expression structure'],
  },
  {
    num: '03', title: 'Semantic Analysis', color: '#10B981',
    icon: '🔍',
    description: 'After parsing, semantic analysis checks that the program is meaningful — not just structurally correct. It performs type checking, scope resolution, and validates declarations.',
    highlights: ['Type checking: int + float → float', 'Undeclared variable detection', 'Duplicate declaration errors', 'Function call signature validation', 'Return type consistency checks'],
  },
  {
    num: '04', title: 'Symbol Table', color: '#F59E0B',
    icon: '📊',
    description: 'The symbol table is a data structure maintained throughout compilation. It maps identifiers to their attributes: type, scope, memory address, and value.',
    highlights: ['Maps name → {type, scope, address, value}', 'Supports nested scopes (global, function, block)', 'Each identifier gets a simulated memory address', 'Used by semantic analysis and code generation', 'Distinguishes functions, variables, parameters'],
  },
  {
    num: '05', title: 'Abstract Syntax Tree', color: '#06B6D4',
    icon: '🌐',
    description: 'The AST is a simplified, cleaned-up version of the parse tree. It omits redundant punctuation tokens (semicolons, brackets) and focuses on the semantic content of the program.',
    highlights: ['More compact than the parse tree', 'Each node represents a meaningful construct', 'Operators, control structures, expressions', 'Foundation for intermediate code generation', 'Color-coded by node category'],
  },
  {
    num: '06', title: 'Intermediate Code', color: '#F97316',
    icon: '⚙️',
    description: 'Three Address Code (TAC) is a machine-independent intermediate representation where each instruction has at most three operands. It\'s close to assembly but not yet target-specific.',
    highlights: ['t1 = a + b  (max 3 operands)', 'Temporary variables for sub-expressions', 'Labels (L1:) for jump targets', 'Control flow: IfFalse, goto', 'Function calls: BeginFunc, EndFunc, Call'],
  },
  {
    num: '07', title: 'Code Optimization', color: '#A78BFA',
    icon: '⚡',
    description: 'Optimization passes transform the TAC to be more efficient without changing the program\'s behavior. Multiple passes run in sequence, each targeting a specific pattern.',
    highlights: ['Constant Folding: 10 + 20 → 30', 'Constant Propagation: replace variables with known values', 'Dead Code Elimination: remove unused temporaries', 'Common Subexpression Elimination: reuse computed values', 'Strength Reduction: x*2 → x+x, x*4 → x<<2'],
  },
]

export default function Docs() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto px-6 py-12">
        <motion.div variants={fadeIn} initial="hidden" animate="visible">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-text-primary mb-4">
              Compiler <span className="text-primary">Documentation</span>
            </h1>
            <p className="text-text-secondary text-lg max-w-2xl mx-auto">
              Understand every phase of the compilation pipeline — from raw source text
              to optimized intermediate code.
            </p>
          </div>

          {/* Pipeline overview */}
          <div className="glass rounded-2xl p-6 mb-10">
            <h2 className="text-lg font-semibold text-text-primary mb-4">Compilation Pipeline</h2>
            <div className="flex flex-wrap items-center gap-2">
              {PHASES.map((p, i) => (
                <div key={p.num} className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
                    style={{ background: `${p.color}18`, border: `1px solid ${p.color}40`, color: p.color }}>
                    <span>{p.icon}</span>
                    <span>{p.title}</span>
                  </div>
                  {i < PHASES.length - 1 && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#30363d" strokeWidth="2">
                      <polyline points="9 18 15 12 9 6"/>
                    </svg>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Phase details */}
          <motion.div variants={staggerContainer} initial="hidden" animate="visible"
            className="flex flex-col gap-6">
            {PHASES.map(phase => (
              <motion.div key={phase.num} variants={staggerItem}
                className="glass rounded-2xl overflow-hidden">
                <div className="flex items-center gap-4 p-6 border-b border-bg-border"
                  style={{ background: `${phase.color}08` }}>
                  <div className="text-3xl">{phase.icon}</div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-widest mb-1"
                      style={{ color: phase.color }}>
                      Phase {phase.num}
                    </div>
                    <h3 className="text-xl font-bold text-text-primary">{phase.title}</h3>
                  </div>
                </div>
                <div className="p-6 grid md:grid-cols-2 gap-6">
                  <p className="text-text-secondary leading-relaxed">{phase.description}</p>
                  <ul className="flex flex-col gap-2">
                    {phase.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-text-secondary">
                        <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                          style={{ background: phase.color }}/>
                        <span className="mono">{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Supported C subset */}
          <motion.div variants={fadeIn} initial="hidden" animate="visible"
            className="glass rounded-2xl p-6 mt-8">
            <h2 className="text-lg font-semibold text-text-primary mb-4">Supported C Subset</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                'Variable declarations', 'int, char, float, double', 'Assignments',
                'Arithmetic operators', 'Logical operators', 'Relational operators',
                'Unary operators (++, --)', 'if / else / nested if', 'switch / case',
                'while loop', 'do-while loop', 'for loop',
                'break / continue', 'Functions', 'return statements',
                'Arrays', 'Basic pointers', 'Nested scopes',
                'Block comments /* */', 'Line comments //', 'Type casting (basic)',
              ].map(feat => (
                <div key={feat} className="flex items-center gap-2 text-sm text-text-secondary">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  {feat}
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </MainLayout>
  )
}
