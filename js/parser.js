/**
 * Parser for Mini-C.
 * Performs Syntactic Analysis on a stream of tokens to produce an Abstract Syntax Tree (AST).
 */

export class ASTNode {
  constructor(type, startToken, endToken) {
    this.type = type;
    this.line = startToken ? startToken.line : 0;
    this.col = startToken ? startToken.col : 0;
    this.start = startToken ? startToken.start : 0;
    this.end = endToken ? endToken.end : 0;
  }
}

export class ProgramNode extends ASTNode {
  constructor(statements, startToken, endToken) {
    super('Program', startToken, endToken);
    this.statements = statements;
  }
}

export class FunctionDeclNode extends ASTNode {
  constructor(returnType, name, params, body, startToken, endToken) {
    super('FunctionDeclaration', startToken, endToken);
    this.returnType = returnType; // 'int', 'float', 'void'
    this.name = name;
    this.params = params; // array of {type, name}
    this.body = body;     // BlockNode
  }
}

export class VarDeclNode extends ASTNode {
  constructor(varType, name, expr, startToken, endToken) {
    super('VarDeclaration', startToken, endToken);
    this.varType = varType; // 'int', 'float'
    this.name = name;
    this.expr = expr;       // ASTNode or null
  }
}

export class AssignStmtNode extends ASTNode {
  constructor(name, expr, startToken, endToken) {
    super('AssignStatement', startToken, endToken);
    this.name = name;
    this.expr = expr;
  }
}

export class IfStmtNode extends ASTNode {
  constructor(condition, thenBranch, elseBranch, startToken, endToken) {
    super('IfStatement', startToken, endToken);
    this.condition = condition;
    this.thenBranch = thenBranch;
    this.elseBranch = elseBranch;
  }
}

export class WhileStmtNode extends ASTNode {
  constructor(condition, body, startToken, endToken) {
    super('WhileStatement', startToken, endToken);
    this.condition = condition;
    this.body = body;
  }
}

export class PrintStmtNode extends ASTNode {
  constructor(expr, startToken, endToken) {
    super('PrintStatement', startToken, endToken);
    this.expr = expr;
  }
}

export class ReturnStmtNode extends ASTNode {
  constructor(expr, startToken, endToken) {
    super('ReturnStatement', startToken, endToken);
    this.expr = expr; // ASTNode or null
  }
}

export class BlockNode extends ASTNode {
  constructor(statements, startToken, endToken) {
    super('Block', startToken, endToken);
    this.statements = statements;
  }
}

export class BinaryExprNode extends ASTNode {
  constructor(left, operator, right, startToken, endToken) {
    super('BinaryExpression', startToken, endToken);
    this.left = left;
    this.operator = operator;
    this.right = right;
  }
}

export class UnaryExprNode extends ASTNode {
  constructor(operator, expr, startToken, endToken) {
    super('UnaryExpression', startToken, endToken);
    this.operator = operator;
    this.expr = expr;
  }
}

export class LiteralNode extends ASTNode {
  constructor(value, literalType, startToken, endToken) {
    super('Literal', startToken, endToken);
    this.value = value;
    this.literalType = literalType; // 'NUMBER' (integer/float literal)
  }
}

export class IdentifierNode extends ASTNode {
  constructor(name, startToken, endToken) {
    super('Identifier', startToken, endToken);
    this.name = name;
  }
}

export class Parser {
  constructor(tokens) {
    this.tokens = tokens || [];
    this.cursor = 0;
    this.errors = [];
  }

  peek() {
    if (this.cursor >= this.tokens.length) {
      return this.tokens[this.tokens.length - 1]; // Return EOF
    }
    return this.tokens[this.cursor];
  }

  previous() {
    return this.tokens[this.cursor - 1];
  }

  consume(type, errorMessage) {
    const token = this.peek();
    if (token.type === type) {
      this.cursor++;
      return token;
    }
    this.error(token, errorMessage);
  }

  match(...types) {
    const token = this.peek();
    for (const type of types) {
      if (token.type === type) {
        this.cursor++;
        return true;
      }
    }
    return false;
  }

  check(type) {
    return this.peek().type === type;
  }

  error(token, message) {
    const err = {
      message: `${message} (Found: '${token.value || 'EOF'}')`,
      line: token.line,
      col: token.col,
      start: token.start,
      end: token.end
    };
    this.errors.push(err);
    throw err;
  }

