"""
ast_generator.py — Converts the PLY parse tree into a clean AST for visualization.
Assigns color-coded node types for the frontend renderer.
"""

# Map parse-tree node kinds to AST visual categories
_KIND_TO_CATEGORY = {
    'program':           'program',
    'function':          'function',
    'block':             'statement',
    'declaration':       'statement',
    'init_declarator':   'statement',
    'for_init':          'statement',
    'param':             'statement',
    'if':                'control',
    'if_else':           'control',
    'while':             'control',
    'do_while':          'control',
    'for':               'control',
    'switch':            'control',
    'case':              'control',
    'default':           'control',
    'return':            'control',
    'break':             'control',
    'continue':          'control',
    'expr_stmt':         'statement',
    'empty_stmt':        'statement',
    'empty':             'statement',
    'assign':            'operator',
    'binary':            'operator',
    'unary':             'operator',
    'unary_post':        'operator',
    'ternary':           'operator',
    'seq':               'operator',
    'index':             'operator',
    'member':            'operator',
    'call':              'call',
    'identifier':        'identifier',
    'declarator':        'identifier',
    'array_declarator':  'identifier',
    'pointer_declarator':'identifier',
    'int_const':         'constant',
    'float_const':       'constant',
    'char_const':        'constant',
    'string_const':      'constant',
    'type':              'type',
    'paren':             'paren',
    'sizeof':            'operator',
    'initializer_list':  'statement',
}

CATEGORY_COLORS = {
    'program':    '#8B5CF6',
    'function':   '#3B82F6',
    'statement':  '#6B7280',
    'control':    '#F59E0B',
    'operator':   '#EF4444',
    'identifier': '#10B981',
    'constant':   '#06B6D4',
    'type':       '#A78BFA',
    'call':       '#F97316',
    'paren':      '#6B7280',
}


def _convert_node(node, depth=0):
    """Recursively convert a parse tree node to an AST node."""
    if node is None:
        return None

    kind = node.get('kind', 'unknown')
    category = _KIND_TO_CATEGORY.get(kind, 'statement')
    color = CATEGORY_COLORS.get(category, '#6B7280')

    children = []
    for child in node.get('children', []):
        if isinstance(child, dict):
            converted = _convert_node(child, depth + 1)
            if converted:
                children.append(converted)
        elif isinstance(child, list):
            for c in child:
                if isinstance(c, dict):
                    converted = _convert_node(c, depth + 1)
                    if converted:
                        children.append(converted)

    ast_node = {
        'id': node['id'],
        'label': node['label'],
        'kind': kind,
        'category': category,
        'color': color,
        'line': node.get('line'),
        'depth': depth,
        'children': children,
    }

    # Carry through extra fields
    for key in ('name', 'value', 'return_type'):
        if key in node:
            ast_node[key] = node[key]

    return ast_node


def generate_ast(parse_tree: dict) -> dict:
    """
    Convert the parse tree dict into a simplified AST for visualization.
    Returns: {ast_root, node_count, depth}
    """
    if not parse_tree:
        return {'ast_root': None, 'node_count': 0, 'depth': 0}

    ast_root = _convert_node(parse_tree)
    node_count = _count_nodes(ast_root)
    max_depth = _max_depth(ast_root)

    return {
        'ast_root': ast_root,
        'node_count': node_count,
        'depth': max_depth,
        'category_colors': CATEGORY_COLORS,
    }


def _count_nodes(node):
    if not node:
        return 0
    return 1 + sum(_count_nodes(c) for c in node.get('children', []))


def _max_depth(node):
    if not node or not node.get('children'):
        return 0
    return 1 + max(_max_depth(c) for c in node['children'])
