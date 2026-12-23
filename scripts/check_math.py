#!/usr/bin/env python3
"""Independent SymPy checks for the generated question corpus.

The TypeScript generator is deliberately not used as the oracle here.  This
script converts the stored MathJSON-like expressions to SymPy expressions and
checks each supported family with the appropriate calculus rule.  ``--limit``
means that many questions to check per family; the default checks the complete
registered-template corpus (100 seeds for Derivatives, 20 for Integrals).
``--strand`` checks only one of the two parts.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any, Iterator

import mpmath
import sympy as sp


ROOT = Path(__file__).resolve().parent
DEFAULT_CORPUS = ROOT.parent / "artifacts" / "math-corpus.json"
SUPPORTED_FAMILIES = {
    "constant",
    "power",
    "sum",
    "root",
    "exp",
    "log",
    "sin",
    "cos",
    "tan",
    "cot",
    "sec",
    "csc",
    "asin",
    "acos",
    "atan",
    "product",
    "quotient",
    "chain",
    "combine",
    "nested",
    "mixed",
    "abstract",
    "implicit",
    "inverse",
    "higher",
    "parametric",
    "vector",
    "polar",
}
ABSTRACT_U = sp.Symbol("__u", real=True)
CHECKED_IDENTITIES: set[str] = set()
NUMERIC_FALLBACK_IDENTITIES = 0


class UnsupportedExpression(Exception):
    pass


def is_odd_root(q: dict[str, Any]) -> bool:
    """True for the odd-root (e.g. cube-root) template.

    Prefers the explicit `meta.oddRoot` flag a template registry entry
    carries; corpora produced before that metadata existed (generator
    <= 1.1.0) fall back to the old template-number convention, where
    template 1 was always the odd root.
    """

    meta = q.get("meta")
    if meta is not None and "oddRoot" in meta:
        return bool(meta["oddRoot"])
    return q["template"] == 1


def derivative_order(q: dict[str, Any], order_by_template: dict[int, int]) -> int:
    """The derivative order a `higher`/`parametric` question asks for.

    Prefers the explicit `meta.derivativeOrder`; falls back to the old
    template-number convention for corpora without `meta`.
    """

    meta = q.get("meta")
    if meta is not None and "derivativeOrder" in meta:
        return int(meta["derivativeOrder"])
    return order_by_template[q["template"]]


def rational_number(value: int | float) -> sp.Expr:
    if isinstance(value, bool):
        return sp.Integer(int(value))
    if isinstance(value, int):
        return sp.Integer(value)
    if not math.isfinite(value):
        raise ValueError(f"non-finite numeric literal: {value!r}")
    return sp.Rational(str(value))


def abstract_function(expr: list[Any], symbols: dict[str, sp.Symbol]) -> sp.Expr:
    """Convert ["Fn", name, order, arg] to an undefined SymPy function.

    The k-th derivative at the argument is a Subs object, so SymPy can apply
    the chain rule to it. SymPy later chooses different dummies and sometimes
    a bare Derivative for the same idea; canonical_abstract removes that
    difference before two trees are compared.
    """

    if len(expr) != 4:
        raise UnsupportedExpression(f"invalid Fn node: {expr!r}")
    name, order, arg_node = expr[1], expr[2], expr[3]
    if name not in {"f", "g"} or not isinstance(order, int) or not 0 <= order <= 3:
        raise UnsupportedExpression(f"invalid abstract function: {expr!r}")
    func = sp.Function(name)
    arg = to_sympy(arg_node, symbols)
    if order == 0:
        return func(arg)
    derivative = sp.Derivative(func(ABSTRACT_U), (ABSTRACT_U, order))
    return sp.Subs(derivative, (ABSTRACT_U,), (arg,))


def canonical_abstract(expr: sp.Expr) -> sp.Expr:
    """Put f'/g' expressions in one shape before an equality check."""

    if isinstance(expr, sp.Subs):
        body = expr.expr
        if isinstance(body, sp.Derivative):
            inner = body.expr
            variables = body.variables
            if (
                isinstance(inner, sp.Function)
                and len(inner.args) == 1
                and variables
                and all(v == inner.args[0] for v in variables)
            ):
                derivative = sp.Derivative(
                    inner.func(ABSTRACT_U), (ABSTRACT_U, len(variables))
                )
                point = canonical_abstract(expr.point[0])
                return sp.Subs(derivative, (ABSTRACT_U,), (point,))
        return sp.Subs(
            canonical_abstract(body),
            expr.variables,
            tuple(canonical_abstract(point) for point in expr.point),
        )
    if isinstance(expr, sp.Derivative):
        body = expr.expr
        variables = expr.variables
        if (
            isinstance(body, sp.Function)
            and len(body.args) == 1
            and variables
            and all(v == body.args[0] for v in variables)
        ):
            derivative = sp.Derivative(
                body.func(ABSTRACT_U), (ABSTRACT_U, len(variables))
            )
            point = canonical_abstract(body.args[0])
            return sp.Subs(derivative, (ABSTRACT_U,), (point,))
        return expr.func(
            canonical_abstract(body),
            *[canonical_abstract(arg) for arg in expr.args[1:]],
        )
    if expr.args:
        return expr.func(*[canonical_abstract(arg) for arg in expr.args])
    return expr


def to_sympy(expr: Any, symbols: dict[str, sp.Symbol]) -> sp.Expr:
    if isinstance(expr, (int, float)):
        return rational_number(expr)
    if isinstance(expr, str):
        if expr in {"e", "ExponentialE"}:
            return sp.E
        if expr == "Pi":
            return sp.pi
        if expr not in symbols:
            symbols[expr] = sp.Symbol(expr, real=True)
        return symbols[expr]
    if not isinstance(expr, list) or not expr or not isinstance(expr[0], str):
        raise UnsupportedExpression(f"invalid expression node: {expr!r}")

    op = expr[0]
    if op == "Fn":
        return abstract_function(expr, symbols)
    args = [to_sympy(item, symbols) for item in expr[1:]]
    if op in {"Add", "Sum"}:
        return sp.Add(*args)
    if op in {"Multiply", "Product"}:
        return sp.Mul(*args)
    if op == "Negate":
        return -args[0]
    if op == "Subtract":
        return args[0] - args[1]
    if op == "Divide":
        return args[0] / args[1]
    if op == "Power":
        return args[0] ** args[1]
    if op == "Sqrt":
        return sp.sqrt(args[0])
    if op == "Exp":
        return sp.exp(args[0])
    if op == "Ln":
        return sp.log(args[0])
    if op == "Log":
        return sp.log(args[0]) if len(args) == 1 else sp.log(args[0], args[1])
    if op == "Sin":
        return sp.sin(args[0])
    if op == "Cos":
        return sp.cos(args[0])
    if op == "Tan":
        return sp.tan(args[0])
    if op == "Cot":
        return sp.cot(args[0])
    if op == "Sec":
        return sp.sec(args[0])
    if op == "Csc":
        return sp.csc(args[0])
    if op == "Arcsin":
        return sp.asin(args[0])
    if op == "Arccos":
        return sp.acos(args[0])
    if op == "Arctan":
        return sp.atan(args[0])
    if op == "Abs":
        return sp.Abs(args[0])
    raise UnsupportedExpression(f"unsupported operator {op!r}")


def simplify_difference(left: sp.Expr, right: sp.Expr) -> sp.Expr:
    """Use cheap rational normalization; avoid unbounded trig rewriting."""

    difference = left - right
    if difference == 0:
        return sp.Integer(0)
    try:
        cancelled = sp.cancel(sp.together(difference))
    except (TypeError, ValueError):
        cancelled = difference
    return cancelled


def equivalent(left: sp.Expr, right: sp.Expr) -> bool:
    try:
        return simplify_difference(left, right) == 0
    except (TypeError, ValueError, ZeroDivisionError):
        return False


def as_float(expr: sp.Expr, substitutions: dict[sp.Symbol, float]) -> float:
    value = complex(sp.N(expr.subs(substitutions), 30))
    if abs(value.imag) > 1e-8:
        raise ValueError(f"non-real value {value}")
    result = float(value.real)
    if not math.isfinite(result):
        raise ValueError(f"non-finite value {value}")
    return result


def close_numeric(left: sp.Expr, right: sp.Expr, substitutions: dict[sp.Symbol, float]) -> bool:
    try:
        a = as_float(left, substitutions)
        b = as_float(right, substitutions)
    except (TypeError, ValueError, ZeroDivisionError):
        return False
    return abs(a - b) <= 1e-9 + 1e-9 * max(abs(a), abs(b))


def interval_points(q: dict[str, Any]) -> list[float]:
    points: list[float] = []
    for lo, hi in q["domain"]["intervals"]:
        points.extend([lo + 0.37 * (hi - lo), lo + 0.63 * (hi - lo)])
    return points


def real_power(base: float, numerator: int, denominator: int) -> float:
    if denominator == 0:
        raise ValueError("zero denominator in rational exponent")
    if denominator < 0:
        numerator, denominator = -numerator, -denominator
    divisor = math.gcd(abs(numerator), denominator)
    numerator //= divisor
    denominator //= divisor
    if base < 0 and denominator % 2 == 0:
        raise ValueError("even root of a negative real")
    sign = -1.0 if base < 0 and abs(numerator) % 2 == 1 else 1.0
    return sign * abs(base) ** (numerator / denominator)


def real_root_expr_value(expr: Any, values: dict[str, float]) -> float:
    """Small real-domain evaluator for the odd-root regression case."""

    if isinstance(expr, (int, float)):
        return float(expr)
    if isinstance(expr, str):
        return values[expr]
    op = expr[0]
    args = expr[1:]
    if op == "Add":
        return sum(real_root_expr_value(item, values) for item in args)
    if op == "Multiply":
        result = 1.0
        for item in args:
            result *= real_root_expr_value(item, values)
        return result
    if op == "Negate":
        return -real_root_expr_value(args[0], values)
    if op == "Divide":
        return real_root_expr_value(args[0], values) / real_root_expr_value(args[1], values)
    if op == "Power":
        exponent = args[1]
        if not isinstance(exponent, list) or exponent[0] != "Divide":
            return real_root_expr_value(args[0], values) ** real_root_expr_value(exponent, values)
        numerator = int(real_root_expr_value(exponent[1], values))
        denominator = int(real_root_expr_value(exponent[2], values))
        return real_power(real_root_expr_value(args[0], values), numerator, denominator)
    raise UnsupportedExpression(f"unsupported real-root operator {op!r}")


def curve_points(q: dict[str, Any]) -> list[dict[str, float]]:
    curve = q["domain"].get("curve")
    if not curve:
        return []
    points: list[dict[str, float]] = []
    if curve["type"] == "circle":
        radius = float(curve["parameter"])
        for angle in [0.37, 0.63, 1.21, 2.17, 3.29]:
            points.append({"x": radius * math.cos(angle), "y": radius * math.sin(angle)})
    elif curve["type"] == "hyperbola":
        parameter = float(curve["parameter"])
        for lo, hi in q["domain"]["intervals"]:
            for x_value in [lo + 0.37 * (hi - lo), lo + 0.63 * (hi - lo)]:
                y_value = math.sqrt(x_value * x_value + parameter)
                points.extend([{"x": x_value, "y": y_value}, {"x": x_value, "y": -y_value}])
    elif curve["type"] == "graph":
        free = curve["free"]
        if free not in {"x", "y"}:
            raise UnsupportedExpression(f"unsupported graph free variable {free!r}")
        other = "y" if free == "x" else "x"
        free_symbol = sp.Symbol(free, real=True)
        for lo, hi in q["domain"]["intervals"]:
            for frac in (0.37, 0.63):
                free_value = lo + frac * (hi - lo)
                for branch in curve["branches"]:
                    expr = to_sympy(branch, {free: free_symbol})
                    try:
                        other_value = as_float(expr, {free_symbol: free_value})
                    except (TypeError, ValueError, ZeroDivisionError):
                        continue
                    points.append({free: free_value, other: other_value})
    else:
        raise UnsupportedExpression(f"unsupported curve {curve['type']!r}")
    return points


def assert_sample_equivalent(
    expected: sp.Expr,
    actual: sp.Expr,
    variable: sp.Symbol,
    q: dict[str, Any],
) -> None:
    if equivalent(expected, actual):
        return
    global NUMERIC_FALLBACK_IDENTITIES
    NUMERIC_FALLBACK_IDENTITIES += 1
    compared = 0
    for value in interval_points(q):
        # SymPy's ordinary rational powers use the principal complex branch.
        # The application deliberately supports real odd roots, so the
        # negative half of this one generated template is checked below with
        # a real-domain evaluator instead of a complex numerical substitution.
        if q["family"] == "root" and is_odd_root(q) and value < 0:
            continue
        if close_numeric(expected, actual, {variable: value}):
            compared += 1
            continue
        raise AssertionError(f"symbolic/numeric mismatch at {variable}={value}: expected {expected}, got {actual}")
    minimum = 2 if q["family"] == "root" and is_odd_root(q) else 3
    if compared < minimum:
        raise AssertionError(
            f"numeric fallback had only {compared} finite comparison points for expected {expected}, got {actual}"
        )


def check_direct(q: dict[str, Any], symbols: dict[str, sp.Symbol]) -> None:
    variable = symbols[q["domain"]["variable"]]
    source = to_sympy(q["source"][0], symbols)
    actual = to_sympy(q["answers"][0], symbols)
    expected = sp.diff(source, variable)
    if q["family"] == "abstract":
        expected = canonical_abstract(expected)
        actual = canonical_abstract(actual)
    assert_sample_equivalent(expected, actual, variable, q)
    if q["family"] == "root" and is_odd_root(q):
        source_node = q["source"][0]
        if not (isinstance(source_node, list) and source_node[0] == "Multiply"):
            raise AssertionError("unexpected odd-root source shape")
        power_node = source_node[-1]
        if not (isinstance(power_node, list) and power_node[0] == "Power"):
            raise AssertionError("unexpected odd-root power shape")
        exponent = power_node[2]
        if not (isinstance(exponent, list) and exponent[0] == "Divide"):
            raise AssertionError("odd-root exponent was not stored as a rational")
        numerator = int(exponent[1])
        denominator = int(exponent[2])
        coefficient = real_root_expr_value(source_node[1], {"x": -8.0})
        # Keep the power-rule factor explicit while avoiding any SymPy
        # principal-branch assumptions at x < 0.
        expected_real = coefficient * (numerator / denominator) * real_power(
            -8.0, numerator - denominator, denominator
        )
        actual_real = real_root_expr_value(q["answers"][0], {"x": -8.0})
        if not math.isclose(actual_real, expected_real, rel_tol=1e-10, abs_tol=1e-12):
            raise AssertionError(f"odd-root real branch mismatch at x=-8: expected {expected_real}, got {actual_real}")


def check_higher(q: dict[str, Any], symbols: dict[str, sp.Symbol]) -> None:
    variable = symbols[q["domain"]["variable"]]
    expected = to_sympy(q["source"][0], symbols)
    order = derivative_order(q, {0: 2, 1: 3})
    for _ in range(order):
        expected = sp.diff(expected, variable)
    actual = to_sympy(q["answers"][0], symbols)
    assert_sample_equivalent(expected, actual, variable, q)


def check_implicit(q: dict[str, Any], symbols: dict[str, sp.Symbol]) -> None:
    x = symbols["x"]
    y = symbols["y"]
    constraint = to_sympy(q["source"][0], symbols)
    actual = to_sympy(q["answers"][0], symbols)
    expected = -sp.diff(constraint, x) / sp.diff(constraint, y)
    checked = 0
    for point in curve_points(q):
        substitutions = {x: point["x"], y: point["y"]}
        if not close_numeric(constraint, sp.Integer(0), substitutions):
            raise AssertionError(f"curve sample is off constraint: {point}")
        if not close_numeric(expected, actual, substitutions):
            raise AssertionError(f"implicit mismatch on curve at {point}: expected {expected}, got {actual}")
        checked += 1
    if checked < 3:
        raise AssertionError("implicit formula did not produce enough finite curve samples")


def check_inverse(q: dict[str, Any], symbols: dict[str, sp.Symbol]) -> None:
    x = symbols["x"]
    source = to_sympy(q["source"][0], symbols)
    match = re.search(r"f\((-?[0-9]+(?:\.[0-9]+)?)\)=", q["prompt"])
    if not match:
        raise AssertionError(f"cannot recover inverse matching point from prompt: {q['prompt']}")
    point = sp.Rational(match.group(1))
    expected = 1 / sp.diff(source, x).subs(x, point)
    actual = to_sympy(q["answers"][0], symbols)
    if not close_numeric(expected, actual, {}):
        raise AssertionError(f"inverse derivative mismatch: expected {expected}, got {actual}")


def check_parametric(q: dict[str, Any], symbols: dict[str, sp.Symbol]) -> None:
    t = symbols["t"]
    x_expr = to_sympy(q["source"][0], symbols)
    y_expr = to_sympy(q["source"][1], symbols)
    expected = sp.diff(y_expr, t) / sp.diff(x_expr, t)
    if derivative_order(q, {0: 1, 1: 2}) == 2:
        expected = sp.diff(expected, t) / sp.diff(x_expr, t)
    actual = to_sympy(q["answers"][0], symbols)
    assert_sample_equivalent(expected, actual, t, q)


def check_vector(q: dict[str, Any], symbols: dict[str, sp.Symbol]) -> None:
    t = symbols["t"]
    expected = [sp.diff(to_sympy(expr, symbols), t) for expr in q["source"]]
    actual = [to_sympy(expr, symbols) for expr in q["answers"]]
    if len(expected) != len(actual):
        raise AssertionError(f"vector derivative length mismatch: expected {expected}, got {actual}")
    for expected_component, actual_component in zip(expected, actual):
        if equivalent(expected_component, actual_component):
            continue
        global NUMERIC_FALLBACK_IDENTITIES
        NUMERIC_FALLBACK_IDENTITIES += 1
        compared = 0
        for point in interval_points(q):
            if close_numeric(expected_component, actual_component, {t: point}):
                compared += 1
            else:
                raise AssertionError(f"vector derivative mismatch at t={point}: expected {expected_component}, got {actual_component}")
        if compared < 3:
            raise AssertionError(f"vector fallback had only {compared} comparison points")


def check_polar(q: dict[str, Any], symbols: dict[str, sp.Symbol]) -> None:
    theta = symbols["theta"]
    radius = to_sympy(q["source"][0], symbols)
    x_expr = radius * sp.cos(theta)
    y_expr = radius * sp.sin(theta)
    expected = sp.diff(y_expr, theta) / sp.diff(x_expr, theta)
    actual = to_sympy(q["answers"][0], symbols)
    assert_sample_equivalent(expected, actual, theta, q)


def check_domain_metadata(q: dict[str, Any]) -> None:
    family = q["family"]
    intervals = q["domain"]["intervals"]
    if family == "root":
        if not is_odd_root(q) and any(lo <= 0 or hi <= 0 for lo, hi in intervals):
            raise AssertionError(f"square-root comparison interval is not strictly positive: {intervals}")
        if is_odd_root(q):
            if any(lo <= 0 <= hi for lo, hi in intervals) or not any(hi < 0 for lo, hi in intervals) or not any(lo > 0 for lo, hi in intervals):
                raise AssertionError(f"odd-root comparison intervals must cover both signs without zero: {intervals}")
    if family == "log" and any(lo <= 0 or hi <= 0 for lo, hi in intervals):
        raise AssertionError(f"log comparison interval is not strictly positive: {intervals}")
    if family in {"asin", "acos", "atan"} and any(lo < -1 or hi > 1 for lo, hi in intervals):
        raise AssertionError(f"inverse-trig interval is outside the intended real sample range: {intervals}")
    if family in {"implicit"} and not q["domain"].get("curve"):
        raise AssertionError("implicit question has no curve metadata")
    if family in {"parametric", "polar"} and not q["domain"].get("guards"):
        raise AssertionError(f"{family} question has no denominator guard")


def check_question(q: dict[str, Any]) -> None:
    family = q["family"]
    role = q.get("role")
    if role is not None and role not in {"basic", "mix"}:
        raise AssertionError(f"unsupported template role {role!r}")
    if family not in SUPPORTED_FAMILIES:
        # This is deliberately non-blocking: a future catalog may add a family
        # before this independent oracle learns its rules.
        return
    if family in {"higher", "parametric"}:
        order = derivative_order(q, {0: 2, 1: 3} if family == "higher" else {0: 1, 1: 2})
        allowed = {2, 3} if family == "higher" else {1, 2}
        if order not in allowed:
            raise AssertionError(f"invalid {family} derivative order {order}")
    identity = json.dumps(
        {
            "family": family,
            "template": q["template"],
            "source": q["source"],
            "answers": q["answers"],
            "prompt": q["prompt"],
            "curve": q["domain"].get("curve"),
        },
        sort_keys=True,
        separators=(",", ":"),
    )
    if identity not in CHECKED_IDENTITIES:
        symbols: dict[str, sp.Symbol] = {}
        variable = q["domain"]["variable"]
        symbols[variable] = sp.Symbol(variable, real=True)
        if family == "implicit":
            symbols.setdefault("x", sp.Symbol("x", real=True))
            symbols.setdefault("y", sp.Symbol("y", real=True))
            check_implicit(q, symbols)
        elif family == "inverse":
            check_inverse(q, symbols)
        elif family == "higher":
            check_higher(q, symbols)
        elif family == "parametric":
            check_parametric(q, symbols)
        elif family == "vector":
            check_vector(q, symbols)
        elif family == "polar":
            check_polar(q, symbols)
        else:
            check_direct(q, symbols)
        CHECKED_IDENTITIES.add(identity)
    check_domain_metadata(q)


# Integrals. Everything numeric below works with real values on the stored tree:
# an odd root of a negative number is real, and a logarithm of one is an error.
Point = Any  # an exact SymPy number, or an infinity
ANTIDERIVATIVE_TOLERANCE = mpmath.mpf(10) ** -12
INTEGRAL_TOLERANCE = mpmath.mpf(10) ** -10
SETTLED = mpmath.mpf(10) ** -11
QUADRATURE_DIGITS = (20, 30, 45, 70, 110)
POINT_FRACTIONS = (0.13, 0.31, 0.47, 0.69, 0.87)
CHECKED_INTEGRALS: set[str] = set()
INTEGRAL_NUMERIC_FALLBACKS = 0

MP_FUNCTIONS = {
    "Exp": mpmath.exp,
    "Sin": mpmath.sin,
    "Cos": mpmath.cos,
    "Tan": mpmath.tan,
    "Cot": mpmath.cot,
    "Sec": mpmath.sec,
    "Csc": mpmath.csc,
    "Arctan": mpmath.atan,
    "Abs": abs,
    "Sign": mpmath.sign,
}
SYMPY_NAMES = {
    sp.exp: "Exp",
    sp.log: "Ln",
    sp.sin: "Sin",
    sp.cos: "Cos",
    sp.tan: "Tan",
    sp.cot: "Cot",
    sp.sec: "Sec",
    sp.csc: "Csc",
    sp.asin: "Arcsin",
    sp.acos: "Arccos",
    sp.atan: "Arctan",
    sp.Abs: "Abs",
    sp.sign: "Sign",
}


def real_value(expr: Any, values: dict[str, Any]) -> Any:
    """The real value of a stored tree at the current mpmath precision."""

    if isinstance(expr, int):
        return mpmath.mpf(expr)
    if isinstance(expr, float):
        return mpmath.mpf(str(expr))
    if isinstance(expr, str):
        if expr in {"e", "ExponentialE"}:
            return mpmath.exp(1)
        if expr == "Pi":
            return +mpmath.pi
        if expr not in values:
            raise ValueError(f"unexpected symbol {expr!r}")
        return values[expr]
    op = expr[0]
    args = [real_value(item, values) for item in expr[1:]]
    if op in {"Add", "Sum"}:
        return mpmath.fsum(args)
    if op in {"Multiply", "Product"}:
        return mpmath.fprod(args)
    if op == "Negate":
        return -args[0]
    if op == "Subtract":
        return args[0] - args[1]
    if op == "Divide":
        return args[0] / args[1]
    if op == "Power":
        base, exponent = args
        if isinstance(expr[2], int):
            return base ** expr[2]
        if base > 0:
            return base**exponent
        if base == 0:
            if exponent <= 0:
                raise ZeroDivisionError("zero to a power that is not positive")
            return base
        exact = to_sympy(expr[2], {})
        if not exact.is_Rational or exact.q % 2 == 0:
            raise ValueError("even root of a negative real")
        size = (-base) ** exponent
        return -size if exact.p % 2 else size
    if op == "Sqrt":
        if args[0] < 0:
            raise ValueError("square root of a negative real")
        return mpmath.sqrt(args[0])
    if op in {"Ln", "Log"}:
        if any(value <= 0 for value in args):
            raise ValueError("logarithm of a number that is not positive")
        if op == "Ln":
            return mpmath.log(args[0])
        return mpmath.log(args[0]) / mpmath.log(args[1] if len(args) > 1 else 10)
    if op in {"Arcsin", "Arccos"}:
        if abs(args[0]) > 1:
            raise ValueError("inverse trig function outside [-1, 1]")
        return mpmath.asin(args[0]) if op == "Arcsin" else mpmath.acos(args[0])
    if op in MP_FUNCTIONS:
        return MP_FUNCTIONS[op](args[0])
    raise UnsupportedExpression(f"unsupported operator {op!r}")


def from_sympy(expr: sp.Expr) -> Any:
    """A SymPy result as a stored tree, so that real_value can read it."""

    if isinstance(expr, sp.Integer):
        return int(expr)
    if isinstance(expr, sp.Rational):
        return ["Divide", int(expr.p), int(expr.q)]
    if isinstance(expr, sp.Symbol):
        return expr.name
    if expr == sp.E:
        return "e"
    if expr == sp.pi:
        return "Pi"
    if isinstance(expr, sp.Add):
        return ["Add", *map(from_sympy, expr.args)]
    if isinstance(expr, sp.Mul):
        return ["Multiply", *map(from_sympy, expr.args)]
    if isinstance(expr, sp.Pow):
        return ["Power", *map(from_sympy, expr.args)]
    if expr.func in SYMPY_NAMES and len(expr.args) == 1:
        return [SYMPY_NAMES[expr.func], from_sympy(expr.args[0])]
    raise UnsupportedExpression(f"unsupported SymPy result {expr}")


def without_bars(expr: Any) -> Any:
    """ln|u| as ln(u). Both have the derivative u'/u, for u < 0 too."""

    if not isinstance(expr, list):
        return expr
    if expr[0] == "Ln" and isinstance(expr[1], list) and expr[1][0] == "Abs":
        return ["Ln", without_bars(expr[1][1])]
    return [expr[0], *map(without_bars, expr[1:])]


