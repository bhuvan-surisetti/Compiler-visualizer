"""
app.py — Flask entry point for Compiler Visualizer backend
"""
import time
import json
from flask import Flask, request, jsonify
from flask_cors import CORS

from lexer import tokenize
from parser import parse
from ast_generator import generate_ast
from semantic import analyze
from symbol_table import build_symbol_table
from three_address_code import generate_tac
from optimizer import optimize
from report import generate_report

app = Flask(__name__)
CORS(app, origins=['http://localhost:5173', 'http://127.0.0.1:5173'])


def _serialize(obj):
    """JSON-safe serializer that handles non-serializable objects."""
    if isinstance(obj, dict):
        return {k: _serialize(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [_serialize(i) for i in obj]
    elif isinstance(obj, (int, float, str, bool, type(None))):
        return obj
    else:
        return str(obj)


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'message': 'Compiler Visualizer API is running'})


@app.route('/api/analyze', methods=['POST'])
def analyze_code():
    start_time = time.time()

    data = request.get_json(force=True, silent=True)
    if not data or 'source' not in data:
        return jsonify({'error': 'Missing source code in request body'}), 400

    source = data.get('source', '').strip()
    if not source:
        return jsonify({'error': 'Source code is empty'}), 400

    # ── Stage 1: Lexical Analysis ─────────────────────────────────────────
    try:
        tokens_result = tokenize(source)
    except Exception as e:
        tokens_result = {'tokens': [], 'stats': {}, 'errors': [str(e)]}

    # ── Stage 2: Syntax Analysis (Parse) ──────────────────────────────────
    try:
        parse_result = parse(source)
    except Exception as e:
        parse_result = {'success': False, 'parse_tree': None, 'errors': [
            {'message': str(e), 'line': None, 'token': ''}
        ]}

    parse_tree = parse_result.get('parse_tree')

    # ── Stage 3: Semantic Analysis ────────────────────────────────────────
    try:
        semantic_result = analyze(parse_tree)
    except Exception as e:
        semantic_result = {'checks': [], 'errors': [str(e)], 'warnings': [],
                           'has_errors': True, 'function_table': {}}

    # ── Stage 4: Symbol Table ─────────────────────────────────────────────
    try:
        symbol_table_result = build_symbol_table(parse_tree)
    except Exception as e:
        symbol_table_result = {'entries': [], 'count': 0}

    # ── Stage 5: AST Generation ───────────────────────────────────────────
    try:
        ast_result = generate_ast(parse_tree)
    except Exception as e:
        ast_result = {'ast_root': None, 'node_count': 0, 'depth': 0}

    # ── Stage 6: Three Address Code ───────────────────────────────────────
    try:
        tac_result = generate_tac(parse_tree)
    except Exception as e:
        tac_result = {'instructions': [], 'count': 0}

    # ── Stage 7: Optimization ─────────────────────────────────────────────
    try:
        opt_result = optimize(tac_result)
    except Exception as e:
        opt_result = {
            'original': tac_result.get('instructions', []),
            'optimized': tac_result.get('instructions', []),
            'optimizations': [],
            'count': 0,
        }

    # ── Stage 8: Final Report ─────────────────────────────────────────────
    try:
        report = generate_report(
            tokens_result, parse_result, semantic_result,
            symbol_table_result, tac_result, opt_result,
            start_time
        )
    except Exception as e:
        report = {'status': 'Error', 'error': str(e)}

    response = {
        'tokens': tokens_result,
        'syntax': {
            'success': parse_result.get('success', False),
            'parse_tree': parse_result.get('parse_tree'),
            'errors': parse_result.get('errors', []),
        },
        'semantic': semantic_result,
        'symbol_table': symbol_table_result,
        'ast': ast_result,
        'tac': tac_result,
        'optimization': opt_result,
        'report': report,
    }

    try:
        return jsonify(_serialize(response))
    except Exception as e:
        return jsonify({'error': f'Serialization error: {str(e)}'}), 500


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
