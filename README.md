# Compiler Visualizer 🔬

> An interactive, production-quality educational platform that visually demonstrates every major phase of a C compiler pipeline.

![Compiler Visualizer](https://img.shields.io/badge/Compiler-Visualizer-3B82F6?style=for-the-badge)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat-square&logo=python)
![Flask](https://img.shields.io/badge/Flask-3.0-000000?style=flat-square&logo=flask)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## Overview

Compiler Visualizer is a full-stack web application designed for computer science students to interactively explore how a C compiler works internally. It is NOT a production C compiler — it is an **educational visualization tool** that supports a well-defined subset of the C language.

Users write or upload a C program, click **Analyze**, and watch each compiler phase execute sequentially with smooth animations and detailed interactive visualizations.

---

## Features

| Phase | What You See |
|-------|-------------|
| 🔤 **Lexical Analysis** | Searchable token table with statistics. Hover/click to highlight source. |
| 🌳 **Syntax Analysis** | Interactive Parse Tree with zoom, pan, collapse. Click nodes → highlight source. |
| 🔍 **Semantic Analysis** | Type checks, scope checks, undeclared variables, with ✓/⚠/✗ icons. |
| 📊 **Symbol Table** | Full symbol table with simulated memory addresses. Click → highlight all usages. |
| 🌐 **Abstract Syntax Tree** | Color-coded AST with animated node reveal and traversal. |
| ⚙️ **Intermediate Code** | Syntax-highlighted Three Address Code with label/temp coloring. |
| ⚡ **Code Optimization** | 8 passes with side-by-side before/after view and per-optimization explanations. |
| 📋 **Final Report** | Dashboard with 12 stats cards and PDF/CSV/TXT export options. |

---

## Architecture

```
compiler-visualizer/
├── backend/                   # Python Flask API
│   ├── app.py                 # Flask entry point
│   ├── lexer.py               # PLY-based C lexer
│   ├── parser.py              # PLY-based C parser (LALR(1))
│   ├── ast_generator.py       # Parse tree → AST converter
│   ├── semantic.py            # Semantic analyzer
│   ├── symbol_table.py        # Symbol table builder
│   ├── three_address_code.py  # TAC generator
│   ├── optimizer.py           # Multi-pass TAC optimizer
│   ├── report.py              # Report aggregator
│   └── requirements.txt
│
└── frontend/                  # React + Vite + TypeScript
    └── src/
        ├── animations/        # Framer Motion variants
        ├── components/
        │   ├── Editor/        # Monaco Editor wrapper
        │   ├── Pipeline/      # Pipeline sidebar
        │   ├── Toolbar/       # Action buttons
        │   └── stages/        # One component per compiler phase
        ├── hooks/             # useAnalysis, useEditorDecorations
        ├── layouts/           # Navbar, MainLayout
        ├── pages/             # Home, Docs, About
        ├── services/          # Axios API client + TypeScript types
        └── utils/             # Tree layout, export utilities
```

---

## Compiler Phases

### 1. Lexical Analysis
The lexer reads source code and produces a flat list of tokens using PLY (Python Lex-Yacc). Each token has a type, lexeme, and line number.

### 2. Syntax Analysis
An LALR(1) parser built with PLY validates the program's grammar and constructs a JSON-serializable parse tree. Syntax errors are reported with line numbers.

### 3. Semantic Analysis
A recursive tree-walker checks:
- Type compatibility in assignments and expressions
- Undeclared variable usage
- Duplicate declarations within the same scope
- Return type validation
- Unused variable warnings

### 4. Symbol Table
Built during semantic analysis. Each entry records: identifier name, type, scope, line number, simulated memory address, initial value, and byte size.

### 5. Abstract Syntax Tree
A simplified version of the parse tree that removes punctuation tokens and focuses on semantic content. Nodes are color-coded by category.

### 6. Three Address Code
TAC instructions have at most 3 operands:
- `t1 = a + b` — arithmetic
- `IfFalse t1 goto L2` — conditional jump
- `Call printf, 1` — function call

### 7. Code Optimization
Passes applied in sequence:
1. Constant Folding (`10 + 20` → `30`)
2. Constant Propagation (replace variables with known constants)
3. Algebraic Simplification (`x * 1` → `x`, `x + 0` → `x`)
4. Strength Reduction (`x * 4` → `x << 2`)
5. Common Subexpression Elimination
6. Copy Propagation
7. Dead Code Elimination
8. Redundant Assignment Removal

---

## Installation

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend Setup

```bash
cd compiler-visualizer/backend
pip install -r requirements.txt
python app.py
```

The Flask server starts on `http://localhost:5000`.

### Frontend Setup

```bash
cd compiler-visualizer/frontend
npm install
npm run dev
```

The Vite dev server starts on `http://localhost:5173`.

---

## Running the Application

1. Start the backend: `python app.py` (in `/backend`)
2. Start the frontend: `npm run dev` (in `/frontend`)
3. Open `http://localhost:5173` in your browser
4. Write or upload a C program
5. Click **Analyze**

---

## Supported C Features

- Variable declarations: `int`, `char`, `float`, `double`
- Assignments with all compound operators (`+=`, `-=`, `*=`, `/=`, `%=`)
- Arithmetic, logical, relational, and bitwise operators
- Unary operators: prefix/postfix `++`/`--`, `!`, `~`, `&`, `*`
- Control flow: `if`, `else`, nested `if`, `switch/case/default`
- Loops: `while`, `do-while`, `for`
- `break`, `continue`, `return`
- Functions (with parameters and return values)
- Arrays (declaration and indexing)
- Basic pointers
- Nested scopes and block statements
- Single-line (`//`) and block (`/* */`) comments

---

## Screenshots

> *Place screenshots here after first run*

---

## Folder Structure

```
compiler-visualizer/
├── backend/
├── frontend/
└── README.md
```

---

## Future Improvements

- [ ] Assembly code generation (x86-64 target)
- [ ] Data Flow Analysis visualization
- [ ] Register Allocation visualization
- [ ] Support for struct definitions
- [ ] Support for multi-file projects
- [ ] Save/load analysis sessions
- [ ] Collaborative real-time mode
- [ ] Dark/light theme toggle

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

*Built for computer science education — visualize the magic of compilation.*