def is_zero(expr: sp.Expr) -> bool:
    if equivalent(expr, sp.Integer(0)):
        return True
    try:
        return sp.simplify(expr) == 0
    except (TypeError, ValueError, NotImplementedError):
        return False


def check_antiderivative(q: dict[str, Any]) -> None:
    global INTEGRAL_NUMERIC_FALLBACKS
    name = q["domain"]["variable"]
    integrand, key = q["source"][0], q["answers"][0]
    symbols = {name: sp.Symbol(name, real=True)}
    derivative = sp.diff(to_sympy(without_bars(key), symbols), symbols[name])
    if not is_zero(derivative - to_sympy(integrand, symbols)):
        INTEGRAL_NUMERIC_FALLBACKS += 1
    # The points decide what simplify leaves open. They run after a symbolic
    # proof too: only they show that the key is real where x is negative.
    tree = from_sympy(derivative)
    intervals = q["domain"]["intervals"]
    with mpmath.workdps(40):
        for index in range(max(len(POINT_FRACTIONS), len(intervals))):
            low, high = intervals[index % len(intervals)]
            fraction = POINT_FRACTIONS[index % len(POINT_FRACTIONS)]
            values = {name: mpmath.mpf(low + fraction * (high - low))}
            try:
                real_value(key, values)
                found = real_value(tree, values)
                expected = real_value(integrand, values)
            except (ValueError, ZeroDivisionError) as error:
                raise AssertionError(f"no real value at {name}={mpmath.nstr(values[name])}: {error}") from error
            if not abs(found - expected) <= ANTIDERIVATIVE_TOLERANCE:
                raise AssertionError(
                    f"the derivative of the key at {name}={mpmath.nstr(values[name])} is "
                    f"{mpmath.nstr(found, 15)}, the integrand is {mpmath.nstr(expected, 15)}"
                )


