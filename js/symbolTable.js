/**
 * Symbol Table and Semantic Analyzer for Mini-C.
 * Manages scoping environments, type checking for int/float/void, and return statements validation.
 */

export class Symbol {
  constructor(name, type, line, col, scopeDepth, isFunction = false) {
    this.name = name;
    this.type = type;        // 'int', 'float', 'void', 'bool', or 'UNKNOWN'
    this.line = line;
    this.col = col;
    this.scopeDepth = scopeDepth;
    this.isFunction = isFunction;
    this.value = undefined;  // Visual dry-run simulation value
  }
}

export class Scope {
  constructor(parent = null, depth = 0) {
    this.symbols = new Map();
    this.parent = parent;
    this.depth = depth;
    this.children = [];
    if (parent) {
      parent.children.push(this);
    }
  }

  define(name, symbol) {
    this.symbols.set(name, symbol);
  }

  lookup(name) {
    if (this.symbols.has(name)) {
      return this.symbols.get(name);
    }
    if (this.parent) {
      return this.parent.lookup(name);
    }
    return null;
  }

  lookupLocal(name) {
    return this.symbols.get(name) || null;
  }
}

export class SemanticAnalyzer {
  constructor() {
    this.globalScope = new Scope(null, 0);
    this.currentScope = this.globalScope;
    this.errors = [];
    this.allSymbols = [];
    this.scopeHistory = [];
    this.currentReturnType = null; // Context tracking for return checks
  }

  analyze(ast) {
    this.globalScope = new Scope(null, 0);
    this.currentScope = this.globalScope;
    this.errors = [];
    this.allSymbols = [];
    this.scopeHistory = [this.globalScope];
    this.currentReturnType = null;

    this.visit(ast);

    return {
      errors: this.errors,
      symbols: this.allSymbols,
      scopes: this.scopeHistory
    };
  }

  error(node, message) {
    const err = {
      message,
      line: node.line,
      col: node.col,
      start: node.start,
      end: node.end
    };
    this.errors.push(err);
  }

