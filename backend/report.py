"""
report.py — Final report aggregator for Compiler Visualizer
"""
import time


def generate_report(tokens_result, parse_result, semantic_result,
                    symbol_table_result, tac_result, opt_result,
                    start_time) -> dict:
    elapsed_ms = round((time.time() - start_time) * 1000, 2)

    tokens = tokens_result.get('tokens', [])
    stats = tokens_result.get('stats', {})
    entries = symbol_table_result.get('entries', [])
    instructions = tac_result.get('instructions', [])
    optimizations = opt_result.get('optimizations', [])
    errors = (parse_result.get('errors', []) +
              semantic_result.get('errors', []))
    warnings = semantic_result.get('warnings', [])

    functions = [e for e in entries if e.get('kind') == 'function']
    variables = [e for e in entries if e.get('kind') == 'variable']
    params = [e for e in entries if e.get('kind') == 'parameter']

    # Estimate memory: sum of symbol sizes
    mem_bytes = sum(e.get('size', 4) for e in entries)

    has_errors = len(errors) > 0
    status = 'Error' if has_errors else 'Success'

    return {
        'status': status,
        'has_errors': has_errors,
        'execution_time_ms': elapsed_ms,
        'memory_bytes': mem_bytes,
        'memory_human': f'{mem_bytes} bytes ({mem_bytes // 1024} KB)' if mem_bytes >= 1024 else f'{mem_bytes} bytes',
        'counts': {
            'total_tokens': stats.get('total', 0),
            'keywords': stats.get('keywords', 0),
            'identifiers': stats.get('identifiers', 0),
            'constants': stats.get('constants', 0),
            'operators': stats.get('operators', 0),
            'separators': stats.get('separators', 0),
            'comments': stats.get('comments', 0),
            'functions': len(functions),
            'variables': len(variables),
            'parameters': len(params),
            'tac_instructions': len(instructions),
            'optimized_instructions': len(opt_result.get('optimized', [])),
            'optimizations_applied': len(optimizations),
            'errors': len(errors),
            'warnings': len(warnings),
            'symbol_table_entries': len(entries),
        },
        'errors': errors,
        'warnings': warnings,
    }