def limit_value(expr: Any) -> Point:
    if expr == "Infinity":
        return sp.oo
    if expr == ["Negate", "Infinity"]:
        return -sp.oo
    value = to_sympy(expr, {})
    if value.free_symbols:
        raise AssertionError(f"a limit is not a number: {expr!r}")
    return value


def precise(point: Point) -> Any:
    with mpmath.workdps(260):
        return mpmath.mpf(str(sp.N(point, 260)))


def zero_parts(expr: Any) -> Iterator[Any]:
    """Parts of the integrand whose zeros can leave it without a bound."""

    if not isinstance(expr, list):
        return
    op = expr[0]
    if op == "Divide":
        yield from zero_factors(expr[2])
    elif op == "Power":
        exponent = to_sympy(expr[2], {})
        if exponent.is_number and exponent.is_negative:
            yield from zero_factors(expr[1])
    elif op in {"Ln", "Log"}:
        yield from zero_factors(expr[1])
    elif op in {"Tan", "Sec"}:
        yield ["Cos", expr[1]]
    elif op in {"Cot", "Csc"}:
        yield ["Sin", expr[1]]
    for item in expr[1:]:
        yield from zero_parts(item)


def zero_factors(expr: Any) -> Iterator[Any]:
    if isinstance(expr, list) and expr[0] in {"Multiply", "Product"}:
        for item in expr[1:]:
            yield from zero_factors(item)
    elif isinstance(expr, list) and expr[0] in {"Power", "Sqrt", "Abs", "Negate"}:
        yield from zero_factors(expr[1])
    else:
        yield expr


