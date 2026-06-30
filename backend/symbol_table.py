"""
symbol_table.py — Symbol table builder for Compiler Visualizer
Walks the parse tree and builds a structured symbol table with simulated memory addresses.
"""

_BASE_ADDRESS = 0x1000
_TYPE_SIZES = {
    'char': 1, 'short': 2, 'int': 4, 'long': 8, 'float': 4,
    'double': 8, 'void': 0, 'unsigned': 4, 'signed': 4,
    'char*': 8, 'int*': 8, 'float*': 8, 'double*': 8,
    'unsigned int': 4, 'long int': 8, 'short int': 2,
    'long long': 8, 'unsigned long': 8,
}


def _size_of(type_str: str) -> int:
    if not type_str:
        return 4
    t = type_str.lower().strip()
    if '[]' in t:
        base = t.replace('[]', '').strip()
        return _TYPE_SIZES.get(base, 4) * 10  # assume array[10]
    if '*' in t:
        return 8  # pointer
    return _TYPE_SIZES.get(t, 4)


class SymbolTableBuilder:
    def __init__(self):
        self.entries = []
        self._scope_stack = ['global']
        self._address = _BASE_ADDRESS
        self._seen = {}  # (name, scope) -> entry

    def _current_scope(self):
        return '::'.join(self._scope_stack)

    def _add(self, name, type_str, line, kind='variable', value=None):
        scope = self._current_scope()
        key = (name, scope)
        if key in self._seen:
            return  # already added (handles duplicates gracefully)

        size = _size_of(type_str)
        addr = f'0x{self._address:04X}'
        self._address += size

        entry = {
            'identifier': name,
            'type': type_str or 'int',
            'scope': scope,
            'line': line,
            'address': addr,
            'value': str(value) if value is not None else '—',
            'size': size,
            'kind': kind,
        }
        self.entries.append(entry)
        self._seen[key] = entry

    def _push_scope(self, name):
        self._scope_stack.append(name)

    def _pop_scope(self):
        if len(self._scope_stack) > 1:
            self._scope_stack.pop()

    def _walk(self, node, enclosing_type=None):
        if not isinstance(node, dict):
            return
        kind = node.get('kind', '')
        line = node.get('line')
        children = node.get('children', [])

        if kind == 'function':
            name = node.get('name', '?')
            ret_type = node.get('return_type', 'void')
            self._push_scope(name)
            self._add(name, ret_type + '()', line, kind='function')
            for child in children:
                self._walk(child)
            self._pop_scope()

        elif kind == 'declaration':
            type_node = children[0] if children else None
            type_str = type_node['label'] if type_node else 'int'
            for child in children[1:]:
                self._walk(child, enclosing_type=type_str)

        elif kind == 'init_declarator':
            dec = children[0] if children else None
            init = children[1] if len(children) > 1 else None
            if dec:
                dkind = dec.get('kind', '')
                name = dec.get('name')
                if name:
                    actual_type = enclosing_type or 'int'
                    if dkind == 'array_declarator':
                        actual_type += '[]'
                    elif dkind == 'pointer_declarator':
                        actual_type += '*'
                    val = None
                    if init:
                        v = init.get('value')
                        if v is not None:
                            val = v
                        elif init.get('label'):
                            val = init['label']
                    self._add(name, actual_type, line or dec.get('line'), value=val)

        elif kind in ('declarator', 'array_declarator', 'pointer_declarator'):
            name = node.get('name')
            if name and enclosing_type:
                actual_type = enclosing_type
                if kind == 'array_declarator':
                    actual_type += '[]'
                elif kind == 'pointer_declarator':
                    actual_type += '*'
                self._add(name, actual_type, line)

        elif kind == 'param':
            type_node = children[0] if children else None
            dec_node = children[1] if len(children) > 1 else None
            type_str = type_node['label'] if type_node else 'int'
            if dec_node:
                name = dec_node.get('name')
                if name:
                    self._add(name, type_str, dec_node.get('line', line), kind='parameter')

        elif kind == 'block':
            self._push_scope('block')
            for child in children:
                self._walk(child)
            self._pop_scope()

        elif kind == 'for_init':
            type_node = children[0] if children else None
            type_str = type_node['label'] if type_node else 'int'
            for child in children[1:]:
                self._walk(child, enclosing_type=type_str)

        else:
            for child in children:
                self._walk(child)


def build_symbol_table(parse_tree: dict) -> dict:
    """
    Build the symbol table from the parse tree.
    Returns: {entries, count}
    """
    builder = SymbolTableBuilder()
    if parse_tree:
        builder._walk(parse_tree)
    return {
        'entries': builder.entries,
        'count': len(builder.entries),
    }
