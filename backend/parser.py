"""
parser.py — PLY-based C parser for Compiler Visualizer
Parses the supported C subset and generates a parse tree as JSON.
"""
import ply.yacc as yacc
import ply.lex as lex_module
import lexer as _lexer_module
from lexer import tokens  # noqa: F401

# ─── Precedence ───────────────────────────────────────────────────────────────

precedence = (
    ('right', 'ASSIGN', 'PLUS_ASSIGN', 'MINUS_ASSIGN',
               'TIMES_ASSIGN', 'DIVIDE_ASSIGN', 'MOD_ASSIGN'),
    ('right', 'QUESTION', 'COLON'),
    ('left',  'OR'),
    ('left',  'AND'),
    ('left',  'BITOR'),
    ('left',  'BITXOR'),
    ('left',  'BITAND'),
    ('left',  'EQ', 'NEQ'),
    ('left',  'LT', 'GT', 'LEQ', 'GEQ'),
    ('left',  'LSHIFT', 'RSHIFT'),
    ('left',  'PLUS', 'MINUS'),
    ('left',  'TIMES', 'DIVIDE', 'MODULO'),
    ('right', 'UMINUS', 'NOT', 'BITNOT', 'INCREMENT', 'DECREMENT', 'SIZEOF'),
    ('left',  'LBRACKET', 'LPAREN', 'DOT', 'ARROW'),
)

# ─── Node helper ─────────────────────────────────────────────────────────────

_node_counter = [0]

def _node(kind, label, children=None, line=None, extra=None):
    _node_counter[0] += 1
    n = {
        'id': f'n{_node_counter[0]}',
        'kind': kind,
        'label': label,
        'line': line,
        'children': children or [],
    }
    if extra:
        n.update(extra)
    return n

# ─── Grammar rules ────────────────────────────────────────────────────────────

def p_program(p):
    'program : translation_unit'
    p[0] = _node('program', 'Program', p[1])

def p_translation_unit_list(p):
    'translation_unit : translation_unit external_declaration'
    p[0] = p[1] + [p[2]]

def p_translation_unit_single(p):
    'translation_unit : external_declaration'
    p[0] = [p[1]]

def p_external_declaration(p):
    '''external_declaration : function_definition
                            | declaration'''
    p[0] = p[1]

# ─── Declarations ────────────────────────────────────────────────────────────

def p_declaration(p):
    'declaration : type_specifier init_declarator_list SEMICOLON'
    p[0] = _node('declaration', 'Declaration', [p[1]] + p[2], line=p.lineno(3))

def p_declaration_no_init(p):
    'declaration : type_specifier SEMICOLON'
    p[0] = _node('declaration', 'Declaration', [p[1]], line=p.lineno(2))

def p_init_declarator_list(p):
    'init_declarator_list : init_declarator_list COMMA init_declarator'
    p[0] = p[1] + [p[3]]

def p_init_declarator_list_single(p):
    'init_declarator_list : init_declarator'
    p[0] = [p[1]]

def p_init_declarator_assign(p):
    'init_declarator : declarator ASSIGN initializer'
    p[0] = _node('init_declarator', '=', [p[1], p[3]], line=p.lineno(2))

def p_init_declarator(p):
    'init_declarator : declarator'
    p[0] = p[1]

def p_initializer(p):
    'initializer : assignment_expression'
    p[0] = p[1]

def p_initializer_list(p):
    'initializer : LBRACE initializer_items RBRACE'
    p[0] = _node('initializer_list', '{}', p[2], line=p.lineno(1))

def p_initializer_items(p):
    'initializer_items : initializer_items COMMA initializer'
    p[0] = p[1] + [p[3]]

def p_initializer_items_single(p):
    'initializer_items : initializer'
    p[0] = [p[1]]

def p_declarator_array(p):
    'declarator : IDENTIFIER LBRACKET expression RBRACKET'
    p[0] = _node('array_declarator', f'{p[1]}[]', [p[3]], line=p.lineno(1),
                 extra={'name': p[1]})