def split_points(integrand: Any, name: str, low: Point, high: Point) -> list[Point]:
    """The limits, and each point between them where the integrand can be unbounded.

    A zero that SymPy does not find cannot make a wrong key pass: the pieces
    around it do not settle, or no limit is infinite, and the case fails.
    """

    x = sp.Symbol(name, real=True)
    points = [low, high]
    if low == -sp.oo and high == sp.oo:
        points.append(sp.Integer(0))
    for part in zero_parts(integrand):
        expr = to_sympy(part, {name: x})
        if x not in expr.free_symbols:
            continue
        try:
            if expr.is_polynomial(x):
                roots = sp.real_roots(sp.Poly(expr, x))
            else:
                found = sp.solveset(expr, x, sp.Interval(low, high))
                roots = list(found) if isinstance(found, sp.FiniteSet) else []
        except (NotImplementedError, TypeError, ValueError):
            continue
        for root in roots:
            if root.is_real is False or not low < root < high:
                continue
            if all(abs(sp.N(root - point, 40)) > 1e-30 for point in points):
                points.append(root)
    return sorted(points, key=float)


def settled_quadrature(integrand: Any, name: str, anchor: Point, side: int, span: list[Any]) -> Any:
    """The integral over anchor + side*s, for s in the span.

    The distance s from a point without a bound keeps full precision there. One
    precision is not enough: a divergent piece gives a finite number at each
    precision, but another one each time.
    """

    start = precise(anchor)
    previous = None
    for digits in QUADRATURE_DIGITS:

        def integrand_at(s: Any) -> Any:
            with mpmath.workdps(2 * digits + 20):
                return real_value(integrand, {name: start + side * s})

        with mpmath.workdps(digits):
            value = mpmath.quad(integrand_at, span)
            if previous is not None and abs(value - previous) <= SETTLED:
                return value
        previous = value
    raise AssertionError(f"the quadrature beside {name}={anchor} does not settle; the integral can diverge")


