/**
 * AST Interpreter for Mini-C.
 * Executes the AST node structures in the browser, maintains environment scopes,
 * resolves variable values, handles standard prints, and returns standard outputs.
 */

class ReturnSignal extends Error {
  constructor(value) {
    super();
    this.value = value;
  }
}

export class Environment {
  constructor(parent = null) {
    this.values = new Map();
    this.parent = parent;
  }

  define(name, value) {
    this.values.set(name, value);
  }

  assign(name, value) {
    if (this.values.has(name)) {
      this.values.set(name, value);
      return;
    }
    if (this.parent) {
      this.parent.assign(name, value);
      return;
    }
    throw new Error(`Runtime Error: Unassigned variable reference '${name}'.`);
  }

  lookup(name) {
    if (this.values.has(name)) {
      return this.values.get(name);
    }
    if (this.parent) {
      return this.parent.lookup(name);
    }
    throw new Error(`Runtime Error: Undefined variable reference '${name}'.`);
  }
}

export class Interpreter {
  constructor() {
    this.stdout = [];
    this.errors = [];
    this.variables = new Map();
    this.globalEnv = new Environment();
    this.currentEnv = this.globalEnv;
    this.loopSafetyThreshold = 5000;
  }

  execute(ast) {
    this.stdout = [];
    this.errors = [];
    this.variables = new Map();
    this.globalEnv = new Environment();
    this.currentEnv = this.globalEnv;

    try {
      // Find 'main' function
      const mainFunc = ast.statements.find(s => s.type === 'FunctionDeclaration' && s.name === 'main');
      
      if (mainFunc) {
        // Execute main function
        this.visit(mainFunc);
      } else {
        // Fallback: execute top level statements sequentially (scripting mode)
        for (const stmt of ast.statements) {
          this.visit(stmt);
        }
      }
    } catch (err) {
      if (err instanceof ReturnSignal) {
        // Return signal from top-level script, ignore or resolve value
        this.stdout.push(`Program exited with return value: ${err.value}`);
      } else {
        this.errors.push(err.message);
        this.stdout.push(`CRASH: ${err.message}`);
      }
    }

    return {
      stdout: this.stdout,
      variables: this.variables,
      errors: this.errors
    };
  }

  visit(node) {
    if (!node) return null;

    switch (node.type) {
      case 'Program':
        for (const stmt of node.statements) {
          this.visit(stmt);
        }
        return null;

      case 'FunctionDeclaration': {
        // Define default variables if function params are called
        // Since main has no params in presets, we execute body directly
        try {
          this.visit(node.body);
        } catch (signal) {
          if (signal instanceof ReturnSignal) {
            return signal.value;
          }
          throw signal;
        }
        return null;
      }

      case 'Block': {
        const outerEnv = this.currentEnv;
        this.currentEnv = new Environment(outerEnv);
        
        try {
          for (const stmt of node.statements) {
            this.visit(stmt);
          }
        } finally {
          this.currentEnv = outerEnv;
        }
        return null;
      }

      case 'VarDeclaration': {
        let val = 0; // Default initialized to 0 in C
        if (node.expr) {
          val = this.visit(node.expr);
        }
        
        // Truncate to int if type is int
        if (node.varType === 'int') {
          val = Math.trunc(Number(val));
        } else {
          val = Number(val);
        }

        this.currentEnv.define(node.name, val);
        this.variables.set(node.name, val);
        return null;
      }

      case 'AssignStatement': {
        let val = this.visit(node.expr);
        
        // Re-enforce typing if variable exists
        const prevVal = this.currentEnv.lookup(node.name);
        if (Number.isInteger(prevVal)) {
          val = Math.trunc(Number(val));
        }

        this.currentEnv.assign(node.name, val);
        this.variables.set(node.name, val);
        return null;
      }

      case 'IfStatement': {
        const cond = this.visit(node.condition);
        // C logic: 0 is false, other values true
        if (Number(cond) !== 0) {
          this.visit(node.thenBranch);
        } else if (node.elseBranch) {
          this.visit(node.elseBranch);
        }
        return null;
      }

      case 'WhileStatement': {
        let iterations = 0;
        while (Number(this.visit(node.condition)) !== 0) {
          iterations++;
          if (iterations > this.loopSafetyThreshold) {
            throw new Error(`Infinite loop detected! Exceeded execution limit of ${this.loopSafetyThreshold} iterations.`);
          }
          this.visit(node.body);
        }
        return null;
      }

      case 'PrintStatement': {
        const val = this.visit(node.expr);
        this.stdout.push(String(val));
        return null;
      }

      case 'ReturnStatement': {
        const val = node.expr ? this.visit(node.expr) : null;
        throw new ReturnSignal(val);
      }

      case 'BinaryExpression': {
        const leftVal = Number(this.visit(node.left));
        const rightVal = Number(this.visit(node.right));
        const op = node.operator;

        switch (op) {
          case '+': return leftVal + rightVal;
          case '-': return leftVal - rightVal;
          case '*': return leftVal * rightVal;
          case '/':
            if (rightVal === 0) throw new Error("Division by zero runtime error.");
            return leftVal / rightVal;
          case '%':
            if (rightVal === 0) throw new Error("Modulo by zero runtime error.");
            return leftVal % rightVal;
          case '<': return leftVal < rightVal ? 1 : 0;
          case '>': return leftVal > rightVal ? 1 : 0;
          case '<=': return leftVal <= rightVal ? 1 : 0;
          case '>=': return leftVal >= rightVal ? 1 : 0;
          case '==': return leftVal === rightVal ? 1 : 0;
          case '!=': return leftVal !== rightVal ? 1 : 0;
          case '&&': return (leftVal !== 0 && rightVal !== 0) ? 1 : 0;
          case '||': return (leftVal !== 0 || rightVal !== 0) ? 1 : 0;
          default:
            return 0;
        }
      }

      case 'UnaryExpression': {
        const val = Number(this.visit(node.expr));
        const op = node.operator;

        if (op === '!') {
          return val === 0 ? 1 : 0;
        }
        if (op === '-') {
          return -val;
        }
        return val;
      }

      case 'Literal':
        return node.value;

      case 'Identifier':
        return this.currentEnv.lookup(node.name);

      default:
        return null;
    }
  }
}
