/**
 * AST Optimizer for Mini-C.
 * Performs high-level optimizations including C-style Constant Folding, Algebraic Simplification,
 * and Dead Code Elimination (including unreachable code after return statements).
 */
import { 
  LiteralNode, 
  ProgramNode, 
  BlockNode, 
  FunctionDeclNode,
  VarDeclNode, 
  AssignStmtNode, 
  PrintStmtNode, 
  IfStmtNode, 
  WhileStmtNode, 
  ReturnStmtNode,
  BinaryExprNode, 
  UnaryExprNode 
} from './parser.js';

export class ASTOptimizer {
  constructor() {
    this.hasChanges = false;
    this.logs = [];
  }

  optimize(ast) {
    this.hasChanges = false;
    this.logs = [];
    
    let currentAst = ast;
    let iterations = 0;
    const maxIterations = 10;

    do {
      this.hasChanges = false;
      currentAst = this.visit(currentAst);
      iterations++;
    } while (this.hasChanges && iterations < maxIterations);

    return {
      ast: currentAst,
      logs: this.logs
    };
  }

  logOptimization(line, description) {
    this.logs.push(`Line ${line}: ${description}`);
  }

  visit(node) {
    if (!node) return null;

    switch (node.type) {
      case 'Program': {
        const optimizedStmts = [];
        for (const stmt of node.statements) {
          const optimized = this.visit(stmt);
          if (optimized) {
            optimizedStmts.push(optimized);
          } else {
            this.hasChanges = true;
          }
        }
        return new ProgramNode(optimizedStmts, node.startToken, node.endToken);
      }

      case 'FunctionDeclaration': {
        const body = this.visit(node.body);
        if (body !== node.body) {
          this.hasChanges = true;
        }
        return new FunctionDeclNode(node.returnType, node.name, node.params, body, node.startToken, node.endToken);
      }

      case 'Block': {
        const optimizedStmts = [];
        let hitReturn = false;
        
        for (const stmt of node.statements) {
          if (hitReturn) {
            this.hasChanges = true;
            this.logOptimization(stmt.line, `Dead code elimination: removed unreachable statement after return.`);
            continue; // Skip appending unreachable statement
          }
          
          const optimized = this.visit(stmt);
          if (optimized) {
            optimizedStmts.push(optimized);
            if (optimized.type === 'ReturnStatement') {
              hitReturn = true;
            }
          } else {
            this.hasChanges = true;
          }
        }
        return new BlockNode(optimizedStmts, node.startToken, node.endToken);
      }

      case 'VarDeclaration': {
        const expr = this.visit(node.expr);
        if (expr !== node.expr) {
          this.hasChanges = true;
        }
        return new VarDeclNode(node.varType, node.name, expr, node.startToken, node.endToken);
      }

      case 'AssignStatement': {
        const expr = this.visit(node.expr);
        if (expr !== node.expr) {
          this.hasChanges = true;
        }
        return new AssignStmtNode(node.name, expr, node.startToken, node.endToken);
      }

      case 'PrintStatement': {
        const expr = this.visit(node.expr);
        if (expr !== node.expr) {
          this.hasChanges = true;
        }
        return new PrintStmtNode(expr, node.startToken, node.endToken);
      }

      case 'ReturnStatement': {
        const expr = this.visit(node.expr);
        if (expr !== node.expr) {
          this.hasChanges = true;
        }
        return new ReturnStmtNode(expr, node.startToken, node.endToken);
      }

      case 'IfStatement': {
        const cond = this.visit(node.condition);
        const thenBranch = this.visit(node.thenBranch);
        const elseBranch = this.visit(node.elseBranch);

        // Constant Folding: in C, 0 is false, other numbers are true
        if (cond.type === 'Literal' && cond.literalType === 'NUMBER') {
          this.hasChanges = true;
          const isTrue = cond.value !== 0;
          if (isTrue) {
            this.logOptimization(node.line, `Constant folding for 'if (${cond.value})': kept then-branch directly.`);
            return thenBranch;
          } else {
            this.logOptimization(node.line, `Constant folding for 'if (0)': removed then-branch, kept else-branch.`);
            return elseBranch; // returns null if no else branch
          }
        }

        if (cond !== node.condition || thenBranch !== node.thenBranch || elseBranch !== node.elseBranch) {
          this.hasChanges = true;
        }
        return new IfStmtNode(cond, thenBranch, elseBranch, node.startToken, node.endToken);
      }

      case 'WhileStatement': {
        const cond = this.visit(node.condition);
        const body = this.visit(node.body);

        // Dead Code Elimination: while (0) is never executed
        if (cond.type === 'Literal' && cond.literalType === 'NUMBER' && cond.value === 0) {
          this.hasChanges = true;
          this.logOptimization(node.line, `Dead code elimination: eliminated 'while (0)' loop entirely.`);
          return null;
        }

        if (cond !== node.condition || body !== node.body) {
          this.hasChanges = true;
        }
        return new WhileStmtNode(cond, body, node.startToken, node.endToken);
      }

      case 'BinaryExpression': {
        const left = this.visit(node.left);
        const right = this.visit(node.right);
        const op = node.operator;

        // 1. Constant Folding
        if (left.type === 'Literal' && right.type === 'Literal') {
          let foldedValue = null;

          switch (op) {
            case '+': foldedValue = left.value + right.value; break;
            case '-': foldedValue = left.value - right.value; break;
            case '*': foldedValue = left.value * right.value; break;
            case '/': foldedValue = left.value / right.value; break;
            case '%': foldedValue = left.value % right.value; break;
            case '<': foldedValue = left.value < right.value ? 1 : 0; break;
            case '>': foldedValue = left.value > right.value ? 1 : 0; break;
            case '<=': foldedValue = left.value <= right.value ? 1 : 0; break;
            case '>=': foldedValue = left.value >= right.value ? 1 : 0; break;
            case '==': foldedValue = left.value === right.value ? 1 : 0; break;
            case '!=': foldedValue = left.value !== right.value ? 1 : 0; break;
            case '&&': foldedValue = (left.value !== 0 && right.value !== 0) ? 1 : 0; break;
            case '||': foldedValue = (left.value !== 0 || right.value !== 0) ? 1 : 0; break;
          }

          if (foldedValue !== null) {
            this.hasChanges = true;
            this.logOptimization(node.line, `Folded constant expression: '${left.value} ${op} ${right.value}' -> '${foldedValue}'`);
            return new LiteralNode(foldedValue, 'NUMBER', node.startToken, node.endToken);
          }
        }

        // 2. Algebraic Simplifications
        if (op === '+') {
          if (left.type === 'Literal' && left.value === 0) {
            this.hasChanges = true;
            this.logOptimization(node.line, `Algebraic simplification: '0 + Expr' -> 'Expr'`);
            return right;
          }
          if (right.type === 'Literal' && right.value === 0) {
            this.hasChanges = true;
            this.logOptimization(node.line, `Algebraic simplification: 'Expr + 0' -> 'Expr'`);
            return left;
          }
        }

        if (op === '-') {
          if (right.type === 'Literal' && right.value === 0) {
            this.hasChanges = true;
            this.logOptimization(node.line, `Algebraic simplification: 'Expr - 0' -> 'Expr'`);
            return left;
          }
        }

        if (op === '*') {
          if (left.type === 'Literal' && left.value === 1) {
            this.hasChanges = true;
            this.logOptimization(node.line, `Algebraic simplification: '1 * Expr' -> 'Expr'`);
            return right;
          }
          if (right.type === 'Literal' && right.value === 1) {
            this.hasChanges = true;
            this.logOptimization(node.line, `Algebraic simplification: 'Expr * 1' -> 'Expr'`);
            return left;
          }
          if (left.type === 'Literal' && left.value === 0) {
            this.hasChanges = true;
            this.logOptimization(node.line, `Algebraic simplification: '0 * Expr' -> '0'`);
            return new LiteralNode(0, 'NUMBER', node.startToken, node.endToken);
          }
          if (right.type === 'Literal' && right.value === 0) {
            this.hasChanges = true;
            this.logOptimization(node.line, `Algebraic simplification: 'Expr * 0' -> '0'`);
            return new LiteralNode(0, 'NUMBER', node.startToken, node.endToken);
          }
        }

        if (left !== node.left || right !== node.right) {
          this.hasChanges = true;
        }
        return new BinaryExprNode(left, op, right, node.startToken, node.endToken);
      }

      case 'UnaryExpression': {
        const expr = this.visit(node.expr);
        const op = node.operator;

        if (expr.type === 'Literal') {
          if (op === '!') {
            this.hasChanges = true;
            const val = expr.value === 0 ? 1 : 0;
            this.logOptimization(node.line, `Constant folding unary: '!${expr.value}' -> '${val}'`);
            return new LiteralNode(val, 'NUMBER', node.startToken, node.endToken);
          }
          if (op === '-') {
            this.hasChanges = true;
            const val = -expr.value;
            this.logOptimization(node.line, `Constant folding unary: '-${expr.value}' -> '${val}'`);
            return new LiteralNode(val, 'NUMBER', node.startToken, node.endToken);
          }
        }

        if (expr !== node.expr) {
          this.hasChanges = true;
        }
        return new UnaryExprNode(op, expr, node.startToken, node.endToken);
      }

      case 'Literal':
      case 'Identifier':
        return node;

      default:
        return node;
    }
  }
}
