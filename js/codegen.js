/**
 * Three-Address Code (TAC) Generator for Mini-C.
 * Translates the AST into a linear sequence of intermediate instructions.
 */

export class TACInstruction {
  constructor(op, arg1, arg2, result, line, node) {
    this.op = op;         // '=', '+', '-', '*', '/', '%', '==', '<', 'goto', 'ifFalse', 'print', 'return', 'label', etc.
    this.arg1 = arg1;     // First operand, target label, or value returned
    this.arg2 = arg2;     // Second operand
    this.result = result; // Destination register (t0, t1), variable name, or label name
    this.line = line;
    this.node = node;
  }

  toString() {
    switch (this.op) {
      case 'label':
        return `${this.result}:`;
      case 'goto':
        return `goto ${this.arg1}`;
      case 'ifFalse':
        return `ifFalse ${this.arg1} goto ${this.result}`;
      case 'print':
        return `print ${this.arg1}`;
      case 'return':
        return this.arg1 !== null ? `return ${this.arg1}` : `return`;
      case '=':
        return `${this.result} = ${this.arg1}`;
      case '!':
      case 'neg': // unary minus
        return `${this.result} = ${this.op === 'neg' ? '-' : '!'}${this.arg1}`;
      default:
        // Binary operations: +, -, *, /, %, ==, !=, <, >, <=, >=, &&, ||
        return `${this.result} = ${this.arg1} ${this.op} ${this.arg2}`;
    }
  }
}

export class TACGenerator {
  constructor() {
    this.tempCounter = 0;
    this.labelCounter = 0;
    this.instructions = [];
  }

  newTemp() {
    return `t${this.tempCounter++}`;
  }

  newLabel() {
    return `L${this.labelCounter++}`;
  }

  generate(ast) {
    this.tempCounter = 0;
    this.labelCounter = 0;
    this.instructions = [];
    
    this.visit(ast);
    
    return this.instructions;
  }

  emit(op, arg1, arg2, result, node) {
    const line = node ? node.line : 0;
    const inst = new TACInstruction(op, arg1, arg2, result, line, node);
    this.instructions.push(inst);
    return inst;
  }

  visit(node) {
    if (!node) return null;

    switch (node.type) {
      case 'Program':
        for (const stmt of node.statements) {
          this.visit(stmt);
        }
        return null;

      case 'Block':
        for (const stmt of node.statements) {
          this.visit(stmt);
          // Standard DCE: skip generating code for any subsequent statements after a return
          if (stmt.type === 'ReturnStatement') {
            break;
          }
        }
        return null;

      case 'FunctionDeclaration': {
        // Label the function name
        this.emit('label', null, null, node.name, node);
        this.visit(node.body);
        return null;
      }

      case 'VarDeclaration': {
        if (node.expr) {
          const val = this.visit(node.expr);
          this.emit('=', val, null, node.name, node);
        }
        return null;
      }

      case 'AssignStatement': {
        const val = this.visit(node.expr);
        this.emit('=', val, null, node.name, node);
        return null;
      }

      case 'PrintStatement': {
        const val = this.visit(node.expr);
        this.emit('print', val, null, null, node);
        return null;
      }

      case 'ReturnStatement': {
        const val = node.expr ? this.visit(node.expr) : null;
        this.emit('return', val, null, null, node);
        return null;
      }

      case 'IfStatement': {
        const condVal = this.visit(node.condition);
        const elseLabel = this.newLabel();
        const endLabel = this.newLabel();

        this.emit('ifFalse', condVal, null, elseLabel, node.condition);
        this.visit(node.thenBranch);
        this.emit('goto', endLabel, null, null, node);
        
        this.emit('label', null, null, elseLabel, node);
        if (node.elseBranch) {
          this.visit(node.elseBranch);
        }
        this.emit('label', null, null, endLabel, node);
        return null;
      }

      case 'WhileStatement': {
        const startLabel = this.newLabel();
        const endLabel = this.newLabel();

        this.emit('label', null, null, startLabel, node);
        const condVal = this.visit(node.condition);
        this.emit('ifFalse', condVal, null, endLabel, node.condition);
        
        this.visit(node.body);
        this.emit('goto', startLabel, null, null, node);
        this.emit('label', null, null, endLabel, node);
        return null;
      }

      case 'BinaryExpression': {
        const leftVal = this.visit(node.left);
        const rightVal = this.visit(node.right);
        const dest = this.newTemp();
        this.emit(node.operator, leftVal, rightVal, dest, node);
        return dest;
      }

      case 'UnaryExpression': {
        const val = this.visit(node.expr);
        const dest = this.newTemp();
        const op = node.operator === '-' ? 'neg' : node.operator;
        this.emit(op, val, null, dest, node);
        return dest;
      }

      case 'Literal':
        return node.value;

      case 'Identifier':
        return node.name;

      default:
        return null;
    }
  }
}