def p_declarator_array_empty(p):
    'declarator : IDENTIFIER LBRACKET RBRACKET'
    p[0] = _node('array_declarator', f'{p[1]}[]', [], line=p.lineno(1),
                 extra={'name': p[1]})

def p_declarator_pointer(p):
    'declarator : TIMES IDENTIFIER'
    p[0] = _node('pointer_declarator', f'*{p[2]}', [], line=p.lineno(2),
                 extra={'name': p[2]})

def p_declarator_ident(p):
    'declarator : IDENTIFIER'
    p[0] = _node('declarator', p[1], [], line=p.lineno(1),
                 extra={'name': p[1]})

def p_type_specifier(p):
    '''type_specifier : INT
                      | CHAR
                      | FLOAT
                      | DOUBLE
                      | VOID
                      | UNSIGNED
                      | SIGNED
                      | LONG
                      | SHORT'''
    p[0] = _node('type', p[1], [], line=p.lineno(1))

def p_type_specifier_combined(p):
    '''type_specifier : UNSIGNED INT
                      | SIGNED INT
                      | LONG INT
                      | SHORT INT
                      | LONG LONG
                      | UNSIGNED LONG
                      | CONST type_specifier'''
    p[0] = _node('type', f'{p[1]} {p[2]}', [], line=p.lineno(1))

# ─── Function definition ─────────────────────────────────────────────────────

def p_function_definition(p):
    'function_definition : type_specifier IDENTIFIER LPAREN param_list RPAREN compound_statement'
    p[0] = _node('function', f'{p[2]}()', [p[1]] + p[4] + [p[6]],
                 line=p.lineno(2), extra={'name': p[2], 'return_type': p[1]['label']})

def p_function_definition_noparams(p):
    'function_definition : type_specifier IDENTIFIER LPAREN RPAREN compound_statement'
    p[0] = _node('function', f'{p[2]}()', [p[1], p[5]],
                 line=p.lineno(2), extra={'name': p[2], 'return_type': p[1]['label']})

def p_param_list(p):
    'param_list : param_list COMMA param_declaration'
    p[0] = p[1] + [p[3]]

def p_param_list_single(p):
    'param_list : param_declaration'
    p[0] = [p[1]]

def p_param_declaration(p):
    'param_declaration : type_specifier declarator'
    p[0] = _node('param', 'Param', [p[1], p[2]], line=p[1].get('line'))

def p_param_declaration_abstract(p):
    'param_declaration : type_specifier'
    p[0] = _node('param', 'Param', [p[1]], line=p[1].get('line'))

# ─── Compound statement ───────────────────────────────────────────────────────

def p_compound_statement(p):
    'compound_statement : LBRACE block_item_list RBRACE'
    p[0] = _node('block', 'Block', p[2], line=p.lineno(1))

def p_compound_statement_empty(p):
    'compound_statement : LBRACE RBRACE'
    p[0] = _node('block', 'Block', [], line=p.lineno(1))

def p_block_item_list(p):
    'block_item_list : block_item_list block_item'
    p[0] = p[1] + [p[2]]

def p_block_item_list_single(p):
    'block_item_list : block_item'
    p[0] = [p[1]]

def p_block_item_decl(p):
    'block_item : declaration'
    p[0] = p[1]

def p_block_item_stmt(p):
    'block_item : statement'
    p[0] = p[1]

# ─── Statements ───────────────────────────────────────────────────────────────

def p_statement(p):
    '''statement : expression_statement
                 | compound_statement
                 | selection_statement
                 | iteration_statement
                 | jump_statement'''
    p[0] = p[1]

def p_expression_statement(p):
    'expression_statement : expression SEMICOLON'
    p[0] = _node('expr_stmt', 'ExprStmt', [p[1]], line=p.lineno(2))

def p_expression_statement_empty(p):
    'expression_statement : SEMICOLON'
    p[0] = _node('empty_stmt', ';', [], line=p.lineno(1))

# ─── Selection ───────────────────────────────────────────────────────────────

def p_if_else(p):
    'selection_statement : IF LPAREN expression RPAREN statement ELSE statement'
    p[0] = _node('if_else', 'if-else', [p[3], p[5], p[7]], line=p.lineno(1))

