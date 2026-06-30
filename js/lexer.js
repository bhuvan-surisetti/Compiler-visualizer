/**
 * Lexical Analyzer (Lexer) for Mini-C.
 * Converts C source code into a stream of tokens.
 */
export class Token {
  constructor(type, value, line, col, start, end) {
    this.type = type;
    this.value = value;
    this.line = line;
    this.col = col;
    this.start = start;
    this.end = end;
  }
}

export const TokenType = {
  KEYWORD: 'KEYWORD',        // int, float, void, return, if, else, while, print
  IDENTIFIER: 'IDENTIFIER',
  NUMBER: 'NUMBER',          // integer or float literals
  OPERATOR: 'OPERATOR',      // +, -, *, /, %
  COMPARISON: 'COMPARISON',  // ==, !=, <=, >=, <, >
  LOGICAL: 'LOGICAL',        // &&, ||
  NOT: 'NOT',                // !
  ASSIGN: 'ASSIGN',          // =
  LPAREN: 'LPAREN',          // (
  RPAREN: 'RPAREN',          // )
  LBRACE: 'LBRACE',          // {
  RBRACE: 'RBRACE',          // }
  SEMICOLON: 'SEMICOLON',    // ;
  COMMA: 'COMMA',            // ,
  EOF: 'EOF',
  ERROR: 'ERROR'
};

const KEYWORDS = new Set(['int', 'float', 'void', 'return', 'if', 'else', 'while', 'print']);

// Ordered rules: [regex, token_type]
const TOKEN_RULES = [
  [/^(?:int|float|void|return|if|else|while|print)\b/, TokenType.KEYWORD],
  [/^[a-zA-Z_][a-zA-Z0-9_]*/, TokenType.IDENTIFIER],
  [/^\d+\.\d+/, TokenType.NUMBER], // float literal
  [/^\d+/, TokenType.NUMBER],     // int literal
  [/^(?:==|!=|<=|>=|<|>)/, TokenType.COMPARISON],
  [/^(?:&&|\|\|)/, TokenType.LOGICAL],
  [/^=/, TokenType.ASSIGN],
  [/^[+\-*/%]/, TokenType.OPERATOR],
  [/^\!/, TokenType.NOT],
  [/^\(/, TokenType.LPAREN],
  [/^\)/, TokenType.RPAREN],
  [/^\{/, TokenType.LBRACE],
  [/^\}/, TokenType.RBRACE],
  [/^;/, TokenType.SEMICOLON],
  [/^,/, TokenType.COMMA]
];

export class Lexer {
  constructor(sourceCode) {
    this.source = sourceCode;
    this.cursor = 0;
    this.line = 1;
    this.col = 1;
    this.tokens = [];
    this.errors = [];
  }

  tokenize() {
    this.cursor = 0;
    this.line = 1;
    this.col = 1;
    this.tokens = [];
    this.errors = [];

    while (this.cursor < this.source.length) {
      // 1. Skip whitespace and track line/col
      const char = this.source[this.cursor];
      if (char === '\n') {
        this.line++;
        this.col = 1;
        this.cursor++;
        continue;
      }
      if (/\s/.test(char)) {
        this.col++;
        this.cursor++;
        continue;
      }

      // 2. Comments (double slash // and block comments /* ... */)
      if (char === '/' && this.source[this.cursor + 1] === '/') {
        this.cursor += 2;
        this.col += 2;
        while (this.cursor < this.source.length && this.source[this.cursor] !== '\n') {
          this.cursor++;
          this.col++;
        }
        continue;
      }

      if (char === '/' && this.source[this.cursor + 1] === '*') {
        this.cursor += 2;
        this.col += 2;
        while (this.cursor < this.source.length) {
          if (this.source[this.cursor] === '*' && this.source[this.cursor + 1] === '/') {
            this.cursor += 2;
            this.col += 2;
            break;
          }
          if (this.source[this.cursor] === '\n') {
            this.line++;
            this.col = 1;
          } else {
            this.col++;
          }
          this.cursor++;
        }
        continue;
      }

      // 3. Match rules
      let matched = false;
      const remaining = this.source.slice(this.cursor);

      for (const [regex, type] of TOKEN_RULES) {
        const match = remaining.match(regex);
        if (match) {
          const value = match[0];
          const start = this.cursor;
          const end = this.cursor + value.length;

          // Double check keyword vs identifier
          let finalType = type;
          if (type === TokenType.IDENTIFIER && KEYWORDS.has(value)) {
            finalType = TokenType.KEYWORD;
          }

          const token = new Token(finalType, value, this.line, this.col, start, end);
          this.tokens.push(token);

          this.cursor += value.length;
          this.col += value.length;
          matched = true;
          break;
        }
      }

      if (!matched) {
        // Unexpected character error
        const invalidChar = this.source[this.cursor];
        const errorToken = new Token(TokenType.ERROR, invalidChar, this.line, this.col, this.cursor, this.cursor + 1);
        this.errors.push({
          message: `Unexpected character: '${invalidChar}'`,
          line: this.line,
          col: this.col,
          index: this.cursor
        });
        this.tokens.push(errorToken);
        this.cursor++;
        this.col++;
      }
    }

    // Add EOF token
    this.tokens.push(new Token(TokenType.EOF, '', this.line, this.col, this.cursor, this.cursor));
    return { tokens: this.tokens, errors: this.errors };
  }

  getNextTokenState() {
    let tempCursor = this.cursor;
    let tempLine = this.line;
    let tempCol = this.col;

    while (tempCursor < this.source.length) {
      const char = this.source[tempCursor];
      if (char === '\n') {
        tempLine++;
        tempCol = 1;
        tempCursor++;
        continue;
      }
      if (/\s/.test(char)) {
        tempCol++;
        tempCursor++;
        continue;
      }
      if (char === '/' && this.source[tempCursor + 1] === '/') {
        tempCursor += 2;
        tempCol += 2;
        while (tempCursor < this.source.length && this.source[tempCursor] !== '\n') {
          tempCursor++;
          tempCol++;
        }
        continue;
      }
      if (char === '/' && this.source[tempCursor + 1] === '*') {
        tempCursor += 2;
        tempCol += 2;
        while (tempCursor < this.source.length) {
          if (this.source[tempCursor] === '*' && this.source[tempCursor + 1] === '/') {
            tempCursor += 2;
            tempCol += 2;
            break;
          }
          if (this.source[tempCursor] === '\n') {
            tempLine++;
            tempCol = 1;
          } else {
            tempCol++;
          }
          tempCursor++;
        }
        continue;
      }
      break;
    }

    if (tempCursor >= this.source.length) {
      return { type: TokenType.EOF, value: '', line: tempLine, col: tempCol, start: tempCursor, end: tempCursor };
    }

    const remaining = this.source.slice(tempCursor);
    for (const [regex, type] of TOKEN_RULES) {
      const match = remaining.match(regex);
      if (match) {
        const value = match[0];
        let finalType = type;
        if (type === TokenType.IDENTIFIER && KEYWORDS.has(value)) {
          finalType = TokenType.KEYWORD;
        }
        return {
          type: finalType,
          value,
          line: tempLine,
          col: tempCol,
          start: tempCursor,
          end: tempCursor + value.length,
          matchedText: value
        };
      }
    }

    return {
      type: TokenType.ERROR,
      value: this.source[tempCursor],
      line: tempLine,
      col: tempCol,
      start: tempCursor,
      end: tempCursor + 1
    };
  }
}