def quadrature(integrand: Any, name: str, low: Point, high: Point) -> Any:
    points = split_points(integrand, name, low, high)
    pieces = []
    for left, right in zip(points, points[1:]):
        if right == sp.oo:
            pieces += [(left, 1, [0, 1]), (left + 1, 1, [0, mpmath.inf])]
        elif left == -sp.oo:
            pieces += [(right, -1, [0, 1]), (right - 1, -1, [0, mpmath.inf])]
        else:
            with mpmath.workdps(260):
                half = (precise(right) - precise(left)) / 2
            pieces += [(left, 1, [0, half]), (right, -1, [0, half])]
    with mpmath.workdps(40):
        return mpmath.fsum(settled_quadrature(integrand, name, *piece) for piece in pieces)


def is_bounded_at(integrand: Any, name: str, point: Point) -> bool:
    with mpmath.workdps(60):
        try:
            return abs(real_value(integrand, {name: precise(point)})) < 1e20
        except (ValueError, ZeroDivisionError):
            return False


def real_powers(expr: sp.Expr) -> sp.Expr:
    """Odd roots of negative numbers as real numbers, not as SymPy's complex ones."""

    return expr.replace(
        lambda e: e.is_Pow and e.exp.is_Rational and e.exp.q % 2 == 1 and e.base.is_negative,
        lambda e: (-1) ** e.exp.p * (-e.base) ** e.exp,
    )