def p_if(p):
    'selection_statement : IF LPAREN expression RPAREN statement'
    p[0] = _node('if', 'if', [p[3], p[5]], line=p.lineno(1))

def p_switch(p):
    'selection_statement : SWITCH LPAREN expression RPAREN compound_statement'
    p[0] = _node('switch', 'switch', [p[3], p[5]], line=p.lineno(1))

# ─── Iteration ────────────────────────────────────────────────────────────────

def p_while(p):
    'iteration_statement : WHILE LPAREN expression RPAREN statement'
    p[0] = _node('while', 'while', [p[3], p[5]], line=p.lineno(1))

def p_do_while(p):
    'iteration_statement : DO statement WHILE LPAREN expression RPAREN SEMICOLON'
    p[0] = _node('do_while', 'do-while', [p[2], p[5]], line=p.lineno(1))

def p_for_full(p):
    'iteration_statement : FOR LPAREN for_init expression SEMICOLON expression RPAREN statement'
    p[0] = _node('for', 'for', [p[3], p[4], p[6], p[8]], line=p.lineno(1))

def p_for_no_update(p):
    'iteration_statement : FOR LPAREN for_init expression SEMICOLON RPAREN statement'
    p[0] = _node('for', 'for', [p[3], p[4], p[7]], line=p.lineno(1))

def p_for_init_decl(p):
    'for_init : type_specifier init_declarator_list SEMICOLON'
    p[0] = _node('for_init', 'ForInit', [p[1]] + p[2], line=p.lineno(3))

def p_for_init_expr(p):
    'for_init : expression SEMICOLON'
    p[0] = p[1]

def p_for_init_empty(p):
    'for_init : SEMICOLON'
    p[0] = _node('empty', ';', [], line=p.lineno(1))

# ─── Jump ─────────────────────────────────────────────────────────────────────

def p_return_expr(p):
    'jump_statement : RETURN expression SEMICOLON'
    p[0] = _node('return', 'return', [p[2]], line=p.lineno(1))

def p_return_void(p):
    'jump_statement : RETURN SEMICOLON'
    p[0] = _node('return', 'return', [], line=p.lineno(1))

def p_break(p):
    'jump_statement : BREAK SEMICOLON'
    p[0] = _node('break', 'break', [], line=p.lineno(1))

def p_continue(p):
    'jump_statement : CONTINUE SEMICOLON'
    p[0] = _node('continue', 'continue', [], line=p.lineno(1))

# ─── Expressions ─────────────────────────────────────────────────────────────

def p_expression(p):
    'expression : assignment_expression'
    p[0] = p[1]

def p_expression_seq(p):
    'expression : expression COMMA assignment_expression'
    p[0] = _node('seq', ',', [p[1], p[3]], line=p.lineno(2))

def p_assignment(p):
    '''assignment_expression : unary_expression ASSIGN assignment_expression
                              | unary_expression PLUS_ASSIGN assignment_expression
                              | unary_expression MINUS_ASSIGN assignment_expression
                              | unary_expression TIMES_ASSIGN assignment_expression
                              | unary_expression DIVIDE_ASSIGN assignment_expression
                              | unary_expression MOD_ASSIGN assignment_expression'''
    p[0] = _node('assign', p[2], [p[1], p[3]], line=p.lineno(2))

def p_assignment_cond(p):
    'assignment_expression : conditional_expression'
    p[0] = p[1]

def p_conditional(p):
    'conditional_expression : logical_or_expression QUESTION expression COLON conditional_expression'
    p[0] = _node('ternary', '?:', [p[1], p[3], p[5]], line=p.lineno(2))

def p_conditional_pass(p):
    'conditional_expression : logical_or_expression'
    p[0] = p[1]

def p_binary_or(p):
    'logical_or_expression : logical_or_expression OR logical_and_expression'
    p[0] = _node('binary', '||', [p[1], p[3]], line=p.lineno(2))

def p_binary_or_pass(p):
    'logical_or_expression : logical_and_expression'
    p[0] = p[1]

