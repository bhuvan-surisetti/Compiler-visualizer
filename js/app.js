/**
 * Main Application Controller for CoreCompiler Mini-C.
 * Integrates the Lexer, Parser, Symbol Table, Optimizer, and Code Generator,
 * and coordinates all UI interactions, line-matching, and step-by-step C compiling.
 */

import { Lexer, TokenType } from './lexer.js';
import { Parser } from './parser.js';
import { SemanticAnalyzer } from './symbolTable.js';
import { TACGenerator } from './codegen.js';
import { ASTOptimizer } from './optimizer.js';
import { ASTRenderer } from './astRenderer.js';
import { Interpreter } from './interpreter.js';

// Mini-C Presets Code
const CODE_PRESETS = {
  factorial: `// Factorial Calculator in Mini-C
int main() {
  int n = 5;
  int result = 1;

  while (n > 1) {
    result = result * n;
    n = n - 1;
  }

  print(result);
  return 0;
}`,

  fibonacci: `// Fibonacci Iteration in Mini-C
int main() {
  int n = 8;
  int prev1 = 0;
  int prev2 = 1;
  int temp = 0;

  while (n > 1) {
    temp = prev1 + prev2;
    prev1 = prev2;
    prev2 = temp;
    n = n - 1;
  }

  print(prev2);
  return 0;
}`,

  optimization: `// Constant Folding and Algebraic Reduction
int main() {
  int a = 2 + 3 * 4;  // Folds 3*4 to 12, then 2+12 to 14
  int b = a * 1;      // Simplifies to a
  float c = b + 0;    // Simplifies to b
  int d = 0 * c;      // Simplifies to 0

  print(d);
  return 0;
}`,

  'dead-code': `// Dead Code & Post-Return Elimination
int main() {
  int x = 10;
  
  if (0) {
    x = 20;  // Eliminated branching (0 is false in C)
  }

  return x;
  
  x = 30;    // DCE: Unreachable code after return (eliminated!)
  print(x);
}`,

  'syntax-error': `// C Syntax Errors
int main() {
  int x = 5
  if (x < 10 {
    print(x);
  }
}`,

  'semantic-error': `// Semantic Scoping & Type Warnings
int main() {
  int x = 10;
  float y = 5.5;
  
  x = y;  // Warning: implicit float truncation
  z = 20; // Error: undefined reference
  
  return y; // Warning: returning float from int main()
}`
};

class AppController {
  constructor() {
    // UI Elements
    this.codeInput = document.getElementById('code-input');
    this.codeOverlay = document.getElementById('code-overlay');
    this.lineNumbers = document.getElementById('editor-line-numbers');
    this.activeLineHighlight = document.getElementById('active-line-highlight');
    this.templateSelect = document.getElementById('template-select');
    this.speedSlider = document.getElementById('speed-slider');
    this.speedValue = document.getElementById('speed-value');
    this.btnRun = document.getElementById('btn-run');
    this.btnStep = document.getElementById('btn-step');
    this.btnReset = document.getElementById('btn-reset');
    this.editorStatus = document.getElementById('editor-status');
    
    // Tab Elements
    this.tabConsoleOut = document.getElementById('tab-console-out');
    this.tabCompilerLogs = document.getElementById('tab-compiler-logs');
    this.consoleDisplay = document.getElementById('console-display');
    this.tabButtons = document.querySelectorAll('.tab-btn');
    this.tabContents = document.querySelectorAll('.tab-content');
    
    // Table and Output wrappers
    this.tokenTableBody = document.getElementById('token-table-body');
    this.symbolsTableBody = document.getElementById('symbols-table-body');
    this.scopesList = document.getElementById('scopes-list');
    this.tacDisplay = document.getElementById('tac-display');
    
    // Optimizer displays
    this.optMetricOrig = document.getElementById('opt-metric-orig');
    this.optMetricOpt = document.getElementById('opt-metric-opt');
    this.optMetricReduction = document.getElementById('opt-metric-reduction');
    this.optDisplayOrig = document.getElementById('opt-display-orig');
    this.optDisplayOpt = document.getElementById('opt-display-opt');
    this.optLogsDisplay = document.getElementById('opt-logs-display');

    // Modals
    this.introModal = document.getElementById('intro-modal');
    this.btnModalStart = document.getElementById('btn-modal-start');
    this.closeModalBtn = document.getElementById('close-modal');

    // AST Canvas
    this.astRenderer = new ASTRenderer('ast-svg', 'ast-container');
    
    // Compilation pipeline instances
    this.lexer = null;
    this.parser = null;
    this.semanticAnalyzer = null;
    this.tacGenerator = new TACGenerator();
    this.optimizer = new ASTOptimizer();
    this.interpreter = new Interpreter();

    // Step-by-Step State
    this.stepTimer = null;
    this.stepMode = false;
    this.stepIndex = 0;
    this.stepStage = 'IDLE';
    this.stepData = {
      tokens: [],
      errors: [],
      astNodes: [],
      astNodeIndex: 0,
      symbols: [],
      symbolIndex: 0,
      tacInstructions: [],
      tacIndex: 0,
      optLogs: [],
      optIndex: 0,
      stdoutLines: [],
      stdoutIndex: 0
    };

    this.activeConsoleTab = 'console';
    this.consoleLines = [];
    this.diagnosticLines = [];

    this.setupEventListeners();
    this.loadPreset('factorial');
    this.showWelcomeModal();
  }

