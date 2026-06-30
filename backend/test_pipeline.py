import sys
import time

src = """
int factorial(int n) {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
}

int main() {
    int x = 5;
    int result = factorial(x);
    return result;
}
"""

try:
    from lexer import tokenize
    from parser import parse
    from ast_generator import generate_ast
    from semantic import analyze
    from symbol_table import build_symbol_table
    from three_address_code import generate_tac
    from optimizer import optimize
    from report import generate_report

    t0 = time.time()
    tok = tokenize(src)
    par = parse(src)
    sem = analyze(par['parse_tree'])
    sym = build_symbol_table(par['parse_tree'])
    ast = generate_ast(par['parse_tree'])
    tac = generate_tac(par['parse_tree'])
    opt = optimize(tac)
    rep = generate_report(tok, par, sem, sym, tac, opt, t0)

    print("=== Lexer ===")
    print("  Tokens:", tok["stats"]["total"])
    print("  Keywords:", tok["stats"]["keywords"])

    print("\n=== Parser ===")
    print("  Success:", par["success"])
    print("  Errors:", par["errors"])

    print("\n=== Semantic ===")
    print("  Checks:", len(sem["checks"]))
    print("  Errors:", len(sem["errors"]))
    print("  Warnings:", len(sem["warnings"]))

    print("\n=== Symbol Table ===")
    print("  Entries:", sym["count"])
    for e in sym["entries"]:
        print("   ", e["identifier"], "|", e["type"], "|", e["scope"], "|", e["address"])

    print("\n=== AST ===")
    print("  Nodes:", ast["node_count"])
    print("  Depth:", ast["depth"])

    print("\n=== TAC ===")
    print("  Instructions:", tac["count"])
    for i in tac["instructions"][:10]:
        print("   ", i["instruction"])

    print("\n=== Optimization ===")
    print("  Applied:", opt["count"])
    print("  Before:", opt["original_count"], " After:", opt["optimized_count"])

    print("\n=== Report ===")
    print("  Status:", rep["status"])
    print("  Time:", rep["execution_time_ms"], "ms")

    print("\n✅ ALL MODULES OK")

except Exception as e:
    import traceback
    traceback.print_exc()
    sys.exit(1)
