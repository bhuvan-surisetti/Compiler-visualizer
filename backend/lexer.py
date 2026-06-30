"""
lexer.py — PLY-based C lexer for Compiler Visualizer
Tokenizes a subset of C and returns structured token data.
"""
import ply.lex as lex

# ─── Reserved Keywords ───────────────────────────────────────────────────────

reserved = {
    'int': 'INT', 'char': 'CHAR', 'float': 'FLOAT', 'double': 'DOUBLE',
    'void': 'VOID', 'return': 'RETURN', 'if': 'IF', 'else': 'ELSE',
    'while': 'WHILE', 'for': 'FOR', 'do': 'DO', 'switch': 'SWITCH',
    'case': 'CASE', 'default': 'DEFAULT', 'break': 'BREAK',
    'continue': 'CONTINUE', 'struct': 'STRUCT', 'typedef': 'TYPEDEF',
    'unsigned': 'UNSIGNED', 'signed': 'SIGNED', 'long': 'LONG',
    'short': 'SHORT', 'const': 'CONST', 'static': 'STATIC',
    'extern': 'EXTERN', 'sizeof': 'SIZEOF',
}

# ─── Token List ───────────────────────────────────────────────────────────────

tokens = list(reserved.values()) + [
    # Identifiers / Literals
    'IDENTIFIER', 'INT_CONST', 'FLOAT_CONST', 'CHAR_CONST', 'STRING_LITERAL',

    # Operators
    'PLUS', 'MINUS', 'TIMES', 'DIVIDE', 'MODULO',
    'AND', 'OR', 'NOT',
    'BITAND', 'BITOR', 'BITXOR', 'BITNOT', 'LSHIFT', 'RSHIFT',
    'EQ', 'NEQ', 'LT', 'GT', 'LEQ', 'GEQ',
    'ASSIGN',
    'PLUS_ASSIGN', 'MINUS_ASSIGN', 'TIMES_ASSIGN', 'DIVIDE_ASSIGN', 'MOD_ASSIGN',
    'INCREMENT', 'DECREMENT',
    'ARROW', 'DOT',
    'QUESTION', 'COLON',

    # Delimiters
    'LPAREN', 'RPAREN', 'LBRACE', 'RBRACE', 'LBRACKET', 'RBRACKET',
    'SEMICOLON', 'COMMA',

    # Comments
    'COMMENT', 'BLOCK_COMMENT',
]

# ─── Simple token rules ───────────────────────────────────────────────────────

t_PLUS          = r'\+'
t_MINUS         = r'-'
t_TIMES         = r'\*'
t_DIVIDE        = r'/'
t_MODULO        = r'%'

t_AND           = r'&&'
t_OR            = r'\|\|'
t_NOT           = r'!'
t_BITAND        = r'&'
t_BITOR         = r'\|'
t_BITXOR        = r'\^'
t_BITNOT        = r'~'
t_LSHIFT        = r'<<'
t_RSHIFT        = r'>>'

t_EQ            = r'=='
t_NEQ           = r'!='
t_LEQ           = r'<='
t_GEQ           = r'>='
t_LT            = r'<'
t_GT            = r'>'

t_PLUS_ASSIGN   = r'\+='
t_MINUS_ASSIGN  = r'-='
t_TIMES_ASSIGN  = r'\*='
t_DIVIDE_ASSIGN = r'/='
t_MOD_ASSIGN    = r'%='
t_INCREMENT     = r'\+\+'
t_DECREMENT     = r'--'
t_ASSIGN        = r'='

t_ARROW         = r'->'
t_DOT           = r'\.'
t_QUESTION      = r'\?'
t_COLON         = r':'

t_LPAREN        = r'\('
t_RPAREN        = r'\)'
t_LBRACE        = r'\{'
t_RBRACE        = r'\}'
t_LBRACKET      = r'\['
t_RBRACKET      = r'\]'
t_SEMICOLON     = r';'
t_COMMA         = r','

# ─── Complex token rules ─────────────────────────────────────────────────────

def t_BLOCK_COMMENT(t):
    r'/\*(.|\n)*?\*/'
    t.lineno += t.value.count('\n')
    return t

def t_COMMENT(t):
    r'//[^\n]*'
    return t