  visit(node) {
    if (!node) return 'void';

    switch (node.type) {
      case 'Program':
        for (const stmt of node.statements) {
          this.visit(stmt);
        }
        return 'void';

      case 'FunctionDeclaration': {
        const name = node.name;
        const returnType = node.returnType;
        
        // Define function in outer (global) scope
        if (this.currentScope.lookupLocal(name)) {
          this.error(node, `Redeclaration error: function '${name}' has already been declared.`);
        } else {
          const sym = new Symbol(name, returnType, node.line, node.col, this.currentScope.depth, true);
          this.currentScope.define(name, sym);
          this.allSymbols.push(sym);
        }

        // Enter function block scope (outer boundary of body)
        const outerScope = this.currentScope;
        this.currentScope = new Scope(outerScope, outerScope.depth + 1);
        this.scopeHistory.push(this.currentScope);

        // Define parameters inside the function scope
        if (node.params) {
          for (const param of node.params) {
            const paramSym = new Symbol(param.name, param.type, node.line, node.col, this.currentScope.depth);
            this.currentScope.define(param.name, paramSym);
            this.allSymbols.push(paramSym);
          }
        }

        // Set return context for validation inside body statements
        const previousReturnType = this.currentReturnType;
        this.currentReturnType = returnType;

        // Visit function body statements directly (body is Block)
        if (node.body && node.body.statements) {
          for (const stmt of node.body.statements) {
            this.visit(stmt);
          }
        }

        // Restore context
        this.currentReturnType = previousReturnType;
        this.currentScope = outerScope;
        return returnType;
      }

      case 'VarDeclaration': {
        let valType = 'void';
        if (node.expr) {
          valType = this.visit(node.expr);
        }
        
        const declaredType = node.varType;
        const name = node.name;

        if (this.currentScope.lookupLocal(name)) {
          this.error(node, `Redeclaration error: variable '${name}' is already defined in this scope.`);
        } else {
          const sym = new Symbol(name, declaredType, node.line, node.col, this.currentScope.depth);
          this.currentScope.define(name, sym);
          this.allSymbols.push(sym);

          // Type truncation warnings
          if (declaredType === 'int' && valType === 'float') {
            this.error(node, `Type mismatch warning: Implicit truncation of float value to int variable '${name}'.`);
          } else if (declaredType === 'float' && valType === 'int') {
            // Implicit promotion is standard, but visually nice to log or check
          }
        }
        return 'void';
      }

      case 'AssignStatement': {
        const valType = this.visit(node.expr);
        const name = node.name;
        const sym = this.currentScope.lookup(name);

        if (!sym) {
          this.error(node, `Semantic error: Variable '${name}' is used before declaration.`);
        } else {
          if (sym.isFunction) {
            this.error(node, `Semantic error: Cannot assign value to function name '${name}'.`);
          } else if (sym.type === 'int' && valType === 'float') {
            this.error(node, `Type mismatch warning: Implicit truncation of float value assigned to int variable '${name}'.`);
          }
        }
        return 'void';
      }

      case 'IfStatement': {
        const condType = this.visit(node.condition);
        if (condType === 'void') {
          this.error(node.condition, `Condition error: 'if' condition cannot be void.`);
        }
        this.visit(node.thenBranch);
        if (node.elseBranch) {
          this.visit(node.elseBranch);
        }
        return 'void';
      }

      case 'WhileStatement': {
        const condType = this.visit(node.condition);
        if (condType === 'void') {
          this.error(node.condition, `Condition error: 'while' condition cannot be void.`);
        }
        this.visit(node.body);
        return 'void';
      }

      case 'PrintStatement':
        this.visit(node.expr);
        return 'void';

      case 'ReturnStatement': {
        let exprType = 'void';
        if (node.expr) {
          exprType = this.visit(node.expr);
        }

        if (this.currentReturnType) {
          if (this.currentReturnType === 'void' && exprType !== 'void') {
            this.error(node, `Return mismatch warning: void function returns value of type ${exprType}.`);
          } else if (this.currentReturnType !== 'void' && exprType === 'void') {
            this.error(node, `Return mismatch error: non-void function of type ${this.currentReturnType} returns nothing.`);
          } else if (this.currentReturnType === 'int' && exprType === 'float') {
            this.error(node, `Return mismatch warning: Implicit truncation of float return expression to int function type.`);
          }
        } else {
          // Inside global scope, return is generally an error in standard C but allowed in scripting
          this.error(node, `Semantic error: Return statement outside function body.`);
        }
        return 'void';
      }

      case 'Block': {
        const outerScope = this.currentScope;
        this.currentScope = new Scope(outerScope, outerScope.depth + 1);
        this.scopeHistory.push(this.currentScope);

        for (const stmt of node.statements) {
          this.visit(stmt);
        }

        this.currentScope = outerScope;
        return 'void';
      }

      case 'BinaryExpression': {
        const leftType = this.visit(node.left);
        const rightType = this.visit(node.right);
        const op = node.operator;

        if (['&&', '||'].includes(op)) {
          return 'int'; // standard boolean type in C is int
        }

        if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
          return 'int'; // C comparisons return int (0 or 1)
        }

        // Arithmetic
        if (leftType === 'float' || rightType === 'float') {
          return 'float'; // promote to float if either is float
        }
        return 'int';
      }

      case 'UnaryExpression': {
        const innerType = this.visit(node.expr);
        const op = node.operator;

        if (op === '!') {
          return 'int'; // returns 0 or 1
        }
        return innerType; // neg preserves int/float type
      }

      case 'Literal':
        // Determine int vs float based on decimal dot presence
        const strVal = String(node.value);
        if (strVal.includes('.')) {
          return 'float';
        }
        return 'int';

      case 'Identifier': {
        const sym = this.currentScope.lookup(node.name);
        if (!sym) {
          this.error(node, `Semantic error: variable '${node.name}' is not defined.`);
          return 'UNKNOWN';
        }
        return sym.type;
      }

      default:
        return 'UNKNOWN';
    }
  }
}
