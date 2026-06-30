/**
 * Automated Verification Tests for the CoreCompiler Mini-C pipeline.
 * Asserts the correctness of Lexer, Parser, Semantic Analyzer, Optimizer, and TAC CodeGen.
 */

import { Lexer } from './lexer.js';
import { Parser } from './parser.js';
import { SemanticAnalyzer } from './symbolTable.js';
import { TACGenerator } from './codegen.js';
import { ASTOptimizer } from './optimizer.js';
import { Interpreter } from './interpreter.js';

export function runTests(logger) {
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      passed++;
      logger.success(`PASS: ${message}`);
    } else {
      failed++;
      logger.error(`FAIL: ${message}`);
    }
  }

  logger.info("--- STARTING MINI-C COMPILER TESTS ---");

  // === 1. Lexer Tests ===
  try {
    const lex = new Lexer("int main() { return 42; } // comment");
    const { tokens, errors } = lex.tokenize();
    assert(errors.length === 0, "Lexer: Lexing clean Mini-C code produces no errors.");
    assert(tokens.length === 10, `Lexer: Correct token count (Expected 10, got ${tokens.length}).`);
    assert(tokens[0].type === 'KEYWORD' && tokens[0].value === 'int', "Lexer: Correctly matches 'int' keyword.");
    assert(tokens[1].type === 'IDENTIFIER' && tokens[1].value === 'main', "Lexer: Correctly matches 'main' identifier.");
    assert(tokens[5].type === 'KEYWORD' && tokens[5].value === 'return', "Lexer: Correctly matches 'return' keyword.");
    assert(tokens[6].type === 'NUMBER' && tokens[6].value === '42', "Lexer: Correctly matches '42' integer literal.");
  } catch (e) {
    failed++;
    logger.error(`Lexer test crashed: ${e.message}`);
  }

  // === 2. Parser & Function Parsing ===
  try {
    const lex = new Lexer("int main() { int x = 2 + 3 * 4; }");
    const tokens = lex.tokenize().tokens;
    const parser = new Parser(tokens);
    const { ast, errors } = parser.parse();
    
    assert(errors.length === 0, "Parser: Correctly parses function and variable declaration.");
    
    // Check AST nesting
    const funcNode = ast.statements[0];
    assert(funcNode.type === 'FunctionDeclaration' && funcNode.name === 'main', "Parser: Generated FunctionDeclaration for main.");
    
    const varNode = funcNode.body.statements[0];
    assert(varNode.type === 'VarDeclaration' && varNode.name === 'x', "Parser: Decoded VarDeclaration inside block.");
    
    const assignExpr = varNode.expr;
    assert(assignExpr.type === 'BinaryExpression' && assignExpr.operator === '+', "Parser Precedence: Addition is at root of expression (+)");
    assert(assignExpr.right.type === 'BinaryExpression' && assignExpr.right.operator === '*', "Parser Precedence: Right operand is multiplication (*)");
  } catch (e) {
    failed++;
    logger.error(`Parser test crashed: ${e.message}`);
  }

  // === 3. Semantic Scoping & Type Warnings ===
  try {
    // Redefining in same scope
    const lex1 = new Lexer("int main() { int x = 5; int x = 10; }");
    const parser1 = new Parser(lex1.tokenize().tokens);
    const sem1 = new SemanticAnalyzer();
    const res1 = sem1.analyze(parser1.parse().ast);
    assert(res1.errors.length > 0 && res1.errors.some(e => e.message.includes("already defined")), "Semantics: Catches redeclaration error inside block.");

    // Reference error
    const lex2 = new Lexer("int main() { z = 10; }");
    const parser2 = new Parser(lex2.tokenize().tokens);
    const sem2 = new SemanticAnalyzer();
    const res2 = sem2.analyze(parser2.parse().ast);
    assert(res2.errors.length > 0 && res2.errors.some(e => e.message.includes("before declaration")), "Semantics: Catches undefined reference assignments.");

    // Type Warnings (float truncation check)
    const lex3 = new Lexer("int main() { int x = 3.14; }");
    const parser3 = new Parser(lex3.tokenize().tokens);
    const sem3 = new SemanticAnalyzer();
    const res3 = sem3.analyze(parser3.parse().ast);
    assert(res3.errors.length > 0 && res3.errors.some(e => e.message.includes("truncation")), "Semantics: Emits warning on float-to-int assignment.");
  } catch (e) {
    failed++;
    logger.error(`Semantic analysis test crashed: ${e.message}`);
  }

  // === 4. Optimizer Tests ===
  try {
    // Constant folding
    const lex1 = new Lexer("int main() { int x = 2 + 3 * 4; }");
    const parser1 = new Parser(lex1.tokenize().tokens);
    const opt1 = new ASTOptimizer();
    const optRes1 = opt1.optimize(parser1.parse().ast);
    const foldedExpr = optRes1.ast.statements[0].body.statements[0].expr;
    assert(foldedExpr.type === 'Literal' && foldedExpr.value === 14, `Optimizer: Folds expression to literal 14 (got ${foldedExpr.value}).`);

    // Algebraic simplification
    const lex2 = new Lexer("int main() { int x = y * 1 + 0; }");
    const parser2 = new Parser(lex2.tokenize().tokens);
    const opt2 = new ASTOptimizer();
    const optRes2 = opt2.optimize(parser2.parse().ast);
    const simplifiedExpr = optRes2.ast.statements[0].body.statements[0].expr;
    assert(simplifiedExpr.type === 'Identifier' && simplifiedExpr.name === 'y', "Optimizer: Simplifies identity operations.");

    // Dead loop elimination (while(0))
    const lex3 = new Lexer("int main() { while (0) { int a = 1; } }");
    const parser3 = new Parser(lex3.tokenize().tokens);
    const opt3 = new ASTOptimizer();
    const optRes3 = opt3.optimize(parser3.parse().ast);
    const bodyStmts = optRes3.ast.statements[0].body.statements;
    assert(bodyStmts.length === 0, "Optimizer: Eliminates dead C loop 'while (0)'.");

    // Dead code after return
    const lex4 = new Lexer("int main() { return 0; int z = 100; }");
    const parser4 = new Parser(lex4.tokenize().tokens);
    const opt4 = new ASTOptimizer();
    const optRes4 = opt4.optimize(parser4.parse().ast);
    const funcBodyStmts = optRes4.ast.statements[0].body.statements;
    assert(funcBodyStmts.length === 1 && funcBodyStmts[0].type === 'ReturnStatement', "Optimizer: Truncates unreachable statements after return.");
  } catch (e) {
    failed++;
    logger.error(`Optimizer test crashed: ${e.message}`);
  }

  // === 5. TAC Generation Tests ===
  try {
    const lex = new Lexer("int main() { int a = 1; int b = 2; int c = a + b; return c; }");
    const parser = new Parser(lex.tokenize().tokens);
    const generator = new TACGenerator();
    const instructions = generator.generate(parser.parse().ast);

    // Label, Assign A, Assign B, Binary expression, Assign C, Return C
    assert(instructions.length === 6, `TAC Gen: Correct instruction count (Expected 6, got ${instructions.length}).`);
    assert(instructions[0].toString() === "main:", `TAC Gen: Function label generated (got '${instructions[0].toString()}').`);
    assert(instructions[1].toString() === "a = 1", `TAC Gen: Int variable declaration initialized (got '${instructions[1].toString()}').`);
    assert(instructions[3].op === '+', "TAC Gen: Generated arithmetic binary quadruples.");
    assert(instructions[5].toString() === "return c", `TAC Gen: Correct return generation (got '${instructions[5].toString()}').`);
  } catch (e) {
    failed++;
    logger.error(`TAC Generation test crashed: ${e.message}`);
  }

  // === 6. Interpreter / Execution Tests ===
  try {
    const lex = new Lexer("int main() { int a = 5; int b = 3; print(a + b); }");
    const parser = new Parser(lex.tokenize().tokens);
    const interp = new Interpreter();
    const execRes = interp.execute(parser.parse().ast);
    
    assert(execRes.errors.length === 0, "Interpreter: Executes simple printing C program without error.");
    assert(execRes.stdout.length === 1 && execRes.stdout[0] === "8", `Interpreter: Prints correct sum '8' (got '${execRes.stdout[0]}').`);
    assert(execRes.variables.get('a') === 5, "Interpreter: Correctly binds variable 'a' value.");
    assert(execRes.variables.get('b') === 3, "Interpreter: Correctly binds variable 'b' value.");
  } catch (e) {
    failed++;
    logger.error(`Interpreter execution test crashed: ${e.message}`);
  }

  logger.info(`\n--- TEST RESULTS SUMMARY ---`);
  logger.info(`Passed: ${passed}`);
  if (failed > 0) {
    logger.error(`Failed: ${failed}`);
  } else {
    logger.success(`All tests passed successfully!`);
  }

  return { passed, failed };
}
