"""
optimizer.py — TAC optimizer for Compiler Visualizer
Applies multiple optimization passes and annotates each change.
"""
import re
import copy


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _is_number(s):
    try:
        float(s)
        return True
    except (ValueError, TypeError):
        return False


def _eval_const(left, op, right):
    """Evaluate a constant binary expression. Returns result or None."""
    try:
        l, r = float(left), float(right)
        if op == '+':   result = l + r
        elif op == '-': result = l - r
        elif op == '*': result = l * r
        elif op == '/' and r != 0: result = l / r
        elif op == '%' and r != 0: result = int(l) % int(r)
        else: return None
        # Keep as int if whole number
        return str(int(result)) if result == int(result) else str(result)
    except Exception:
        return None


# ─── Pass: Constant Folding ───────────────────────────────────────────────────

def _constant_folding(instructions):
    """t1 = 10 + 20  →  t1 = 30"""
    optimized = []
    applied = []
    pattern = re.compile(r'^(\w+)\s*=\s*(-?[\d.]+)\s*([+\-*/%%])\s*(-?[\d.]+)$')
    for instr in instructions:
        inst = instr['instruction']
        m = pattern.match(inst)
        if m:
            dest, left, op, right = m.group(1), m.group(2), m.group(3), m.group(4)
            result = _eval_const(left, op, right)
            if result is not None:
                new_inst = f'{dest} = {result}'
                applied.append({
                    'name': 'Constant Folding',
                    'before': inst,
                    'after': new_inst,
                    'reason': f'{left} {op} {right} = {result} (compile-time evaluation)',
                })
                optimized.append({**instr, 'instruction': new_inst})
                continue
        optimized.append(instr)
    return optimized, applied


# ─── Pass: Constant Propagation ──────────────────────────────────────────────

def _constant_propagation(instructions):
    """If x = 5, replace all uses of x with 5."""
    const_map = {}
    optimized = []
    applied = []
    assign_pat = re.compile(r'^(\w+)\s*=\s*(-?[\d.]+)$')

    for instr in instructions:
        inst = instr['instruction']
        m = assign_pat.match(inst)
        if m:
            dest, val = m.group(1), m.group(2)
            const_map[dest] = val
            optimized.append(instr)
            continue

        # Replace occurrences of known constants (but not in LHS)
        new_inst = inst
        changed = False
        for var, val in const_map.items():
            # Replace var in RHS (after =) only
            if '=' in new_inst:
                lhs, rhs = new_inst.split('=', 1)
                new_rhs = re.sub(r'\b' + re.escape(var) + r'\b', val, rhs)
                if new_rhs != rhs:
                    new_inst = lhs + '=' + new_rhs
                    changed = True
            else:
                replaced = re.sub(r'\b' + re.escape(var) + r'\b', val, new_inst)
                if replaced != new_inst:
                    new_inst = replaced
                    changed = True

            if changed:
                applied.append({
                    'name': 'Constant Propagation',
                    'before': inst,
                    'after': new_inst,
                    'reason': f"'{var}' is known to be {val}",
                })
                break

        # If dest is assigned non-constant, remove from map
        m2 = re.match(r'^(\w+)\s*=', new_inst)
        if m2:
            dest = m2.group(1).strip()
            if dest in const_map and not assign_pat.match(new_inst):
                del const_map[dest]

        optimized.append({**instr, 'instruction': new_inst})

    return optimized, applied


# ─── Pass: Copy Propagation ───────────────────────────────────────────────────