def t_FLOAT_CONST(t):
    r'\d+\.\d*([eE][+-]?\d+)?[fF]?|\d+[eE][+-]?\d+[fF]?'
    t.value = float(t.value.rstrip('fF'))
    return t

def t_INT_CONST(t):
    r'0[xX][0-9a-fA-F]+|0[0-7]*|\d+'
    t.value = int(t.value, 0)
    return t

def t_CHAR_CONST(t):
    r"'(\\.|[^\\'])'"
    return t

def t_STRING_LITERAL(t):
    r'"(\\.|[^\\"])*"'
    return t

def t_IDENTIFIER(t):
    r'[a-zA-Z_][a-zA-Z0-9_]*'
    t.type = reserved.get(t.value, 'IDENTIFIER')
    return t

def t_newline(t):
    r'\n+'
    t.lexer.lineno += len(t.value)

t_ignore = ' \t\r'

def t_error(t):
    t.lexer.skip(1)


# ─── Token type classification ────────────────────────────────────────────────

KEYWORD_TYPES = set(reserved.values())
OPERATOR_TOKENS = {
    'PLUS', 'MINUS', 'TIMES', 'DIVIDE', 'MODULO',
    'AND', 'OR', 'NOT', 'BITAND', 'BITOR', 'BITXOR', 'BITNOT',
    'LSHIFT', 'RSHIFT', 'EQ', 'NEQ', 'LT', 'GT', 'LEQ', 'GEQ',
    'ASSIGN', 'PLUS_ASSIGN', 'MINUS_ASSIGN', 'TIMES_ASSIGN',
    'DIVIDE_ASSIGN', 'MOD_ASSIGN', 'INCREMENT', 'DECREMENT',
    'ARROW', 'DOT', 'QUESTION',
}
SEPARATOR_TOKENS = {
    'LPAREN', 'RPAREN', 'LBRACE', 'RBRACE',
    'LBRACKET', 'RBRACKET', 'SEMICOLON', 'COMMA', 'COLON',
}
CONSTANT_TOKENS = {'INT_CONST', 'FLOAT_CONST', 'CHAR_CONST', 'STRING_LITERAL'}


def _friendly_type(tok_type):
    if tok_type in KEYWORD_TYPES:
        return 'Keyword'
    if tok_type == 'IDENTIFIER':
        return 'Identifier'
    if tok_type in CONSTANT_TOKENS:
        return 'Constant'
    if tok_type in OPERATOR_TOKENS:
        return 'Operator'
    if tok_type in SEPARATOR_TOKENS:
        return 'Separator'
    if tok_type in ('COMMENT', 'BLOCK_COMMENT'):
        return 'Comment'
    return tok_type.title()


# ─── Build master lexer once at import time ──────────────────────────────────

_master_lexer = lex.lex()


def make_lexer():
    """Return a fresh clone of the master lexer (safe to use in the parser)."""
    return _master_lexer.clone()


# ─── Public API ──────────────────────────────────────────────────────────────

def tokenize(source: str) -> dict:
    """
    Tokenize a C source string.
    Returns a dict with `tokens` list and `stats` dict.
    """
    lexer = make_lexer()
    lexer.lineno = 1
    lexer.input(source)

    token_list = []
    num = 0
    stats = {
        'total': 0,
        'keywords': 0,
        'identifiers': 0,
        'constants': 0,
        'operators': 0,
        'separators': 0,
        'comments': 0,
    }
    errors = []

    for tok in lexer:
        num += 1
        ftype = _friendly_type(tok.type)
        lexeme = tok.value if isinstance(tok.value, str) else str(tok.value)

        token_list.append({
            'num': num,
            'lexeme': lexeme,
            'type': ftype,
            'line': tok.lineno,
            'col': tok.lexpos,
        })

        stats['total'] += 1
        if ftype == 'Keyword':       stats['keywords'] += 1
        elif ftype == 'Identifier':  stats['identifiers'] += 1
        elif ftype == 'Constant':    stats['constants'] += 1
        elif ftype == 'Operator':    stats['operators'] += 1
        elif ftype == 'Separator':   stats['separators'] += 1
        elif ftype == 'Comment':     stats['comments'] += 1

    return {'tokens': token_list, 'stats': stats, 'errors': errors}
