"""
semantic.py — Semantic analysis for Compiler Visualizer
Performs scope/type checking on the parse tree and returns structured results.
"""
from typing import Any


class SemanticAnalyzer:
    def __init__(self):
        self.checks = []       # list of check results
        self.errors = []       # error entries
        self.warnings = []     # warning entries
        self.scope_stack = [{}]  # stack of {name: {type, line, used}}
        self.function_table = {}
        self.current_function = None
        self.current_return_type = None

    def _has_return_node(self, node) -> bool:
        if not isinstance(node, dict):
            return False
        if node.get('kind') == 'return':
            return True
        for child in node.get('children', []):
            if self._has_return_node(child):
                return True
        return False

    # ─── Scope helpers ───────────────────────────────────────────────────────

    def _push_scope(self):
        self.scope_stack.append({})

    def _pop_scope(self):
        scope = self.scope_stack.pop()
        # warn about unused variables
        for name, info in scope.items():
            if not info.get('used', False) and info.get('kind') == 'variable':
                self._warn(f"Variable '{name}' declared but never used", info['line'])

    def _declare(self, name, type_str, line, kind='variable', value=None):
        current = self.scope_stack[-1]
        if name in current:
            self._error(f"Duplicate declaration of '{name}'", line)
            return False
        current[name] = {
            'type': type_str,
            'line': line,
            'kind': kind,
            'used': False,
            'value': value,
        }
        self._ok(f"'{name}' declared as {type_str}", line)
        return True

    def _lookup(self, name, line):
        for scope in reversed(self.scope_stack):
            if name in scope:
                scope[name]['used'] = True
                return scope[name]
        self._error(f"Variable '{name}' used but not declared", line)
        return None

    def _scope_depth(self):
        return len(self.scope_stack) - 1

    # ─── Result helpers ──────────────────────────────────────────────────────

    def _ok(self, msg, line=None):
        entry = {'status': 'ok', 'message': msg, 'line': line, 'severity': 'info'}
        self.checks.append(entry)

    def _error(self, msg, line=None):
        entry = {'status': 'error', 'message': msg, 'line': line, 'severity': 'error'}
        self.checks.append(entry)
        self.errors.append(entry)

    def _warn(self, msg, line=None):
        entry = {'status': 'warning', 'message': msg, 'line': line, 'severity': 'warning'}
        self.checks.append(entry)
        self.warnings.append(entry)

    # ─── Type helpers ────────────────────────────────────────────────────────

    NUMERIC_TYPES = {'int', 'float', 'double', 'char', 'long', 'short',
                     'unsigned', 'signed', 'unsigned int', 'long int',
                     'short int', 'long long', 'unsigned long'}

    def _is_numeric(self, t):
        return t and t.lower() in self.NUMERIC_TYPES

    def _types_compatible(self, t1, t2):
        if t1 is None or t2 is None:
            return True
        t1, t2 = t1.lower(), t2.lower()
        if t1 == t2:
            return True
        if self._is_numeric(t1) and self._is_numeric(t2):
            return True
        if t1 == 'void' or t2 == 'void':
            return False
        return True  # permissive default

    # ─── Tree walker ─────────────────────────────────────────────────────────

    def _walk(self, node) -> str:
        """Walk a node, return its inferred type string."""
        if not isinstance(node, dict):
            return None

        kind = node.get('kind', '')
        line = node.get('line')
        children = node.get('children', [])

        if kind == 'program':
            for child in children:
                self._walk(child)
            return None

        elif kind == 'function':
            name = node.get('name', '?')
            ret_type = node.get('return_type', 'void')
            self.function_table[name] = {'return_type': ret_type, 'line': line}
            self._ok(f"Function '{name}' defined with return type '{ret_type}'", line)
            self.current_function = name
            self.current_return_type = ret_type
            self._push_scope()
            for child in children:
                self._walk(child)
            self._pop_scope()

            # Check for missing return statement in non-void function
            if ret_type != 'void' and name != 'main':
                if not self._has_return_node(node):
                    self._warn(f"Control reaches end of non-void function '{name}' without return statement", line)

            self.current_function = None
            self.current_return_type = None
            return ret_type

        elif kind == 'block':
            self._push_scope()
            has_terminated = False
            for child in children:
                if has_terminated:
                    self._warn("Unreachable code detected", child.get('line') if isinstance(child, dict) else line)
                    has_terminated = False # warn once per block
                self._walk(child)
                if isinstance(child, dict) and child.get('kind') in ('return', 'break', 'continue'):
                    has_terminated = True
            self._pop_scope()
            return None

        elif kind == 'declaration':
            type_node = children[0] if children else None
            type_str = type_node['label'] if type_node else 'int'
            for child in children[1:]:
                self._walk_declarator(child, type_str)
            return None

        elif kind == 'init_declarator':
            # children[0] = declarator, children[1] = initializer
            dec = children[0] if len(children) > 0 else None
            init = children[1] if len(children) > 1 else None
            name = dec.get('name') if dec else None
            if name and init:
                init_type = self._walk(init)
                # type checking will have been done in declaration
            return None

        elif kind == 'assign':
            lhs_type = self._walk(children[0]) if children else None
            rhs_type = self._walk(children[1]) if len(children) > 1 else None
            if not self._types_compatible(lhs_type, rhs_type):
                self._error(
                    f"Type mismatch in assignment: cannot assign '{rhs_type}' to '{lhs_type}'",
                    line
                )
            else:
                self._ok(f"Assignment type-compatible ({lhs_type} ← {rhs_type})", line)
            return lhs_type

        elif kind == 'binary':
            op = node.get('label', '?')
            t1 = self._walk(children[0]) if children else None
            t2 = self._walk(children[1]) if len(children) > 1 else None
            
            # Check division/modulo by zero in constant expressions
            if op in ('/', '%') and len(children) > 1:
                rhs = children[1]
                if rhs.get('kind') in ('int_const', 'float_const'):
                    val = rhs.get('value')
                    try:
                        if float(val) == 0.0:
                            self._error("Division by zero in constant expression", line)
                    except (ValueError, TypeError):
                        pass

            if op in ('==', '!=', '<', '>', '<=', '>=', '&&', '||'):
                return 'int'  # boolean result
            if not self._types_compatible(t1, t2):
                self._warn(
                    f"Possible type mismatch in '{op}': '{t1}' and '{t2}'",
                    line
                )
            # coerce to wider type
            if t1 == 'double' or t2 == 'double':
                return 'double'
            if t1 == 'float' or t2 == 'float':
                return 'float'
            return t1 or t2

        elif kind == 'unary':
            return self._walk(children[0]) if children else None

        elif kind == 'unary_post':
            return self._walk(children[0]) if children else None

        elif kind == 'identifier':
            name = node.get('name', node.get('label', ''))
            info = self._lookup(name, line)
            return info['type'] if info else None

        elif kind == 'int_const':
            return 'int'

        elif kind == 'float_const':
            return 'float'

        elif kind == 'char_const':
            return 'char'

        elif kind == 'string_const':
            return 'char*'

        elif kind == 'call':
            name = node.get('name', '')
            # look up in function table (allow unknown = external like printf)
            if name in self.function_table:
                self._ok(f"Function '{name}' called — exists in function table", line)
                return self.function_table[name]['return_type']
            else:
                # might be stdlib, not an error
                self._ok(f"Function '{name}' called (external or forward declaration)", line)
                return 'int'

        elif kind == 'return':
            ret_type = self._walk(children[0]) if children else 'void'
            if self.current_return_type:
                if not self._types_compatible(self.current_return_type, ret_type):
                    self._error(
                        f"Return type mismatch: function expects '{self.current_return_type}', "
                        f"got '{ret_type}'",
                        line
                    )
                else:
                    self._ok(
                        f"Return type '{ret_type}' matches function return type "
                        f"'{self.current_return_type}'",
                        line
                    )
            return ret_type

        elif kind in ('if', 'if_else', 'while', 'do_while', 'for', 'switch'):
            for child in children:
                self._walk(child)
            return None

        elif kind in ('break', 'continue'):
            return None

        elif kind == 'case':
            for child in children:
                self._walk(child)
            return None

        elif kind == 'default':
            for child in children:
                self._walk(child)
            return None

        elif kind == 'index':
            base_type = self._walk(children[0]) if children else None
            idx_type = self._walk(children[1]) if len(children) > 1 else None
            if idx_type and not self._is_numeric(idx_type):
                self._error("Array index must be an integer expression", line)
            # strip one pointer level
            return base_type.rstrip('*[]') if base_type else base_type

        elif kind == 'param':
            type_node = children[0] if children else None
            dec_node = children[1] if len(children) > 1 else None
            type_str = type_node['label'] if type_node else 'int'
            if dec_node:
                name = dec_node.get('name')
                if name:
                    self._declare(name, type_str, dec_node.get('line', line), kind='parameter')
            return type_str

        elif kind == 'type':
            return node.get('label', 'int')

        elif kind == 'sizeof':
            return 'int'

        elif kind == 'paren':
            return self._walk(children[0]) if children else None

        elif kind == 'ternary':
            t2 = self._walk(children[1]) if len(children) > 1 else None
            t3 = self._walk(children[2]) if len(children) > 2 else None
            return t2 or t3

        elif kind in ('expr_stmt', 'empty_stmt', 'empty', 'for_init'):
            for child in children:
                self._walk(child)
            return None

        elif kind == 'seq':
            has_terminated = False
            for child in children:
                if has_terminated:
                    self._warn("Unreachable code detected", child.get('line') if isinstance(child, dict) else line)
                    has_terminated = False # warn once
                self._walk(child)
                if isinstance(child, dict) and child.get('kind') in ('return', 'break', 'continue'):
                    has_terminated = True
            return None

        elif kind in ('declarator', 'array_declarator', 'pointer_declarator'):
            return None

        elif kind in ('member', 'arrow'):
            return self._walk(children[0]) if children else None

        elif kind == 'initializer_list':
            for child in children:
                self._walk(child)
            return None

        else:
            for child in children:
                self._walk(child)
            return None

    def _walk_declarator(self, node, type_str):
        """Declare a variable from a declarator or init_declarator node."""
        if not isinstance(node, dict):
            return
        kind = node.get('kind', '')
        line = node.get('line')
        children = node.get('children', [])

        if kind == 'init_declarator':
            dec = children[0] if children else None
            init = children[1] if len(children) > 1 else None
            name = dec.get('name') if dec else None
            if name:
                init_type = self._walk(init) if init else None
                self._declare(name, type_str, line)
                if init_type and not self._types_compatible(type_str, init_type):
                    self._warn(
                        f"Initializer type '{init_type}' may not match declared type '{type_str}'",
                        line
                    )
        elif kind in ('declarator', 'array_declarator', 'pointer_declarator'):
            name = node.get('name')
            if name:
                actual_type = type_str + ('[]' if kind == 'array_declarator' else
                                          ('*' if kind == 'pointer_declarator' else ''))
                self._declare(name, actual_type, line)


def analyze(parse_tree: dict) -> dict:
    """
    Run semantic analysis on the parse tree.
    Returns: {checks, errors, warnings, has_errors}
    """
    analyzer = SemanticAnalyzer()
    if parse_tree:
        analyzer._walk(parse_tree)
    return {
        'checks': analyzer.checks,
        'errors': analyzer.errors,
        'warnings': analyzer.warnings,
        'has_errors': len(analyzer.errors) > 0,
        'function_table': {
            name: info for name, info in analyzer.function_table.items()
        },
    }