def _copy_propagation(instructions):
    """If t1 = x, replace uses of t1 with x (when x is a simple variable)."""
    copy_map = {}
    optimized = []
    applied = []
    copy_pat = re.compile(r'^(\w+)\s*=\s*(\w+)$')

    for instr in instructions:
        inst = instr['instruction']
        m = copy_pat.match(inst)
        if m:
            dest, src = m.group(1), m.group(2)
            if not _is_number(src):
                copy_map[dest] = src
        optimized.append(instr)

    # Second pass: replace copies
    result = []
    for instr in optimized:
        inst = instr['instruction']
        new_inst = inst
        changed = False
        for var, src in copy_map.items():
            if '=' in new_inst:
                lhs, rhs = new_inst.split('=', 1)
                if lhs.strip() != var:  # don't replace LHS
                    new_rhs = re.sub(r'\b' + re.escape(var) + r'\b', src, rhs)
                    if new_rhs != rhs:
                        new_inst = lhs + '=' + new_rhs
                        changed = True
                        break
        if changed:
            applied.append({
                'name': 'Copy Propagation',
                'before': inst,
                'after': new_inst,
                'reason': f"Substituting copy of variable",
            })
        result.append({**instr, 'instruction': new_inst})

    return result, applied


# ─── Pass: Dead Code Elimination ─────────────────────────────────────────────

def _dead_code_elimination(instructions):
    """Remove assignments to temporaries that are never used."""
    # Count uses of each variable
    use_count = {}
    temp_pat = re.compile(r'\bt\d+\b')
    assign_pat = re.compile(r'^(t\d+)\s*=')

    for instr in instructions:
        inst = instr['instruction']
        temps = temp_pat.findall(inst)
        for t in temps:
            if t not in use_count:
                use_count[t] = 0

    for instr in instructions:
        inst = instr['instruction']
        m = assign_pat.match(inst)
        if m:
            dest = m.group(1)
            # Count uses (excluding the assignment itself)
            rest = inst[m.end():]
            for t in temp_pat.findall(rest):
                use_count[t] = use_count.get(t, 0) + 1
        else:
            for t in temp_pat.findall(inst):
                use_count[t] = use_count.get(t, 0) + 1

    # Eliminate dead temporaries
    optimized = []
    applied = []
    for instr in instructions:
        inst = instr['instruction']
        m = assign_pat.match(inst)
        if m:
            dest = m.group(1)
            if use_count.get(dest, 0) == 0:
                applied.append({
                    'name': 'Dead Code Elimination',
                    'before': inst,
                    'after': '(removed)',
                    'reason': f"'{dest}' is assigned but never used",
                })
                continue  # skip this instruction
        optimized.append(instr)

    return optimized, applied


# ─── Pass: Common Subexpression Elimination ───────────────────────────────────

def _cse(instructions):
    """t1 = a + b; t2 = a + b → t2 = t1"""
    expr_map = {}  # expr_str → temp_var
    optimized = []
    applied = []
    expr_pat = re.compile(r'^(\w+)\s*=\s*(\w+)\s*([+\-*/%%])\s*(\w+)$')

    for instr in instructions:
        inst = instr['instruction']
        m = expr_pat.match(inst)
        if m:
            dest, left, op, right = m.group(1), m.group(2), m.group(3), m.group(4)
            expr_key = f'{left} {op} {right}'
            if expr_key in expr_map:
                prev_temp = expr_map[expr_key]
                new_inst = f'{dest} = {prev_temp}'
                applied.append({
                    'name': 'Common Subexpression Elimination',
                    'before': inst,
                    'after': new_inst,
                    'reason': f"'{expr_key}' already computed as '{prev_temp}'",
                })
                optimized.append({**instr, 'instruction': new_inst})
                continue
            else:
                expr_map[expr_key] = dest
        optimized.append(instr)

    return optimized, applied


# ─── Pass: Algebraic Simplification ──────────────────────────────────────────