def p_binary_and(p):
    'logical_and_expression : logical_and_expression AND inclusive_or_expression'
    p[0] = _node('binary', '&&', [p[1], p[3]], line=p.lineno(2))

def p_binary_and_pass(p):
    'logical_and_expression : inclusive_or_expression'
    p[0] = p[1]

def p_bitor(p):
    'inclusive_or_expression : inclusive_or_expression BITOR exclusive_or_expression'
    p[0] = _node('binary', '|', [p[1], p[3]], line=p.lineno(2))

def p_bitor_pass(p):
    'inclusive_or_expression : exclusive_or_expression'
    p[0] = p[1]

def p_bitxor(p):
    'exclusive_or_expression : exclusive_or_expression BITXOR and_expression'
    p[0] = _node('binary', '^', [p[1], p[3]], line=p.lineno(2))

def p_bitxor_pass(p):
    'exclusive_or_expression : and_expression'
    p[0] = p[1]

def p_bitand(p):
    'and_expression : and_expression BITAND equality_expression'
    p[0] = _node('binary', '&', [p[1], p[3]], line=p.lineno(2))

def p_bitand_pass(p):
    'and_expression : equality_expression'
    p[0] = p[1]

def p_equality(p):
    '''equality_expression : equality_expression EQ relational_expression
                           | equality_expression NEQ relational_expression'''
    p[0] = _node('binary', p[2], [p[1], p[3]], line=p.lineno(2))

def p_equality_pass(p):
    'equality_expression : relational_expression'
    p[0] = p[1]

def p_relational(p):
    '''relational_expression : relational_expression LT shift_expression
                             | relational_expression GT shift_expression
                             | relational_expression LEQ shift_expression
                             | relational_expression GEQ shift_expression'''
    p[0] = _node('binary', p[2], [p[1], p[3]], line=p.lineno(2))

def p_relational_pass(p):
    'relational_expression : shift_expression'
    p[0] = p[1]

def p_shift(p):
    '''shift_expression : shift_expression LSHIFT additive_expression
                        | shift_expression RSHIFT additive_expression'''
    p[0] = _node('binary', p[2], [p[1], p[3]], line=p.lineno(2))

def p_shift_pass(p):
    'shift_expression : additive_expression'
    p[0] = p[1]

def p_additive(p):
    '''additive_expression : additive_expression PLUS multiplicative_expression
                           | additive_expression MINUS multiplicative_expression'''
    p[0] = _node('binary', p[2], [p[1], p[3]], line=p.lineno(2))

def p_additive_pass(p):
    'additive_expression : multiplicative_expression'
    p[0] = p[1]

def p_multiplicative(p):
    '''multiplicative_expression : multiplicative_expression TIMES unary_expression
                                 | multiplicative_expression DIVIDE unary_expression
                                 | multiplicative_expression MODULO unary_expression'''
    p[0] = _node('binary', p[2], [p[1], p[3]], line=p.lineno(2))

def p_multiplicative_pass(p):
    'multiplicative_expression : unary_expression'
    p[0] = p[1]

def p_unary_prefix(p):
    '''unary_expression : INCREMENT unary_expression
                        | DECREMENT unary_expression
                        | MINUS unary_expression %prec UMINUS
                        | NOT unary_expression
                        | BITNOT unary_expression
                        | BITAND unary_expression
                        | TIMES unary_expression'''
    p[0] = _node('unary', p[1], [p[2]], line=p.lineno(1))

def p_unary_sizeof(p):
    'unary_expression : SIZEOF LPAREN type_specifier RPAREN'
    p[0] = _node('sizeof', 'sizeof', [p[3]], line=p.lineno(1))

def p_unary_pass(p):
    'unary_expression : postfix_expression'
    p[0] = p[1]

def p_postfix_call(p):
    'postfix_expression : IDENTIFIER LPAREN argument_list RPAREN'
    p[0] = _node('call', f'{p[1]}()', p[3], line=p.lineno(1),
                 extra={'name': p[1]})

