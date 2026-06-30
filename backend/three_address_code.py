"""
three_address_code.py — TAC generator for Compiler Visualizer
Generates Three Address Code from the AST/parse tree.
"""

class TACGenerator:
    def __init__(self):
        self.instructions = []
        self._temp_count = 0
        self._label_count = 0

    def _new_temp(self):
        self._temp_count += 1
        return f't{self._temp_count}'

    def _new_label(self):
        self._label_count += 1
        return f'L{self._label_count}'

    def _emit(self, instr, source_line=None, kind='instruction'):
        self.instructions.append({
            'index': len(self.instructions) + 1,
            'instruction': instr,
            'source_line': source_line,
            'kind': kind,  # instruction | label | comment
        })
        return instr

    def generate(self, node) -> str:
        """Generate TAC for a node. Returns the result name/temp."""
        if not isinstance(node, dict):
            return None
        kind = node.get('kind', '')
        line = node.get('line')
        children = node.get('children', [])

        if kind == 'program':
            for child in children:
                self.generate(child)
            return None

        elif kind == 'function':
            name = node.get('name', '?')
            ret_type = node.get('return_type', 'void')
            self._emit(f'# function {ret_type} {name}()', line, kind='comment')
            self._emit(f'BeginFunc {name}', line, kind='instruction')
            for child in children:
                self.generate(child)
            self._emit(f'EndFunc {name}', line, kind='instruction')
            return None

        elif kind == 'block':
            for child in children:
                self.generate(child)
            return None

        elif kind == 'declaration':
            type_node = children[0] if children else None
            type_str = type_node['label'] if type_node else 'int'
            for child in children[1:]:
                self._gen_decl(child, type_str, line)
            return None

        elif kind == 'init_declarator':
            dec = children[0] if children else None
            init = children[1] if len(children) > 1 else None
            name = dec.get('name') if dec else None
            if name and init:
                val = self.generate(init)
                self._emit(f'{name} = {val}', line)
            return None

        elif kind == 'assign':
            lhs = self.generate(children[0]) if children else '?'
            rhs = self.generate(children[1]) if len(children) > 1 else '?'
            op = node.get('label', '=')
            if op == '=':
                self._emit(f'{lhs} = {rhs}', line)
            else:
                # compound assignment: a += b → a = a + b
                base_op = op[:-1]
                t = self._new_temp()
                self._emit(f'{t} = {lhs} {base_op} {rhs}', line)
                self._emit(f'{lhs} = {t}', line)
            return lhs

        elif kind == 'binary':
            op = node.get('label', '?')
            left = self.generate(children[0]) if children else '?'
            right = self.generate(children[1]) if len(children) > 1 else '?'
            t = self._new_temp()
            self._emit(f'{t} = {left} {op} {right}', line)
            return t

        elif kind == 'unary':
            op = node.get('label', '?')
            operand = self.generate(children[0]) if children else '?'
            t = self._new_temp()
            self._emit(f'{t} = {op}{operand}', line)
            return t

        elif kind == 'unary_post':
            op = node.get('label', '?')
            operand = self.generate(children[0]) if children else '?'
            t = self._new_temp()
            self._emit(f'{t} = {operand}', line)  # save old value
            if op == '++':
                self._emit(f'{operand} = {operand} + 1', line)
            else:
                self._emit(f'{operand} = {operand} - 1', line)
            return t

        elif kind == 'identifier':
            return node.get('name', node.get('label', '?'))

        elif kind in ('int_const', 'float_const', 'char_const'):
            return node.get('label', '0')

        elif kind == 'string_const':
            return node.get('label', '""')

        elif kind == 'call':
            name = node.get('name', '?')
            args = [self.generate(c) for c in children]
            for arg in args:
                self._emit(f'PushParam {arg}', line)
            t = self._new_temp()
            self._emit(f'{t} = Call {name}, {len(args)}', line)
            if args:
                self._emit(f'PopParams {len(args) * 4}', line)
            return t

        elif kind == 'return':
            if children:
                val = self.generate(children[0])
                self._emit(f'Return {val}', line)
            else:
                self._emit('Return', line)
            return None

        elif kind == 'if':
            cond = self.generate(children[0]) if children else '?'
            l_false = self._new_label()
            l_end = self._new_label()
            self._emit(f'IfFalse {cond} goto {l_false}', line)
            if len(children) > 1:
                self.generate(children[1])
            self._emit(f'goto {l_end}', line)
            self._emit(f'{l_false}:', line, kind='label')
            self._emit(f'{l_end}:', line, kind='label')
            return None

        elif kind == 'if_else':
            cond = self.generate(children[0]) if children else '?'
            l_false = self._new_label()
            l_end = self._new_label()
            self._emit(f'IfFalse {cond} goto {l_false}', line)
            if len(children) > 1:
                self.generate(children[1])  # true branch
            self._emit(f'goto {l_end}', line)
            self._emit(f'{l_false}:', line, kind='label')
            if len(children) > 2:
                self.generate(children[2])  # false branch
            self._emit(f'{l_end}:', line, kind='label')
            return None

        elif kind == 'while':
            l_start = self._new_label()
            l_end = self._new_label()
            self._emit(f'{l_start}:', line, kind='label')
            cond = self.generate(children[0]) if children else '?'
            self._emit(f'IfFalse {cond} goto {l_end}', line)
            if len(children) > 1:
                self.generate(children[1])
            self._emit(f'goto {l_start}', line)
            self._emit(f'{l_end}:', line, kind='label')
            return None

        elif kind == 'do_while':
            l_start = self._new_label()
            l_cond = self._new_label()
            self._emit(f'{l_start}:', line, kind='label')
            if children:
                self.generate(children[0])
            self._emit(f'{l_cond}:', line, kind='label')
            cond = self.generate(children[1]) if len(children) > 1 else '?'
            self._emit(f'If {cond} goto {l_start}', line)
            return None

        elif kind == 'for':
            # children: [init, condition, update, body]
            if children:
                self.generate(children[0])
            l_start = self._new_label()
            l_end = self._new_label()
            self._emit(f'{l_start}:', line, kind='label')
            if len(children) > 1:
                cond = self.generate(children[1])
                self._emit(f'IfFalse {cond} goto {l_end}', line)
            if len(children) > 3:
                self.generate(children[3])  # body
            if len(children) > 2:
                self.generate(children[2])  # update
            self._emit(f'goto {l_start}', line)
            self._emit(f'{l_end}:', line, kind='label')
            return None

        elif kind == 'switch':
            val = self.generate(children[0]) if children else '?'
            self._emit(f'Switch {val}', line)
            if len(children) > 1:
                self.generate(children[1])
            return None

        elif kind == 'case':
            case_val = self.generate(children[0]) if children else '?'
            l = self._new_label()
            self._emit(f'Case {case_val}: goto {l}', line)
            self._emit(f'{l}:', line, kind='label')
            if len(children) > 1:
                self.generate(children[1])
            return None

        elif kind == 'default':
            l = self._new_label()
            self._emit(f'Default: goto {l}', line)
            self._emit(f'{l}:', line, kind='label')
            if children:
                self.generate(children[0])
            return None

        elif kind == 'break':
            self._emit('goto break_target', line)
            return None

        elif kind == 'continue':
            self._emit('goto continue_target', line)
            return None

        elif kind == 'index':
            base = self.generate(children[0]) if children else '?'
            idx = self.generate(children[1]) if len(children) > 1 else '0'
            t = self._new_temp()
            self._emit(f'{t} = {base}[{idx}]', line)
            return t

        elif kind == 'member':
            base = self.generate(children[0]) if children else '?'
            member = node.get('label', '?')
            t = self._new_temp()
            self._emit(f'{t} = {base}{member}', line)
            return t

        elif kind == 'ternary':
            cond = self.generate(children[0]) if children else '?'
            l_true = self._new_label()
            l_end = self._new_label()
            t = self._new_temp()
            self._emit(f'IfFalse {cond} goto {l_true}', line)
            val_true = self.generate(children[1]) if len(children) > 1 else '?'
            self._emit(f'{t} = {val_true}', line)
            self._emit(f'goto {l_end}', line)
            self._emit(f'{l_true}:', line, kind='label')
            val_false = self.generate(children[2]) if len(children) > 2 else '?'
            self._emit(f'{t} = {val_false}', line)
            self._emit(f'{l_end}:', line, kind='label')
            return t

        elif kind == 'sizeof':
            return '4'  # simplified

        elif kind == 'paren':
            return self.generate(children[0]) if children else '?'

        elif kind in ('expr_stmt', 'empty_stmt', 'empty', 'seq', 'for_init'):
            for child in children:
                self.generate(child)
            return None

        else:
            for child in children:
                self.generate(child)
            return None

    def _gen_decl(self, node, type_str, line):
        if not isinstance(node, dict):
            return
        kind = node.get('kind', '')
        children = node.get('children', [])

        if kind == 'init_declarator':
            dec = children[0] if children else None
            init = children[1] if len(children) > 1 else None
            name = dec.get('name') if dec else None
            if name:
                self._emit(f'# declare {type_str} {name}', line, kind='comment')
                if init:
                    val = self.generate(init)
                    self._emit(f'{name} = {val}', line)
        elif kind in ('declarator', 'array_declarator', 'pointer_declarator'):
            name = node.get('name')
            if name:
                self._emit(f'# declare {type_str} {name}', line, kind='comment')


def generate_tac(parse_tree: dict) -> dict:
    """
    Generate Three Address Code from the parse tree.
    Returns: {instructions, count}
    """
    gen = TACGenerator()
    if parse_tree:
        gen.generate(parse_tree)
    return {
        'instructions': gen.instructions,
        'count': len(gen.instructions),
    }