def diverges_beside(integrand: Any, name: str, point: Point, side: int, neighbour: Point) -> bool:
    """Is the one-sided limit of SymPy's own antiderivative infinite here?

    s is the distance from the point, or from 0 when the point is infinite.
    """

    s = sp.Symbol("s", positive=True)
    if point.is_infinite:
        # The piece ends at an infinity: x = s or x = -s, with s large.
        anchor, direction, target = sp.Integer(0), -side, sp.oo
        first = abs(precise(neighbour)) + 1
        samples = [first + 10 * fraction for fraction in POINT_FRACTIONS]
    else:
        anchor, direction, target = point, side, sp.Integer(0)
        span = 1 if neighbour.is_infinite else abs(precise(neighbour) - precise(point))
        samples = [span * fraction for fraction in POINT_FRACTIONS]
    # to_sympy puts the entry of the dict in the place of the variable.
    shifted: dict[str, Any] = {name: anchor + direction * s}
    antiderivative = sp.integrate(real_powers(to_sympy(integrand, shifted)), s)
    if antiderivative.has(sp.Integral):
        raise AssertionError("SymPy found no antiderivative")
    slope = from_sympy(sp.diff(antiderivative, s))
    with mpmath.workdps(60):
        start = precise(anchor)
        for sample in samples:
            found = real_value(slope, {"s": sample})
            expected = real_value(integrand, {name: start + direction * sample})
            if not abs(found - expected) <= ANTIDERIVATIVE_TOLERANCE * max(1, abs(expected)):
                raise AssertionError(f"SymPy's antiderivative {antiderivative} is wrong at s={mpmath.nstr(sample)}")
    real = antiderivative.replace(sp.log, lambda u: sp.log(sp.Abs(u)))
    return sp.limit(real, s, target, "-" if target == sp.oo else "+") in (sp.oo, -sp.oo)


def check_divergent(integrand: Any, name: str, low: Point, high: Point) -> None:
    points = split_points(integrand, name, low, high)
    undecided = []
    for index, point in enumerate(points):
        if not point.is_infinite and is_bounded_at(integrand, name, point):
            continue
        for side in (1, -1):
            if not 0 <= index + side < len(points):
                continue
            try:
                if diverges_beside(integrand, name, point, side, points[index + side]):
                    return
            except Exception as error:  # another point can still decide; otherwise the case fails below
                undecided.append(f"{name}={point}: {error}")
    raise AssertionError("; ".join(["no one-sided limit of the antiderivative is infinite", *undecided]))


def integral_kind(q: dict[str, Any]) -> str:
    """The answer kind for the counts; a divergent integral has its own."""

    return "divergent" if q["answers"] == ["Diverges"] else str(q.get("answerKind"))


def check_integral(q: dict[str, Any]) -> None:
    kind, limits = q.get("answerKind"), q.get("limits")
    if kind not in {"antiderivative", "value", "improper"}:
        raise AssertionError(f"unsupported answer kind {kind!r}")
    if len(q["source"]) != 1 or len(q["answers"]) != 1:
        raise AssertionError("an integral has one integrand and one key")
    if (kind == "antiderivative") != (limits is None):
        raise AssertionError(f"wrong limits for the answer kind {kind}: {limits!r}")
    if kind == "antiderivative":
        check_antiderivative(q)
        return
    name, integrand, key = q["domain"]["variable"], q["source"][0], q["answers"][0]
    low, high = map(limit_value, limits)
    if low == high:
        raise AssertionError("the two limits are equal")
    sign = 1
    if low > high:
        low, high, sign = high, low, -1
    if key == "Diverges":
        if kind != "improper":
            raise AssertionError("only an improper integral can diverge")
        check_divergent(integrand, name, low, high)
        return
    found = sign * quadrature(integrand, name, low, high)
    with mpmath.workdps(40):
        expected = real_value(key, {})
        if not abs(found - expected) <= INTEGRAL_TOLERANCE:
            raise AssertionError(
                f"the integral is {mpmath.nstr(found, 15)}, the key is {mpmath.nstr(expected, 15)}"
            )