  setupEventListeners() {
    this.codeInput.addEventListener('input', () => {
      this.updateHighlighter();
      this.updateLineNumbers();
    });

    this.codeInput.addEventListener('scroll', () => {
      this.codeOverlay.scrollTop = this.codeInput.scrollTop;
      this.codeOverlay.scrollLeft = this.codeInput.scrollLeft;
    });

    this.templateSelect.addEventListener('change', (e) => {
      this.loadPreset(e.target.value);
    });

    this.speedSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 1000;
      this.speedValue.textContent = `${val.toFixed(1)}s`;
    });

    this.tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.getAttribute('data-tab');
        this.switchTab(tabId);
      });
    });

    this.btnRun.addEventListener('click', () => this.runFullCompile());
    this.btnStep.addEventListener('click', () => this.startOrNextStep());
    this.btnReset.addEventListener('click', () => this.resetCompiler());

    document.getElementById('btn-zoom-in').addEventListener('click', () => {
      this.astRenderer.zoom = Math.min(this.astRenderer.zoom * 1.2, 3);
      this.astRenderer.updateTransform();
    });
    document.getElementById('btn-zoom-out').addEventListener('click', () => {
      this.astRenderer.zoom = Math.max(this.astRenderer.zoom / 1.2, 0.2);
      this.astRenderer.updateTransform();
    });
    document.getElementById('btn-zoom-reset').addEventListener('click', () => {
      this.astRenderer.resetView();
    });

    this.tabConsoleOut.addEventListener('click', () => this.switchConsoleTab('console'));
    this.tabCompilerLogs.addEventListener('click', () => this.switchConsoleTab('logs'));

    this.btnModalStart.addEventListener('click', () => this.hideWelcomeModal());
    this.closeModalBtn.addEventListener('click', () => this.hideWelcomeModal());

    this.introModal.addEventListener('click', (e) => {
      if (e.target === this.introModal) this.hideWelcomeModal();
    });

    window.addEventListener('node-click', (e) => {
      const { line, col } = e.detail;
      this.highlightSourceLine(line);
      this.logConsole(`AST Node inspected: Line ${line}, Column ${col}`, 'info');
    });
  }

  showWelcomeModal() {
    this.introModal.style.display = 'flex';
  }

  hideWelcomeModal() {
    this.introModal.style.display = 'none';
  }

  loadPreset(name) {
    this.resetCompiler();
    if (CODE_PRESETS[name]) {
      this.codeInput.value = CODE_PRESETS[name];
      this.updateHighlighter();
      this.updateLineNumbers();
    }
  }

  switchTab(tabId) {
    this.tabButtons.forEach(btn => {
      if (btn.getAttribute('data-tab') === tabId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    this.tabContents.forEach(content => {
      if (content.id === tabId) {
        content.classList.add('active');
      } else {
        content.classList.remove('active');
      }
    });

    if (tabId === 'tab-parser' && this.parser && !this.stepMode) {
      const ast = this.parser.parse().ast;
      this.astRenderer.render(ast);
    }
  }

  switchConsoleTab(tab) {
    this.activeConsoleTab = tab;
    if (tab === 'console') {
      this.tabConsoleOut.classList.add('active');
      this.tabCompilerLogs.classList.remove('active');
      this.renderConsoleContent(this.consoleLines);
    } else {
      this.tabConsoleOut.classList.remove('active');
      this.tabCompilerLogs.classList.add('active');
      this.renderConsoleContent(this.diagnosticLines);
    }
  }

  updateLineNumbers() {
    const lines = this.codeInput.value.split('\n');
    this.lineNumbers.innerHTML = lines.map((_, i) => i + 1).join('<br>');
  }

  updateHighlighter() {
    const code = this.codeInput.value;
    let escaped = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Highlight comments (block comments and single line)
    escaped = escaped.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="hlt-comment">$1</span>');
    escaped = escaped.replace(/(\/\/.*)/g, '<span class="hlt-comment">$1</span>');
    
    escaped = escaped.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="hlt-number">$1</span>');
    escaped = escaped.replace(/\b(true|false)\b/g, '<span class="hlt-boolean">$1</span>');
    
    // C Specifiers keyword highlights
    escaped = escaped.replace(/\b(int|float|void|return|if|else|while|print)\b/g, '<span class="hlt-keyword">$1</span>');
    
    escaped = escaped.replace(/([+\-*/%])/g, '<span class="hlt-operator">$1</span>');
    escaped = escaped.replace(/(==|!=|&lt;=|&gt;=|&lt;|&gt;)/g, '<span class="hlt-comparison">$1</span>');
    escaped = escaped.replace(/(&amp;&amp;|\|\|)/g, '<span class="hlt-logical">$1</span>');
    
    this.codeOverlay.innerHTML = escaped + '\n';
  }

  logConsole(text, type = 'info') {
    this.consoleLines.push({ text, type });
    if (this.activeConsoleTab === 'console') {
      this.renderConsoleContent(this.consoleLines);
    }
  }

  logDiagnostic(text, type = 'error') {
    this.diagnosticLines.push({ text, type });
    if (this.activeConsoleTab === 'logs') {
      this.renderConsoleContent(this.diagnosticLines);
    }
  }

  clearConsole() {
    this.consoleLines = [];
    this.diagnosticLines = [];
    this.consoleDisplay.innerHTML = '';
  }

  renderConsoleContent(lines) {
    this.consoleDisplay.innerHTML = lines.map(line => {
      let icon = 'ℹ';
      if (line.type === 'success') icon = '✓';
      if (line.type === 'warning') icon = '⚠';
      if (line.type === 'error') icon = '✗';
      return `<div class="console-line console-${line.type}">[${icon}] ${line.text}</div>`;
    }).join('');
    this.consoleDisplay.scrollTop = this.consoleDisplay.scrollHeight;
  }

  highlightSourceLine(line) {
    if (line <= 0) {
      this.activeLineHighlight.style.display = 'none';
      return;
    }
    
    const height = 20.4; 
    const offset = 16 + (line - 1) * height;
    this.activeLineHighlight.style.top = `${offset}px`;
    this.activeLineHighlight.style.height = `${height}px`;
    this.activeLineHighlight.style.display = 'block';

    const scrollContainer = this.codeInput;
    const viewTop = scrollContainer.scrollTop;
    const viewBottom = viewTop + scrollContainer.clientHeight;
    
    if (offset < viewTop || offset + height > viewBottom) {
      scrollContainer.scrollTop = offset - scrollContainer.clientHeight / 2;
    }
  }

  clearLineHighlight() {
    this.activeLineHighlight.style.display = 'none';
  }

  // --- FULL COMPILE ---
  runFullCompile() {
    this.resetCompiler();
    const sourceCode = this.codeInput.value;
    this.logConsole("Starting full compiler pipeline run...", 'info');

    // 1. Lexer
    this.lexer = new Lexer(sourceCode);
    const { tokens, errors: lexErrors } = this.lexer.tokenize();
    this.updatePipelineStatus('pipe-lexer', lexErrors.length > 0 ? 'error' : 'completed');
    
    if (lexErrors.length > 0) {
      lexErrors.forEach(err => {
        this.logDiagnostic(`Lexical error at line ${err.line}, col ${err.col}: ${err.message}`, 'error');
      });
      this.logConsole(`Lexical analysis failed with ${lexErrors.length} errors.`, 'error');
      this.switchConsoleTab('logs');
      return;
    }
    this.logConsole(`Lexical Analysis completed: generated ${tokens.length - 1} tokens.`, 'success');
    this.displayTokens(tokens);

    // 2. Parser
    this.parser = new Parser(tokens);
    const { ast, errors: parseErrors } = this.parser.parse();
    this.updatePipelineStatus('pipe-parser', parseErrors.length > 0 ? 'error' : 'completed');

    if (parseErrors.length > 0) {
      parseErrors.forEach(err => {
        this.logDiagnostic(`Syntax error at line ${err.line}, col ${err.col}: ${err.message}`, 'error');
      });
      this.logConsole(`Syntax validation failed with ${parseErrors.length} errors.`, 'error');
      this.switchConsoleTab('logs');
      return;
    }
    this.logConsole("Syntax validation passed. AST generated successfully.", 'success');
    this.astRenderer.render(ast);

    // 3. Semantics
    this.semanticAnalyzer = new SemanticAnalyzer();
    const semanticRes = this.semanticAnalyzer.analyze(ast);
    const semErrors = semanticRes.errors;
    
    this.updatePipelineStatus('pipe-semantic', semErrors.length > 0 ? 'error' : 'completed');

    if (semErrors.length > 0) {
      let isFatal = false;
      semErrors.forEach(err => {
        const type = err.message.toLowerCase().includes('error') ? 'error' : 'warning';
        if (type === 'error') isFatal = true;
        this.logDiagnostic(`Semantic: ${err.message} (Line ${err.line})`, type);
      });
      
      if (isFatal) {
        this.logConsole("Semantic Analysis failed with critical errors.", 'error');
        this.displaySymbolTable(semanticRes.symbols, semanticRes.scopes, null);
        this.switchConsoleTab('logs');
        return;
      } else {
        this.logConsole("Semantic Analysis passed with C warnings.", 'warning');
      }
    } else {
      this.logConsole("Semantic analysis verified. Scopes and typings bind cleanly.", 'success');
    }

    // 4. Optimization
    const optimizationRes = this.optimizer.optimize(ast);
    const optAst = optimizationRes.ast;
    
    this.updatePipelineStatus('pipe-optimizer', 'completed');
    this.displayOptimizations(ast, optAst, optimizationRes.logs);

    // 5. CodeGen
    const unoptTac = this.tacGenerator.generate(ast);
    const optTacGenerator = new TACGenerator();
    const optTac = optTacGenerator.generate(optAst);

    this.updatePipelineStatus('pipe-codegen', 'completed');
    this.displayTAC(unoptTac);
    this.displayTACOptimizedComparison(unoptTac, optTac);

    // 6. AST Execution (Interpreter)
    this.logConsole("Launching runtime execution engine...", 'info');
    const executionRes = this.interpreter.execute(optAst);
    this.updatePipelineStatus('pipe-execution', executionRes.errors.length > 0 ? 'error' : 'completed');
    
    this.displaySymbolTable(semanticRes.symbols, semanticRes.scopes, executionRes.variables);

    if (executionRes.errors.length > 0) {
      this.logConsole(`Execution failed: ${executionRes.errors[0]}`, 'error');
      this.switchConsoleTab('logs');
    } else {
      this.logConsole("Execution complete. Output captured successfully.", 'success');
      // Capture prints
      executionRes.stdout.forEach(line => {
        this.logConsole(`[Program Output] ${line}`, 'success');
      });
    }

    this.logConsole("Compilation and execution completed successfully!", 'success');
    this.switchTab('tab-pipeline');
  }

  // --- STEP-BY-STEP ---
  startOrNextStep() {
    if (!this.stepMode) {
      this.resetCompiler();
      this.stepMode = true;
      this.btnRun.disabled = true;
      this.btnStep.textContent = 'Next Step';
      this.editorStatus.textContent = 'Stepping';
      
      const sourceCode = this.codeInput.value;
      this.lexer = new Lexer(sourceCode);
      
      const res = this.lexer.tokenize();
      this.stepData.tokens = res.tokens;
      this.stepData.errors = res.errors;
      
      this.stepStage = 'LEXING';
      this.stepIndex = 0;
      this.logConsole("Entering Step compile mode. Beginning C Lexical Analysis...", 'info');
      this.switchTab('tab-lexer');
      this.updatePipelineStatus('pipe-lexer', 'active');
    }

    this.executeStep();
  }

  executeStep() {
    switch (this.stepStage) {
      case 'LEXING':
        this.stepLexer();
        break;
      case 'PARSING':
        this.stepParser();
        break;
      case 'SEMANTICS':
        this.stepSemantics();
        break;
      case 'OPTIMIZING':
        this.stepOptimizer();
        break;
      case 'CODEGEN':
        this.stepCodeGen();
        break;
      case 'EXECUTION':
        this.stepExecution();
        break;
      case 'FINISHED':
        this.logConsole("Step-by-step compilation and execution finished!", 'success');
        this.endStepMode();
        break;
    }
  }

  stepLexer() {
    const tokens = this.stepData.tokens;
    if (this.stepIndex < tokens.length - 1) {
      const tok = tokens[this.stepIndex];
      this.highlightSourceLine(tok.line);
      this.appendTokenToTable(this.stepIndex, tok);
      this.logConsole(`Matched Token ${this.stepIndex}: [${tok.type}] value: "${tok.value}"`, 'info');
      this.stepIndex++;
    } else {
      this.clearLineHighlight();
      
      if (this.stepData.errors.length > 0) {
        this.stepData.errors.forEach(err => {
          this.logDiagnostic(`Lexical error at line ${err.line}, col ${err.col}: ${err.message}`, 'error');
        });
        this.logConsole("Lexical errors found. Stepping halted.", 'error');
        this.updatePipelineStatus('pipe-lexer', 'error');
        this.endStepMode();
        this.switchConsoleTab('logs');
        return;
      }
      
      this.updatePipelineStatus('pipe-lexer', 'completed');
      this.logConsole("Lexical analysis complete. Moving to Syntactic Analysis...", 'success');
      
      this.parser = new Parser(tokens);
      const res = this.parser.parse();
      if (res.errors.length > 0) {
        res.errors.forEach(err => {
          this.logDiagnostic(`Syntax error at line ${err.line}, col ${err.col}: ${err.message}`, 'error');
        });
        this.logConsole("Syntax errors found. Stepping halted.", 'error');
        this.updatePipelineStatus('pipe-parser', 'error');
        this.endStepMode();
        this.switchConsoleTab('logs');
        return;
      }
      
      this.stepData.astNodes = this.flattenAST(res.ast);
      this.stepData.astNodeIndex = 0;
      this.stepStage = 'PARSING';
      this.stepIndex = 0;
      this.switchTab('tab-parser');
      this.updatePipelineStatus('pipe-parser', 'active');
      this.logConsole("Syntactic Analysis: Structuring AST nodes...", 'info');
    }
  }

  stepParser() {
    const nodes = this.stepData.astNodes;
    if (this.stepData.astNodeIndex < nodes.length) {
      const node = nodes[this.stepData.astNodeIndex];
      this.stepData.astNodeIndex++;
      
      const partialAST = this.sliceAST(this.parser.parse().ast, this.stepData.astNodeIndex);
      this.astRenderer.render(partialAST, (n) => n.line === node.line && n.type === node.type);
      
      this.highlightSourceLine(node.line);
      this.logConsole(`Parsed syntax node: <${node.type}> on line ${node.line}`, 'info');
    } else {
      this.clearLineHighlight();
      this.updatePipelineStatus('pipe-parser', 'completed');
      this.logConsole("Syntactic Analysis complete. Initializing Semantic checker...", 'success');
      
      const ast = this.parser.parse().ast;
      this.semanticAnalyzer = new SemanticAnalyzer();
      const res = this.semanticAnalyzer.analyze(ast);
      this.stepData.symbols = res.symbols;
      this.stepData.symbolIndex = 0;
      
      this.stepStage = 'SEMANTICS';
      this.switchTab('tab-symbols');
      this.updatePipelineStatus('pipe-semantic', 'active');
      this.displayScopesHistory(res.scopes);
    }
  }

  stepSemantics() {
    const symbols = this.stepData.symbols;
    if (this.stepData.symbolIndex < symbols.length) {
      const sym = symbols[this.stepData.symbolIndex];
      this.appendSymbolToTable(sym);
      this.highlightSourceLine(sym.line);
      this.logConsole(`Registered symbol: [${sym.name}] of type ${sym.type} in scope level ${sym.scopeDepth}`, 'info');
      this.stepData.symbolIndex++;
    } else {
      this.clearLineHighlight();
      
      const semRes = this.semanticAnalyzer.analyze(this.parser.parse().ast);
      if (semRes.errors.some(err => err.message.toLowerCase().includes('error'))) {
        semRes.errors.forEach(err => {
          this.logDiagnostic(`Semantic Error: ${err.message}`, 'error');
        });
        this.logConsole("Semantic Errors found. Stepping halted.", 'error');
        this.updatePipelineStatus('pipe-semantic', 'error');
        this.endStepMode();
        this.switchConsoleTab('logs');
        return;
      }
      
      this.updatePipelineStatus('pipe-semantic', 'completed');
      this.logConsole("Semantic verification complete. Transitioning to C Code Optimizer...", 'success');
      
      const ast = this.parser.parse().ast;
      const res = this.optimizer.optimize(ast);
      this.stepData.optLogs = res.logs;
      this.stepData.optIndex = 0;
      
      this.stepStage = 'OPTIMIZING';
      this.switchTab('tab-optimizer');
      this.updatePipelineStatus('pipe-optimizer', 'active');
      
      const unoptTac = this.tacGenerator.generate(ast);
      this.displayTACOptimizedComparison(unoptTac, []);
      this.displayOptimizations(ast, res.ast, []);
      
      if (res.logs.length === 0) {
        this.logConsole("No C optimizations triggered for this structure.", 'warning');
      }
    }
  }

  stepOptimizer() {
    const logs = this.stepData.optLogs;
    if (this.stepData.optIndex < logs.length) {
      const log = logs[this.stepData.optIndex];
      this.appendOptimizationLog(log);
      
      const match = log.match(/Line (\d+):/);
      if (match) {
        this.highlightSourceLine(Number(match[1]));
      }
      
      this.logConsole(`Optimizer action: ${log}`, 'info');
      this.stepData.optIndex++;
    } else {
      this.clearLineHighlight();
      this.updatePipelineStatus('pipe-optimizer', 'completed');
      
      const ast = this.parser.parse().ast;
      const optRes = this.optimizer.optimize(ast);
      const unoptTac = this.tacGenerator.generate(ast);
      const optTacGenerator = new TACGenerator();
      const optTac = optTacGenerator.generate(optRes.ast);
      
      this.displayOptimizations(ast, optRes.ast, optRes.logs);
      this.displayTACOptimizedComparison(unoptTac, optTac);
      
      this.logConsole("C Optimization complete. Launching Intermediate Code Generation (CodeGen)...", 'success');
      
      this.stepData.tacInstructions = unoptTac;
      this.stepData.tacIndex = 0;
      this.stepStage = 'CODEGEN';
      this.switchTab('tab-tac');
      this.updatePipelineStatus('pipe-codegen', 'active');
      this.clearTACDisplay();
    }
  }

  stepCodeGen() {
    const instructions = this.stepData.tacInstructions;
    if (this.stepData.tacIndex < instructions.length) {
      const inst = instructions[this.stepData.tacIndex];
      this.appendTACToDisplay(this.stepData.tacIndex, inst);
      this.highlightSourceLine(inst.line);
      this.logConsole(`Emitted TAC instruction: ${inst.toString()}`, 'info');
      this.stepData.tacIndex++;
    } else {
      this.clearLineHighlight();
      this.updatePipelineStatus('pipe-codegen', 'completed');
      
      // Prepare Execution
      this.logConsole("Intermediate Code generated. Launching Execution Step...", 'success');
      
      const ast = this.parser.parse().ast;
      const optRes = this.optimizer.optimize(ast);
      const executionRes = this.interpreter.execute(optRes.ast);
      
      this.stepData.stdoutLines = executionRes.stdout;
      this.stepData.stdoutIndex = 0;
      this.stepData.executionVariables = executionRes.variables;
      
      this.stepStage = 'EXECUTION';
      this.switchTab('tab-pipeline');
      this.updatePipelineStatus('pipe-execution', 'active');
    }
  }

  stepExecution() {
    const lines = this.stepData.stdoutLines;
    if (this.stepData.stdoutIndex < lines.length) {
      const line = lines[this.stepData.stdoutIndex];
      this.logConsole(`[Program Output] ${line}`, 'success');
      this.stepData.stdoutIndex++;
    } else {
      this.updatePipelineStatus('pipe-execution', 'completed');
      
      // Update symbols table with final live values
      const semRes = this.semanticAnalyzer.analyze(this.parser.parse().ast);
      this.displaySymbolTable(semRes.symbols, semRes.scopes, this.stepData.executionVariables);
      
      this.logConsole("Program execution finished.", 'success');
      this.stepStage = 'FINISHED';
      this.btnStep.textContent = 'Finish';
    }
  }

  endStepMode() {
    this.stepMode = false;
    this.btnRun.disabled = false;
    this.btnStep.textContent = 'Step Through';
    this.editorStatus.textContent = 'Ready';
  }

  // --- DISPLAY HELPERS ---
  displayTokens(tokens) {
    this.tokenTableBody.innerHTML = '';
    tokens.forEach((tok, index) => {
      if (tok.type === TokenType.EOF) return;
      this.appendTokenToTable(index, tok);
    });
  }

  appendTokenToTable(index, tok) {
    const row = document.createElement('tr');
    
    let badgeClass = 'badge-syntax';
    if (tok.type === TokenType.KEYWORD) badgeClass = 'badge-keyword';
    if (tok.type === TokenType.IDENTIFIER) badgeClass = 'badge-identifier';
    if (tok.type === TokenType.NUMBER) badgeClass = 'badge-number';
    if (tok.type === TokenType.OPERATOR || tok.type === TokenType.COMPARISON || tok.type === TokenType.LOGICAL || tok.type === TokenType.ASSIGN) badgeClass = 'badge-operator';
    if (tok.type === TokenType.ERROR) badgeClass = 'badge-error';

    row.innerHTML = `
      <td>#${index}</td>
      <td><span class="token-badge ${badgeClass}">${tok.type}</span></td>
      <td style="font-family: var(--font-mono); font-weight: bold;">${tok.value}</td>
      <td>${tok.line}</td>
      <td>${tok.col}</td>
      <td style="color: var(--text-muted); font-size: 0.8rem;">${tok.start}-${tok.end}</td>
    `;

    row.addEventListener('mouseenter', () => {
      this.highlightSourceLine(tok.line);
      row.classList.add('active-token');
    });
    row.addEventListener('mouseleave', () => {
      this.clearLineHighlight();
      row.classList.remove('active-token');
    });

    this.tokenTableBody.appendChild(row);
    this.tokenTableBody.parentElement.parentElement.scrollTop = this.tokenTableBody.parentElement.parentElement.scrollHeight;
  }

  displaySymbolTable(symbols, scopes, valuesMap = null) {
    this.symbolsTableBody.innerHTML = '';
    this.displayScopesHistory(scopes);

    if (symbols.length === 0) {
      this.symbolsTableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 20px;">No symbols declared.</td></tr>`;
      return;
    }

    symbols.forEach(sym => {
      this.appendSymbolToTable(sym, valuesMap);
    });
  }

  displayScopesHistory(scopes) {
    this.scopesList.innerHTML = '';
    scopes.forEach((scope, i) => {
      const badge = document.createElement('div');
      badge.className = `scope-badge ${i === 0 ? 'active' : ''}`;
      badge.innerHTML = `<span class="scope-depth">${scope.depth}</span> Scope level ${scope.depth}`;
      this.scopesList.appendChild(badge);
    });
  }

  appendSymbolToTable(sym, valuesMap = null) {
    if (this.symbolsTableBody.innerHTML.includes('No symbols found')) {
      this.symbolsTableBody.innerHTML = '';
    }

    const row = document.createElement('tr');
    let badgeClass = sym.type === 'int' ? 'badge-number' : (sym.type === 'float' ? 'badge-identifier' : 'badge-keyword');
    
    let displayVal = 'undefined';
    if (valuesMap && valuesMap.has(sym.name)) {
      displayVal = String(valuesMap.get(sym.name));
    }

    row.innerHTML = `
      <td><span class="scope-depth" style="display:inline-flex;">${sym.scopeDepth}</span></td>
      <td style="font-family: var(--font-mono); font-weight: bold; color: var(--neon-cyan);">${sym.name}</td>
      <td><span class="token-badge ${badgeClass}">${sym.type}${sym.isFunction ? ' ()' : ''}</span></td>
      <td>Line ${sym.line}</td>
      <td style="font-family: var(--font-mono); color: var(--text-main); font-weight: 500;">${displayVal}</td>
    `;
    this.symbolsTableBody.appendChild(row);
  }

  clearTACDisplay() {
    this.tacDisplay.innerHTML = '';
  }

  displayTAC(instructions) {
    this.clearTACDisplay();
    if (instructions.length === 0) {
      this.tacDisplay.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 40px; font-family: var(--font-sans);">Empty Intermediate Code.</div>`;
      return;
    }

    instructions.forEach((inst, index) => {
      this.appendTACToDisplay(index, inst);
    });
  }

  appendTACToDisplay(index, inst) {
    const lineDiv = document.createElement('div');
    lineDiv.className = 'tac-line';
    
    let text = inst.toString();
    
    if (inst.op === 'label') {
      text = `<span class="tac-label">${inst.result}:</span>`;
    } else if (inst.op === 'goto') {
      text = `<span class="tac-op">goto</span> <span class="tac-label">${inst.arg1}</span>`;
    } else if (inst.op === 'ifFalse') {
      text = `<span class="tac-op">ifFalse</span> <span class="tac-reg">${inst.arg1}</span> <span class="tac-op">goto</span> <span class="tac-label">${inst.result}</span>`;
    } else if (inst.op === 'print') {
      text = `<span class="tac-print">print</span> <span class="tac-reg">${inst.arg1}</span>`;
    } else if (inst.op === 'return') {
      text = `<span class="tac-print">return</span>` + (inst.arg1 !== null ? ` <span class="tac-reg">${inst.arg1}</span>` : '');
    } else {
      text = text.replace(/^(t\d+|[a-zA-Z_]\w*)/, '<span class="tac-reg">$1</span>');
      text = text.replace(/=\s*(t\d+|[a-zA-Z_]\w*|\d+(?:\.\d+)?|true|false)/, '= <span class="tac-val">$1</span>');
      text = text.replace(/([+\-*/%]|==|!=|&lt;|&gt;)/g, '<span class="tac-op">$1</span>');
    }

    lineDiv.innerHTML = `
      <span class="tac-line-num">${index}</span>
      <span class="tac-instruction">${text}</span>
    `;

    lineDiv.addEventListener('click', () => {
      this.highlightSourceLine(inst.line);
      document.querySelectorAll('.tac-line').forEach(l => l.classList.remove('active-tac'));
      lineDiv.classList.add('active-tac');
    });

    this.tacDisplay.appendChild(lineDiv);
  }

  displayOptimizations(origAst, optAst, logs) {
    const origNodes = this.flattenAST(origAst).length;
    const optNodes = this.flattenAST(optAst).length;
    const pct = origNodes > 0 ? Math.round(((origNodes - optNodes) / origNodes) * 100) : 0;

    this.optMetricOrig.textContent = `${origNodes} nodes`;
    this.optMetricOpt.textContent = `${optNodes} nodes`;
    this.optMetricReduction.textContent = `${pct}%`;
    this.optMetricReduction.style.color = pct > 0 ? 'var(--neon-green)' : 'var(--text-muted)';

    this.optLogsDisplay.innerHTML = '';
    if (logs.length === 0) {
      this.optLogsDisplay.innerHTML = `<div class="log-item" style="color: var(--text-muted);">No optimizations triggered. AST structure is fully optimal.</div>`;
    } else {
      logs.forEach(log => this.appendOptimizationLog(log));
    }
  }

  appendOptimizationLog(log) {
    const item = document.createElement('div');
    item.className = 'log-item';
    item.textContent = log;
    this.optLogsDisplay.appendChild(item);
    this.optLogsDisplay.scrollTop = this.optLogsDisplay.scrollHeight;
  }

  displayTACOptimizedComparison(unoptTac, optTac) {
    this.optDisplayOrig.innerHTML = unoptTac.map((inst, idx) => {
      return `<div class="compare-line">${idx}: ${this.escapeHTML(inst.toString())}</div>`;
    }).join('') || '<div style="color: var(--text-muted);">No unoptimized code compiled.</div>';

    let optHTML = '';
    if (optTac.length === 0) {
      optHTML = '<div style="color: var(--text-muted);">Optimizing...</div>';
    } else {
      const unoptStrings = unoptTac.map(i => i.toString());
      optHTML = optTac.map((inst, idx) => {
        const text = inst.toString();
        let diffClass = '';
        if (!unoptStrings.includes(text)) {
          diffClass = 'added';
        }
        return `<div class="compare-line ${diffClass}">${idx}: ${this.escapeHTML(text)}</div>`;
      }).join('');
    }
    
    this.optDisplayOpt.innerHTML = optHTML;
  }

  updatePipelineStatus(nodeId, status) {
    const node = document.getElementById(nodeId);
    if (!node) return;
    
    node.classList.remove('active', 'completed', 'error');
    if (status === 'active') node.classList.add('active');
    if (status === 'completed') node.classList.add('completed');
    if (status === 'error') node.classList.add('error');
  }

  resetCompiler() {
    this.endStepMode();
    this.clearConsole();
    this.clearLineHighlight();
    
    this.tokenTableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 40px;">No compilation results yet.</td></tr>`;
    this.symbolsTableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 40px;">No symbols found.</td></tr>`;
    this.scopesList.innerHTML = `<div style="color: var(--text-muted);">No scopes mapped.</div>`;
    this.tacDisplay.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 40px; font-family: var(--font-sans);">Three Address Code (TAC) will appear here.</div>`;
    
    this.optMetricOrig.textContent = '0 nodes';
    this.optMetricOpt.textContent = '0 nodes';
    this.optMetricReduction.textContent = '0%';
    this.optDisplayOrig.innerHTML = '<div style="color: var(--text-muted);">Compile code to see comparison.</div>';
    this.optDisplayOpt.innerHTML = '<div style="color: var(--text-muted);">Compile code to see comparison.</div>';
    this.optLogsDisplay.innerHTML = '<div class="log-item">No optimizations run yet.</div>';

    const pipeNodes = ['pipe-lexer', 'pipe-parser', 'pipe-semantic', 'pipe-optimizer', 'pipe-codegen', 'pipe-execution'];
    pipeNodes.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.className = 'pipeline-node';
    });

    this.astRenderer.g.innerHTML = '';
    
    this.lexer = null;
    this.parser = null;
    this.semanticAnalyzer = null;
    
    this.logConsole("CoreCompiler workspace reset. Input code is ready.", 'info');
  }

  // --- AST TRANSVERSAL HELPERS ---
  flattenAST(node, list = []) {
    if (!node) return list;
    
    list.push(node);
    
    if (node.statements) {
      node.statements.forEach(s => this.flattenAST(s, list));
    }
    if (node.expr) {
      this.flattenAST(node.expr, list);
    }
    if (node.condition) {
      this.flattenAST(node.condition, list);
    }
    if (node.thenBranch) {
      this.flattenAST(node.thenBranch, list);
    }
    if (node.elseBranch) {
      this.flattenAST(node.elseBranch, list);
    }
    if (node.body) {
      this.flattenAST(node.body, list);
    }
    if (node.left) {
      this.flattenAST(node.left, list);
    }
    if (node.right) {
      this.flattenAST(node.right, list);
    }
    
    return list;
  }

  sliceAST(node, maxNodes) {
    let count = 0;
    
    const copySubtree = (n) => {
      if (!n || count >= maxNodes) return null;
      count++;
      
      const copy = Object.assign(Object.create(Object.getPrototypeOf(n)), n);
      
      if (n.statements) {
        copy.statements = n.statements.map(s => copySubtree(s)).filter(Boolean);
      }
      if (n.expr) {
        copy.expr = copySubtree(n.expr);
      }
      if (n.condition) {
        copy.condition = copySubtree(n.condition);
      }
      if (n.thenBranch) {
        copy.thenBranch = copySubtree(n.thenBranch);
      }
      if (n.elseBranch) {
        copy.elseBranch = copySubtree(n.elseBranch);
      }
      if (n.body) {
        copy.body = copySubtree(n.body);
      }
      if (n.left) {
        copy.left = copySubtree(n.left);
      }
      if (n.right) {
        copy.right = copySubtree(n.right);
      }
      
      return copy;
    };
    
    return copySubtree(node);
  }

  escapeHTML(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.appController = new AppController();
});