  synchronize() {
    this.cursor++;
    while (this.cursor < this.tokens.length) {
      if (this.previous().type === 'SEMICOLON') return;

      const nextToken = this.peek();
      if (nextToken.type === 'KEYWORD') {
        if (['int', 'float', 'void', 'return', 'if', 'while', 'print'].includes(nextToken.value)) {
          return;
        }
      }
      this.cursor++;
    }
  }

  parse() {
    this.cursor = 0;
    this.errors = [];
    const statements = [];
    const startToken = this.peek();

    while (this.peek().type !== 'EOF') {
      try {
        const stmt = this.parseStatement();
        if (stmt) statements.push(stmt);
      } catch (err) {
        this.synchronize();
      }
    }

    const endToken = this.peek();
    return {
      ast: new ProgramNode(statements, startToken, endToken),
      errors: this.errors
    };
  }

  parseStatement() {
    const token = this.peek();

    // Check variable declaration or function declaration starting with int/float/void
    if (token.type === 'KEYWORD' && ['int', 'float', 'void'].includes(token.value)) {
      const nextToken = this.tokens[this.cursor + 1];
      if (nextToken && nextToken.type === 'IDENTIFIER') {
        const nextNextToken = this.tokens[this.cursor + 2];
        if (nextNextToken && nextNextToken.type === 'LPAREN') {
          return this.parseFunctionDecl();
        } else {
          return this.parseVarDecl();
        }
      }
    }

    if (token.type === 'KEYWORD') {
      switch (token.value) {
        case 'if':
          return this.parseIfStatement();
        case 'while':
          return this.parseWhileStatement();
        case 'print':
          return this.parsePrintStatement();
        case 'return':
          return this.parseReturnStatement();
      }
    }

    if (token.type === 'IDENTIFIER') {
      return this.parseAssignStatement();
    }

    if (token.type === 'LBRACE') {
      return this.parseBlock();
    }

    if (token.type === 'SEMICOLON') {
      this.cursor++;
      return null;
    }

    this.error(token, "Expected statement declaration, variable, function, or block");
  }

  parseFunctionDecl() {
    const returnTypeToken = this.consume('KEYWORD', "Expected return type ('int', 'float', or 'void')");
    const nameToken = this.consume('IDENTIFIER', "Expected function name");
    this.consume('LPAREN', "Expected '(' after function identifier");
    
    const params = [];
    if (!this.check('RPAREN')) {
      do {
        const pType = this.consume('KEYWORD', "Expected parameter type specifier");
        const pName = this.consume('IDENTIFIER', "Expected parameter name");
        params.push({ type: pType.value, name: pName.value });
      } while (this.match('COMMA'));
    }
    
    this.consume('RPAREN', "Expected ')' after parameter list");
    const body = this.parseBlock();
    return new FunctionDeclNode(returnTypeToken.value, nameToken.value, params, body, returnTypeToken, this.previous());
  }

  parseVarDecl() {
    const typeToken = this.consume('KEYWORD', "Expected variable type specifier ('int' or 'float')");
    const nameToken = this.consume('IDENTIFIER', "Expected variable identifier");
    let expr = null;
    if (this.match('ASSIGN')) {
      expr = this.parseExpression();
    }
    const endToken = this.consume('SEMICOLON', "Expected ';' at the end of variable declaration");
    return new VarDeclNode(typeToken.value, nameToken.value, expr, typeToken, endToken);
  }

  parseAssignStatement() {
    const nameToken = this.consume('IDENTIFIER', "Expected variable identifier");
    const startToken = nameToken;
    this.consume('ASSIGN', "Expected '=' for variable assignment");
    const expr = this.parseExpression();
    const endToken = this.consume('SEMICOLON', "Expected ';' at the end of statement");
    return new AssignStmtNode(nameToken.value, expr, startToken, endToken);
  }

  parseIfStatement() {
    const startToken = this.consume('KEYWORD', "Expected 'if'");
    this.consume('LPAREN', "Expected '(' after 'if'");
    const condition = this.parseExpression();
    this.consume('RPAREN', "Expected ')' after condition");
    const thenBranch = this.parseStatement();
    let elseBranch = null;

    if (this.check('KEYWORD') && this.peek().value === 'else') {
      this.cursor++; // Consume 'else'
      elseBranch = this.parseStatement();
    }

    const endToken = this.previous();
    return new IfStmtNode(condition, thenBranch, elseBranch, startToken, endToken);
  }