def p_postfix_call_noargs(p):
    'postfix_expression : IDENTIFIER LPAREN RPAREN'
    p[0] = _node('call', f'{p[1]}()', [], line=p.lineno(1),
                 extra={'name': p[1]})

def p_argument_list(p):
    'argument_list : argument_list COMMA assignment_expression'
    p[0] = p[1] + [p[3]]

def p_argument_list_single(p):
    'argument_list : assignment_expression'
    p[0] = [p[1]]

def p_postfix_index(p):
    'postfix_expression : postfix_expression LBRACKET expression RBRACKET'
    p[0] = _node('index', '[]', [p[1], p[3]], line=p.lineno(2))

def p_postfix_inc(p):
    'postfix_expression : postfix_expression INCREMENT'
    p[0] = _node('unary_post', '++', [p[1]], line=p.lineno(2))

def p_postfix_dec(p):
    'postfix_expression : postfix_expression DECREMENT'
    p[0] = _node('unary_post', '--', [p[1]], line=p.lineno(2))

def p_postfix_dot(p):
    'postfix_expression : postfix_expression DOT IDENTIFIER'
    p[0] = _node('member', f'.{p[3]}', [p[1]], line=p.lineno(2))

def p_postfix_arrow(p):
    'postfix_expression : postfix_expression ARROW IDENTIFIER'
    p[0] = _node('member', f'->{p[3]}', [p[1]], line=p.lineno(2))

def p_postfix_pass(p):
    'postfix_expression : primary_expression'
    p[0] = p[1]

def p_primary_ident(p):
    'primary_expression : IDENTIFIER'
    p[0] = _node('identifier', p[1], [], line=p.lineno(1), extra={'name': p[1]})

def p_primary_int(p):
    'primary_expression : INT_CONST'
    p[0] = _node('int_const', str(p[1]), [], line=p.lineno(1), extra={'value': p[1]})

def p_primary_float(p):
    'primary_expression : FLOAT_CONST'
    p[0] = _node('float_const', str(p[1]), [], line=p.lineno(1), extra={'value': p[1]})

def p_primary_char(p):
    'primary_expression : CHAR_CONST'
    p[0] = _node('char_const', p[1], [], line=p.lineno(1))

def p_primary_string(p):
    'primary_expression : STRING_LITERAL'
    p[0] = _node('string_const', p[1], [], line=p.lineno(1))

def p_primary_paren(p):
    'primary_expression : LPAREN expression RPAREN'
    p[0] = _node('paren', '()', [p[2]], line=p.lineno(1))

# ─── Switch case labels ───────────────────────────────────────────────────────

def p_case_label(p):
    'statement : CASE expression COLON statement'
    p[0] = _node('case', 'case', [p[2], p[4]], line=p.lineno(1))

def p_default_label(p):
    'statement : DEFAULT COLON statement'
    p[0] = _node('default', 'default', [p[3]], line=p.lineno(1))

# ─── Error rule ───────────────────────────────────────────────────────────────

_parse_errors = []

def p_error(p):
    if p:
        _parse_errors.append({
            'message': f"Unexpected token '{p.value}'",
            'line': p.lineno,
            'token': str(p.value),
        })
    else:
        _parse_errors.append({
            'message': 'Unexpected end of input',
            'line': None,
            'token': 'EOF',
        })

# ─── Build parser ─────────────────────────────────────────────────────────────

parser = yacc.yacc(debug=False, write_tables=False)


# ─── Public API ──────────────────────────────────────────────────────────────

def parse(source: str) -> dict:
    """
    Parse C source code.
    Returns: {success, parse_tree, errors}
    """
    global _parse_errors
    _node_counter[0] = 0
    _parse_errors = []

    # Clone the lexer that was already built from lexer.py
    from lexer import make_lexer
    lexer_inst = make_lexer()
    lexer_inst.lineno = 1

    try:
        tree = parser.parse(source, lexer=lexer_inst)
    except Exception as e:
        _parse_errors.append({'message': str(e), 'line': None, 'token': ''})
        tree = None

    success = tree is not None and len(_parse_errors) == 0
    return {
        'success': success,
        'parse_tree': tree,
        'errors': _parse_errors[:],
    }