def integral_failure(q: dict[str, Any]) -> str | None:
    """Why the key is wrong or cannot be decided; both are failures."""

    identity = json.dumps(
        [q["source"], q["answers"], q.get("answerKind"), q.get("limits"), q["domain"]], sort_keys=True
    )
    if identity in CHECKED_INTEGRALS:
        return None
    try:
        check_integral(q)
    except AssertionError as error:
        return str(error)
    except Exception as error:  # SymPy raises many types; none of them may skip a case.
        return f"cannot be decided: {type(error).__name__}: {error}"
    CHECKED_INTEGRALS.add(identity)
    return None


def run_integrals(questions: list[dict[str, Any]]) -> int:
    failures: list[str] = []
    counts: Counter[str] = Counter()
    for index, question in enumerate(questions, start=1):
        counts[integral_kind(question)] += 1
        message = integral_failure(question)
        if message is not None:
            failures.append(f"FAIL {question['templateKey']} ({question['id']}): {message}")
        if index % 250 == 0:
            print(f"checked {index}/{len(questions)} integrals")
    for line in failures[:20]:
        print(line, file=sys.stderr)
    if len(failures) > 20:
        print(f"... and {len(failures) - 20} more failures", file=sys.stderr)
    kinds = " ".join(f"{kind}={counts[kind]}" for kind in ("antiderivative", "value", "improper", "divergent"))
    print(
        f"integrals: checked={len(questions)} failures={len(failures)} "
        f"numericFallbacks={INTEGRAL_NUMERIC_FALLBACKS} {kinds}"
    )
    return 1 if failures else 0


def check_header(part: Any, seeds: int, label: str) -> None:
    if not isinstance(part, dict):
        raise AssertionError(f"corpus has no {label} part")
    template_counts = part.get("templateCounts")
    if not isinstance(template_counts, dict) or not template_counts or part.get("seedsPerTemplate") != seeds:
        raise AssertionError(f"{label}: corpus is missing per-skill template counts or {seeds} seeds per template")
    if len(template_counts) != part.get("skillCount"):
        raise AssertionError(f"{label}: corpus templateCounts does not cover every skill")
    expected = sum(template_counts.values()) * part["seedsPerTemplate"]
    if part.get("questionCount") != expected or len(part.get("questions", [])) != expected:
        raise AssertionError(f"{label}: corpus question count is inconsistent with its header")