def _algebraic_simplification(instructions):
    """x + 0 → x, x * 1 → x, x * 0 → 0, x - 0 → x, x / 1 → x"""
    optimized = []
    applied = []
    pat = re.compile(r'^(\w+)\s*=\s*(\w+)\s*([+\-*/])\s*(\w+)$')

    for instr in instructions:
        inst = instr['instruction']
        m = pat.match(inst)
        if m:
            dest, left, op, right = m.group(1), m.group(2), m.group(3), m.group(4)
            new_inst = None
            reason = None

            if op == '+':
                if right == '0': new_inst, reason = f'{dest} = {left}', 'x + 0 = x'
                elif left == '0': new_inst, reason = f'{dest} = {right}', '0 + x = x'
            elif op == '-':
                if right == '0': new_inst, reason = f'{dest} = {left}', 'x - 0 = x'
                elif left == right: new_inst, reason = f'{dest} = 0', 'x - x = 0'
            elif op == '*':
                if right == '1': new_inst, reason = f'{dest} = {left}', 'x * 1 = x'
                elif left == '1': new_inst, reason = f'{dest} = {right}', '1 * x = x'
                elif right == '0' or left == '0': new_inst, reason = f'{dest} = 0', 'x * 0 = 0'
            elif op == '/':
                if right == '1': new_inst, reason = f'{dest} = {left}', 'x / 1 = x'
                elif left == right and left != '0': new_inst, reason = f'{dest} = 1', 'x / x = 1'

            if new_inst:
                applied.append({
                    'name': 'Algebraic Simplification',
                    'before': inst,
                    'after': new_inst,
                    'reason': reason,
                })
                optimized.append({**instr, 'instruction': new_inst})
                continue
        optimized.append(instr)

    return optimized, applied


# ─── Pass: Redundant Assignment Removal ───────────────────────────────────────

def _redundant_assignment_removal(instructions):
    """Remove: a = a"""
    optimized = []
    applied = []
    pat = re.compile(r'^(\w+)\s*=\s*(\w+)$')

    for instr in instructions:
        inst = instr['instruction']
        m = pat.match(inst)
        if m and m.group(1) == m.group(2):
            applied.append({
                'name': 'Redundant Assignment Removal',
                'before': inst,
                'after': '(removed)',
                'reason': f"Self-assignment '{m.group(1)} = {m.group(1)}' is redundant",
            })
            continue
        optimized.append(instr)

    return optimized, applied


# ─── Pass: Strength Reduction ─────────────────────────────────────────────────

def _strength_reduction(instructions):
    """x * 2 → x + x, x * 4 → x << 2, etc."""
    optimized = []
    applied = []
    pat = re.compile(r'^(\w+)\s*=\s*(\w+)\s*\*\s*(\d+)$')
    powers = {2: 1, 4: 2, 8: 3, 16: 4}

    for instr in instructions:
        inst = instr['instruction']
        m = pat.match(inst)
        if m:
            dest, var, mul = m.group(1), m.group(2), int(m.group(3))
            if mul == 2:
                new_inst = f'{dest} = {var} + {var}'
                applied.append({
                    'name': 'Strength Reduction',
                    'before': inst,
                    'after': new_inst,
                    'reason': 'Multiplication by 2 replaced with addition',
                })
                optimized.append({**instr, 'instruction': new_inst})
                continue
            elif mul in powers:
                shift = powers[mul]
                new_inst = f'{dest} = {var} << {shift}'
                applied.append({
                    'name': 'Strength Reduction',
                    'before': inst,
                    'after': new_inst,
                    'reason': f'Multiplication by {mul} replaced with left shift by {shift}',
                })
                optimized.append({**instr, 'instruction': new_inst})
                continue
        optimized.append(instr)

    return optimized, applied


# ─── Main optimizer ──────────────────────────────────────────────────────────

PASSES = [
    _constant_folding,
    _constant_propagation,
    _algebraic_simplification,
    _strength_reduction,
    _cse,
    _copy_propagation,
    _dead_code_elimination,
    _redundant_assignment_removal,
]


def optimize(tac_result: dict) -> dict:
    """
    Apply all optimization passes to the TAC.
    Returns: {original, optimized, optimizations, count}
    """
    original = copy.deepcopy(tac_result.get('instructions', []))
    instructions = copy.deepcopy(original)
    all_optimizations = []

    for pass_fn in PASSES:
        instructions, applied = pass_fn(instructions)
        all_optimizations.extend(applied)

    # Re-index
    for i, instr in enumerate(instructions):
        instr['index'] = i + 1

    return {
        'original': original,
        'optimized': instructions,
        'optimizations': all_optimizations,
        'count': len(all_optimizations),
        'original_count': len(original),
        'optimized_count': len(instructions),
        'reduction': len(original) - len(instructions),
    }