  parseWhileStatement() {
    const startToken = this.consume('KEYWORD', "Expected 'while'");
    this.consume('LPAREN', "Expected '(' after 'while'");
    const condition = this.parseExpression();
    this.consume('RPAREN', "Expected ')' after condition");
    const body = this.parseStatement();
    const endToken = this.previous();
    return new WhileStmtNode(condition, body, startToken, endToken);
  }

  parsePrintStatement() {
    const startToken = this.consume('KEYWORD', "Expected 'print'");
    this.consume('LPAREN', "Expected '(' after 'print'");
    const expr = this.parseExpression();
    this.consume('RPAREN', "Expected ')' after print expression");
    const endToken = this.consume('SEMICOLON', "Expected ';' after print call");
    return new PrintStmtNode(expr, startToken, endToken);
  }

  parseReturnStatement() {
    const startToken = this.consume('KEYWORD', "Expected 'return'");
    let expr = null;
    if (!this.check('SEMICOLON')) {
      expr = this.parseExpression();
    }
    const endToken = this.consume('SEMICOLON', "Expected ';' after return expression");
    return new ReturnStmtNode(expr, startToken, endToken);
  }

  parseBlock() {
    const startToken = this.consume('LBRACE', "Expected '{'");
    const statements = [];
    while (!this.check('RBRACE') && !this.check('EOF')) {
      try {
        const stmt = this.parseStatement();
        if (stmt) statements.push(stmt);
      } catch (err) {
        this.synchronize();
      }
    }
    const endToken = this.consume('RBRACE', "Expected '}' to close block");
    return new BlockNode(statements, startToken, endToken);
  }

  parseExpression() {
    return this.parseLogical();
  }

  parseLogical() {
    const startToken = this.peek();
    let expr = this.parseComparison();
    while (this.match('LOGICAL')) {
      const operator = this.previous().value;
      const right = this.parseComparison();
      expr = new BinaryExprNode(expr, operator, right, startToken, this.previous());
    }
    return expr;
  }

  parseComparison() {
    const startToken = this.peek();
    let expr = this.parseTerm();
    while (this.match('COMPARISON')) {
      const operator = this.previous().value;
      const right = this.parseTerm();
      expr = new BinaryExprNode(expr, operator, right, startToken, this.previous());
    }
    return expr;
  }

  parseTerm() {
    const startToken = this.peek();
    let expr = this.parseFactor();
    while (this.check('OPERATOR') && ['+', '-'].includes(this.peek().value)) {
      const operator = this.peek().value;
      this.cursor++; // Consume
      const right = this.parseFactor();
      expr = new BinaryExprNode(expr, operator, right, startToken, this.previous());
    }
    return expr;
  }

  parseFactor() {
    const startToken = this.peek();
    let expr = this.parseUnary();
    while (this.check('OPERATOR') && ['*', '/', '%'].includes(this.peek().value)) {
      const operator = this.peek().value;
      this.cursor++; // Consume
      const right = this.parseUnary();
      expr = new BinaryExprNode(expr, operator, right, startToken, this.previous());
    }
    return expr;
  }

  parseUnary() {
    if (this.match('NOT') || (this.check('OPERATOR') && this.peek().value === '-')) {
      let op;
      if (this.previous() && this.previous().type === 'NOT') {
        op = '!';
      } else {
        op = this.peek().value;
        this.cursor++;
      }
      const right = this.parseUnary();
      return new UnaryExprNode(op, right, this.previous(), this.previous());
    }
    return this.parsePrimary();
  }

  parsePrimary() {
    const token = this.peek();

    if (this.match('NUMBER')) {
      const prev = this.previous();
      return new LiteralNode(Number(prev.value), 'NUMBER', prev, prev);
    }

    if (this.match('IDENTIFIER')) {
      const prev = this.previous();
      return new IdentifierNode(prev.value, prev, prev);
    }

    if (this.match('LPAREN')) {
      const startParen = this.previous();
      const expr = this.parseExpression();
      this.consume('RPAREN', "Expected ')' after expression");
      const endParen = this.previous();
      expr.start = startParen.start;
      expr.end = endParen.end;
      return expr;
    }

    this.error(token, "Expected expression (number, variable, grouping)");
  }
}