def load_corpus(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        corpus = json.load(handle)
    if corpus.get("schemaVersion") != 1:
        raise AssertionError(f"unsupported corpus schema: {corpus.get('schemaVersion')!r}")
    check_header(corpus, 100, "derivatives")
    check_header(corpus.get("integrals"), 20, "integrals")
    return corpus


def selected_questions(questions: list[dict[str, Any]], limit: int | None) -> list[dict[str, Any]]:
    if limit is None:
        return questions
    by_family: dict[str, list[dict[str, Any]]] = {}
    for question in questions:
        by_family.setdefault(question["family"], []).append(question)
    return [question for family in by_family.values() for question in family[:limit]]


def abstract_self_test() -> int:
    """Hand-made abstract-function answers that the oracle must accept."""

    cases: list[tuple[str, Any, Any]] = [
        (
            "f(x^3)",
            ["Fn", "f", 0, ["Power", "x", 3]],
            ["Multiply", 3, ["Power", "x", 2], ["Fn", "f", 1, ["Power", "x", 3]]],
        ),
        (
            "[f(x)]^3",
            ["Power", ["Fn", "f", 0, "x"], 3],
            ["Multiply", 3, ["Power", ["Fn", "f", 0, "x"], 2], ["Fn", "f", 1, "x"]],
        ),
        (
            "e^{f(x)}",
            ["Exp", ["Fn", "f", 0, "x"]],
            ["Multiply", ["Exp", ["Fn", "f", 0, "x"]], ["Fn", "f", 1, "x"]],
        ),
        (
            "sqrt(f(x))",
            ["Sqrt", ["Fn", "f", 0, "x"]],
            [
                "Divide",
                ["Fn", "f", 1, "x"],
                ["Multiply", 2, ["Sqrt", ["Fn", "f", 0, "x"]]],
            ],
        ),
        (
            "ln(f(x))",
            ["Ln", ["Fn", "f", 0, "x"]],
            ["Divide", ["Fn", "f", 1, "x"], ["Fn", "f", 0, "x"]],
        ),
        (
            "x^2 f(x)",
            ["Multiply", ["Power", "x", 2], ["Fn", "f", 0, "x"]],
            [
                "Add",
                ["Multiply", 2, "x", ["Fn", "f", 0, "x"]],
                ["Multiply", ["Power", "x", 2], ["Fn", "f", 1, "x"]],
            ],
        ),
        (
            "f(x)/g(x)",
            ["Divide", ["Fn", "f", 0, "x"], ["Fn", "g", 0, "x"]],
            [
                "Divide",
                [
                    "Subtract",
                    ["Multiply", ["Fn", "f", 1, "x"], ["Fn", "g", 0, "x"]],
                    ["Multiply", ["Fn", "f", 0, "x"], ["Fn", "g", 1, "x"]],
                ],
                ["Power", ["Fn", "g", 0, "x"], 2],
            ],
        ),
        (
            "f(g(x))",
            ["Fn", "f", 0, ["Fn", "g", 0, "x"]],
            [
                "Multiply",
                ["Fn", "f", 1, ["Fn", "g", 0, "x"]],
                ["Fn", "g", 1, "x"],
            ],
        ),
    ]
    failures = 0
    for label, source, answer in cases:
        question = {
            "id": f"self-test/abstract/{label}",
            "family": "abstract",
            "template": 0,
            "role": "basic",
            "prompt": label,
            "source": [source],
            "answers": [answer],
            "domain": {"variable": "x", "intervals": [[-2.0, 2.0]], "guards": []},
        }
        try:
            check_question(question)
        except (AssertionError, TypeError, ValueError, ZeroDivisionError, UnsupportedExpression) as error:
            failures += 1
            print(f"SELF-TEST FAIL {label}: {error}", file=sys.stderr)
    print(f"self-test: {len(cases) - failures}/{len(cases)} abstract cases passed")
    return 1 if failures else 0


def integral_self_test() -> int:
    """Hand-made integrals, each with a key to accept and a key to refuse."""

    minus_infinity = ["Negate", "Infinity"]
    x_squared = ["Power", "x", 2]
    # label, answer kind, integrand, limits, right key, wrong key
    cases: list[tuple[str, str, Any, list[Any] | None, Any, Any]] = [
        # Without the bars the key has no value where x is negative.
        ("1/x", "antiderivative", ["Divide", 1, "x"], None, ["Ln", ["Abs", "x"]], ["Ln", "x"]),
        (
            "x^(1/3)",
            "antiderivative",
            ["Power", "x", ["Divide", 1, 3]],
            None,
            ["Divide", ["Multiply", 3, ["Power", "x", ["Divide", 4, 3]]], 4],
            ["Divide", ["Multiply", 4, ["Power", "x", ["Divide", 4, 3]]], 3],
        ),
        ("(sec x)^2", "antiderivative", ["Power", ["Sec", "x"], 2], None, ["Tan", "x"], ["Sec", "x"]),
        ("x^2 on [0,2]", "value", x_squared, [0, 2], ["Divide", 8, 3], 3),
        ("cos x on [0,pi/2]", "value", ["Cos", "x"], [0, ["Divide", "Pi", 2]], 1, -1),
        ("x on [2,0]", "value", "x", [2, 0], -2, 2),
        ("1/x^2 on [1,oo)", "improper", ["Divide", 1, x_squared], [1, "Infinity"], 1, "Diverges"),
        (
            "1/(1+x^2) on (-oo,oo)",
            "improper",
            ["Divide", 1, ["Add", 1, x_squared]],
            [minus_infinity, "Infinity"],
            "Pi",
            ["Divide", "Pi", 2],
        ),
        ("1/sqrt(x) on [0,1]", "improper", ["Divide", 1, ["Sqrt", "x"]], [0, 1], 2, 1),
        ("ln x on [0,1]", "improper", ["Ln", "x"], [0, 1], -1, 1),
        ("x^(-2/3) on [-1,1]", "improper", ["Power", "x", ["Divide", -2, 3]], [-1, 1], 6, 0),
        ("1/x on [1,oo)", "improper", ["Divide", 1, "x"], [1, "Infinity"], "Diverges", 0),
        # -2 is what F(1) - F(-1) gives when the point 0 is missed.
        ("1/x^2 on [-1,1]", "improper", ["Divide", 1, x_squared], [-1, 1], "Diverges", -2),
        # The two sides cancel, but each of them diverges.
        ("1/x on [-1,1]", "improper", ["Divide", 1, "x"], [-1, 1], "Diverges", 0),
        ("1/(x-2) on [0,2]", "improper", ["Divide", 1, ["Add", "x", -2]], [0, 2], "Diverges", 0),
        ("x^(-4/3) on [-1,0]", "improper", ["Power", "x", ["Divide", -4, 3]], [-1, 0], "Diverges", -3),
        ("tan x on [0,pi/2]", "improper", ["Tan", "x"], [0, ["Divide", "Pi", 2]], "Diverges", 1),
        ("e^(-x) on (-oo,0]", "improper", ["Exp", ["Negate", "x"]], [minus_infinity, 0], "Diverges", -1),
    ]
    failures = 0
    for label, kind, integrand, limits, right, wrong in cases:
        question: dict[str, Any] = {
            "answerKind": kind,
            "source": [integrand],
            "domain": {"variable": "x", "intervals": [[-1.3, -0.2], [0.2, 1.3]], "guards": []},
        }
        if limits is not None:
            question["limits"] = limits
        message = integral_failure({**question, "answers": [right]})
        if message is not None:
            failures += 1
            print(f"SELF-TEST FAIL {label}: the right key is refused: {message}", file=sys.stderr)
        message = integral_failure({**question, "answers": [wrong]})
        if message is None or message.startswith("cannot be decided"):
            failures += 1
            print(f"SELF-TEST FAIL {label}: the wrong key is not refused ({message})", file=sys.stderr)
    print(f"self-test: {2 * len(cases) - failures}/{2 * len(cases)} integral keys judged correctly")
    return 1 if failures else 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--corpus", type=Path, default=DEFAULT_CORPUS)
    parser.add_argument("--limit", type=int, default=None, help="questions per family; omit for the full corpus")
    parser.add_argument(
        "--strand", choices=("derivatives", "integrals"), default=None, help="check one part; omit for both"
    )
    parser.add_argument(
        "--self-test", action="store_true", help="run the built-in abstract-function and integral cases"
    )
    args = parser.parse_args()
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be positive")
    if args.self_test:
        return max(abstract_self_test(), integral_self_test())

    try:
        corpus = load_corpus(args.corpus)
    except (OSError, json.JSONDecodeError, AssertionError) as error:
        print(f"CORPUS ERROR: {error}", file=sys.stderr)
        return 2

    status = 0
    if args.strand != "integrals":
        questions = selected_questions(corpus["questions"], args.limit)
        status = run_derivatives(questions, show_progress=args.limit is None)
    if args.strand != "derivatives":
        integrals = selected_questions(corpus["integrals"]["questions"], args.limit)
        status = max(status, run_integrals(integrals))
    return status


def run_derivatives(questions: list[dict[str, Any]], show_progress: bool) -> int:
    failures: list[tuple[str, str]] = []
    unsupported = 0
    for index, question in enumerate(questions, start=1):
        try:
            if question["family"] not in SUPPORTED_FAMILIES:
                unsupported += 1
            check_question(question)
        except UnsupportedExpression as error:
            unsupported += 1
            if question["family"] in SUPPORTED_FAMILIES:
                failures.append((question["id"], f"unsupported expression in supported family: {error}"))
        except (AssertionError, TypeError, ValueError, ZeroDivisionError) as error:
            failures.append((question["id"], str(error)))
        if index % 250 == 0 and show_progress:
            print(f"checked {index}/{len(questions)}")

    checked = len(questions) - unsupported
    print(
        f"checked={checked} unsupported={unsupported} failures={len(failures)} "
        f"numericFallbackIdentities={NUMERIC_FALLBACK_IDENTITIES}"
    )
    if failures:
        for question_id, message in failures[:20]:
            print(f"FAIL {question_id}: {message}", file=sys.stderr)
        if len(failures) > 20:
            print(f"... and {len(failures) - 20} more failures", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
