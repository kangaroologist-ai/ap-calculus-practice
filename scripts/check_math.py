#!/usr/bin/env python3
"""Independent SymPy checks for the generated question corpus.

The TypeScript generator is deliberately not used as the oracle here.  This
script converts the stored MathJSON-like expressions to SymPy expressions and
checks each supported family with the appropriate calculus rule.  ``--limit``
means that many questions to check per family; the default checks the complete
registered-template corpus (100 seeds for Derivatives, 20 for Integrals and for
Limits).  ``--strand`` checks only one of the three parts.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import signal
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Callable, Iterator, NamedTuple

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


# Limits. A side of the point is one variable s > 0: x = a - s or x = a + s with
# s -> 0, and x = s or x = -s with s -> oo for an infinite point. So |x - a| has
# its own sign on each side.
K = sp.Symbol("k", real=True)
DOES_NOT_EXIST = "DNE"
OSCILLATES = "oscillates"
# Time of the processor, not of the clock: a busy computer does not change it.
LIMIT_SECONDS = 3.0
NEAR_DIGITS = 50
EXACT = 1e-30
# The nearest values are 1e-14 from the point (or 1e20 out), at 50 digits.
CLOSE = 1e-10


class Undecided(Exception):
    """SymPy, or the look at the numbers, gives no answer."""


class OutOfTime(BaseException):
    """Not an Exception, so that no handler inside SymPy can swallow it."""


class Side(NamedTuple):
    name: str
    anchor: sp.Expr
    start: Any  # the anchor as an mpmath number
    direction: int
    infinite: bool


# The limit of a stored formula on one side: a number, an infinity or OSCILLATES.
LimitOf = Callable[[Any, str, Side], Any]


@contextmanager
def time_limit(seconds: float) -> Iterator[None]:
    def stop(*_: Any) -> None:
        raise OutOfTime

    signal.signal(signal.SIGVTALRM, stop)
    # It rings again each second, in case the first one falls into a destructor.
    signal.setitimer(signal.ITIMER_VIRTUAL, seconds, 1)
    try:
        yield
    except OutOfTime:
        raise Undecided(f"no result after {seconds:g} s") from None
    finally:
        signal.setitimer(signal.ITIMER_VIRTUAL, 0)


def names_in(expr: Any) -> set[str]:
    if isinstance(expr, str):
        return set() if expr in {"e", "ExponentialE", "Pi"} else {expr}
    if isinstance(expr, list):
        return set().union(*map(names_in, expr[1:]))
    return set()


def sides_of(limit: dict[str, Any]) -> list[Side]:
    point = limit_value(limit["point"])
    if point.is_infinite:
        return [Side("end", sp.Integer(0), mpmath.mpf(0), 1 if point == sp.oo else -1, True)]
    start = precise(point)
    both = [Side("left", point, start, -1, False), Side("right", point, start, 1, False)]
    return [side for side in both if limit.get("side") in (None, side.name)]


def formulas_on(q: dict[str, Any], side: Side) -> list[Any]:
    """The formulas that hold on this side: two bounds, or one formula."""

    if q["limit"]["form"] == "pieces":
        return [q["source"][0 if side.name == "left" else 1]]
    return q["source"]


def symbolic_limit(tree: Any, name: str, side: Side) -> Any:
    s = sp.Symbol("s", positive=True)
    try:
        # to_sympy puts the entry of the dict in the place of the variable.
        expr = to_sympy(tree, {name: side.anchor + side.direction * s})
        value = sp.limit(expr, s, sp.oo if side.infinite else 0, "-" if side.infinite else "+")
    except Exception as error:  # SymPy raises many types, also AssertionError
        raise Undecided(f"{type(error).__name__}: {error}") from error
    if isinstance(value, sp.AccumBounds):
        return OSCILLATES
    if value in (sp.oo, -sp.oo):
        return value
    if (
        not value.free_symbols <= {K}
        or value.has(sp.Limit, sp.AccumBounds, sp.oo, -sp.oo, sp.zoo, sp.nan)
        or value.is_real is False
    ):
        raise Undecided(f"SymPy gives {value!s}")
    return value


def numeric_limit(tree: Any, name: str, side: Side) -> Any:
    """The same from values close to the point, or far out for an infinite point."""

    def at(distance: Any) -> Any:
        return real_value(tree, {name: side.start + side.direction * distance})

    with mpmath.workdps(NEAR_DIGITS):
        exponents = range(4, 21) if side.infinite else range(-4, -15, -1)
        distances = [mpmath.mpf(10) ** exponent for exponent in exponents]
        # Uneven steps, so that no oscillation looks settled.
        uneven = [1 + mpmath.mpf(37 * index) / 100 for index in range(24)]
        try:
            steps = [at(distance) for distance in distances]
            far = [at(distances[len(distances) // 2] * factor) for factor in uneven]
            near = [at(distances[-1] * factor) for factor in uneven]
        except (ValueError, ZeroDivisionError, OverflowError) as error:
            raise Undecided(f"no value near the point: {error}") from error
        last = near[0]
        if all(abs(value - last) <= CLOSE * max(1, abs(last)) for value in near):
            return sp.Float(mpmath.nstr(last, 40), 40)
        # Without a bound: each step is ten times closer, and the gains do not
        # shrink. A function with a finite limit has shrinking gains.
        gains = [abs(after) - abs(before) for before, after in zip(steps, steps[1:])]
        one_sign = all(value > 0 for value in steps) or all(value < 0 for value in steps)
        if one_sign and all(gain > 0 for gain in gains) and gains[-1] >= gains[0] / 2:
            return sp.oo if last > 0 else -sp.oo
        spread, spread_far = max(near) - min(near), max(far) - min(far)
        if spread > 0.01 and spread >= spread_far / 2 and max(map(abs, near)) < 1e6:
            return OSCILLATES
    raise Undecided("the values do not settle")


def same_value(left: Any, right: Any, tolerance: float) -> bool:
    if isinstance(left, str) or isinstance(right, str):
        return isinstance(left, str) and isinstance(right, str) and left == right
    if left == right:
        return True
    if left.is_infinite or right.is_infinite:
        return False
    size = max(1, abs(sp.N(right, 40)))
    return bool(abs(sp.N(left - right, 40)) <= tolerance * size)


def computed_limit(q: dict[str, Any], limit_of: LimitOf, tolerance: float) -> Any:
    name = q["domain"]["variable"]
    values = [
        limit_of(tree, name, side) for side in sides_of(q["limit"]) for tree in formulas_on(q, side)
    ]
    agree = OSCILLATES not in [value for value in values if isinstance(value, str)] and all(
        same_value(values[0], value, tolerance) for value in values[1:]
    )
    bounds = q["limit"]["form"] == "bounds"
    if bounds and not agree:
        raise AssertionError(f"the two bounds do not have one limit: {values}")
    if bounds and not values[0].is_infinite:
        # The points of check_near_point can miss a change of order closer in. The gap
        # goes to 0, so it is positive close to the point exactly when 1/gap goes to oo.
        lower, upper = q["source"]
        for side in sides_of(q["limit"]):
            inverse = limit_of(["Divide", 1, ["Add", upper, ["Negate", lower]]], name, side)
            if isinstance(inverse, str) or inverse != sp.oo:
                raise AssertionError(f"the lower bound is not below the upper one close to the point ({side.name})")
    return values[0] if agree else DOES_NOT_EXIST


def value_at_point(q: dict[str, Any]) -> sp.Expr:
    limit, name = q["limit"], q["domain"]["variable"]
    if "value" in limit:
        value = to_sympy(limit["value"], {})
    elif limit["form"] == "pieces" and limit.get("closed") in {"left", "right"}:
        piece = q["source"][0 if limit["closed"] == "left" else 1]
        value = to_sympy(piece, {name: limit_value(limit["point"])})
    else:
        raise AssertionError("f has no value at the point")
    if not value.free_symbols <= {K} or value.has(sp.oo, -sp.oo, sp.zoo, sp.nan):
        raise AssertionError(f"the value at the point is not a number: {value!s}")
    return value


def solved_constant(q: dict[str, Any], limit_of: LimitOf, tolerance: float) -> sp.Expr:
    """The one k with left limit = right limit = value at the point."""

    name = q["domain"]["variable"]
    left, right = [
        limit_of(tree, name, side) for side in sides_of(q["limit"]) for tree in formulas_on(q, side)
    ]
    if any(isinstance(value, str) or value.is_infinite for value in (left, right)):
        raise AssertionError(f"a one-sided limit is not a number: {left!s}, {right!s}")
    differences = [sp.expand(left - right), sp.expand(left - value_at_point(q))]
    with_k = [difference for difference in differences if K in difference.free_symbols]
    if not all(same_value(d, sp.Integer(0), tolerance) for d in differences if d not in with_k):
        raise AssertionError("no k makes f continuous")
    if not with_k:
        raise AssertionError("each k makes f continuous")
    try:
        solutions = sp.solveset(with_k[0], K, sp.S.Reals)
    except Exception as error:
        raise Undecided(f"{type(error).__name__}: {error}") from error
    if solutions is not sp.S.EmptySet and not isinstance(solutions, sp.FiniteSet):
        raise Undecided(f"SymPy solves for k: {solutions}")
    fitting = [
        root
        for root in solutions
        if all(same_value(d.subs(K, root), sp.Integer(0), tolerance) for d in with_k[1:])
    ]
    if len(fitting) != 1:
        raise AssertionError(f"not exactly one k makes f continuous: {fitting}")
    return fitting[0]


def judge_limit(q: dict[str, Any], limit_of: LimitOf, tolerance: float) -> None:
    key = q["answers"][0]
    expected = DOES_NOT_EXIST if key == DOES_NOT_EXIST else limit_value(key)
    solve = solved_constant if q["answerKind"] == "constant" else computed_limit
    found = solve(q, limit_of, tolerance)
    if not same_value(found, expected, tolerance):
        raise AssertionError(f"the result is {found!s}, the key is {expected!s}")


def check_limit_shape(q: dict[str, Any]) -> None:
    kind, limit, name = q.get("answerKind"), q.get("limit"), q["domain"]["variable"]
    if kind not in {"limit", "constant"} or not isinstance(limit, dict) or "point" not in limit:
        raise AssertionError(f"not a limit question: {kind!r}, {limit!r}")
    form = limit.get("form")
    if form not in {"one", "pieces", "bounds"} or limit.get("side") not in {None, "left", "right"}:
        raise AssertionError(f"unsupported limit {limit!r}")
    if len(q["source"]) != (1 if form == "one" else 2) or len(q["answers"]) != 1:
        raise AssertionError("wrong number of formulas or keys")
    if name not in {"x", "h"}:
        raise AssertionError(f"unsupported variable {name!r}")
    constant = kind == "constant"
    if not names_in(["Add", *q["source"]]) <= ({name, "k"} if constant else {name}):
        raise AssertionError(f"unexpected symbol in {q['source']}")
    if limit_value(limit["point"]).is_infinite and (
        constant or form == "pieces" or any(field in limit for field in ("side", "closed", "value"))
    ):
        raise AssertionError("an infinite point has no sides and no value")
    if constant and (form == "bounds" or limit.get("side")):
        raise AssertionError("a constant question needs both sides of f")


def check_near_point(q: dict[str, Any]) -> None:
    """f is real on each side that counts, and two bounds are in order there."""

    name = q["domain"]["variable"]
    with mpmath.workdps(NEAR_DIGITS):
        for side in sides_of(q["limit"]):

            def at(tree: Any, distance: Any) -> Any:
                values = {name: side.start + side.direction * distance, "k": mpmath.mpf(1)}
                try:
                    return real_value(tree, values)
                except (ValueError, ZeroDivisionError) as error:
                    raise AssertionError(f"no real value near the point ({side.name}): {error}") from error

            trees = formulas_on(q, side)
            for exponent in (3, 6, 9):
                for tree in trees:
                    at(tree, mpmath.mpf(10) ** (exponent if side.infinite else -exponent))
            if q["limit"]["form"] != "bounds":
                continue
            for index in range(1, 11):
                distance = mpmath.mpf(100 * index) if side.infinite else mpmath.mpf(index) / 20
                if not at(trees[0], distance) < at(trees[1], distance):
                    raise AssertionError(
                        f"the lower bound is not below the upper one, {mpmath.nstr(distance)} from the point"
                    )


def check_limit(q: dict[str, Any]) -> bool:
    """Raises for a wrong key. True when the numbers decided, not SymPy."""

    check_limit_shape(q)
    check_near_point(q)
    try:
        with time_limit(LIMIT_SECONDS):
            judge_limit(q, symbolic_limit, EXACT)
        return False
    except Undecided as error:
        reason = str(error)
    try:
        with time_limit(LIMIT_SECONDS):
            judge_limit(q, numeric_limit, CLOSE)
    except Undecided as error:
        raise AssertionError(f"cannot be decided: {reason}; with numbers: {error}") from error
    return True


def limit_result(q: dict[str, Any]) -> tuple[str | None, bool]:
    """Why the key is wrong or cannot be decided, and whether the numbers decided."""

    try:
        return None, check_limit(q)
    except AssertionError as error:
        return str(error), False
    except Exception as error:  # SymPy raises many types; none of them may skip a case.
        return f"cannot be decided: {type(error).__name__}: {error}", False


def limit_kind(q: dict[str, Any]) -> str:
    if q.get("answerKind") == "constant":
        return "constant"
    key = q["answers"][0]
    if key == DOES_NOT_EXIST:
        return "dne"
    if key == "Infinity":
        return "infinity"
    return "minusInfinity" if key == ["Negate", "Infinity"] else "number"


def run_limits(questions: list[dict[str, Any]]) -> int:
    # Different seeds can give the same question; each one is checked once.
    distinct: dict[str, dict[str, Any]] = {}
    identities = []
    for question in questions:
        identity = json.dumps(
            [question["source"], question["answers"], question.get("answerKind"), question.get("limit"), question["domain"]],
            sort_keys=True,
        )
        identities.append(identity)
        distinct.setdefault(identity, question)
    with ProcessPoolExecutor(max_workers=min(8, os.cpu_count() or 1)) as pool:
        results = dict(zip(distinct, pool.map(limit_result, distinct.values(), chunksize=8)))
    failures = [
        f"FAIL {question['templateKey']} ({question['id']}): {results[identity][0]}"
        for question, identity in zip(questions, identities)
        if results[identity][0] is not None
    ]
    for line in failures[:20]:
        print(line, file=sys.stderr)
    if len(failures) > 20:
        print(f"... and {len(failures) - 20} more failures", file=sys.stderr)
    by_numbers = Counter(
        distinct[identity]["templateKey"] for identity, (_, numeric) in results.items() if numeric
    )
    for template_key, count in sorted(by_numbers.items()):
        print(f"decided by numbers, not by SymPy: {template_key} ({count})")
    counts = Counter(map(limit_kind, questions))
    kinds = " ".join(
        f"{kind}={counts[kind]}" for kind in ("number", "infinity", "minusInfinity", "dne", "constant")
    )
    print(
        f"limits: checked={len(questions)} failures={len(failures)} "
        f"numericFallbacks={sum(by_numbers.values())} {kinds}"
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
    check_header(corpus.get("limits"), 20, "limits")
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


def limit_self_test() -> int:
    """Hand-made limits, each with a key to accept and a key to refuse."""

    minus_infinity = ["Negate", "Infinity"]
    half_pi, x_squared = ["Divide", "Pi", 2], ["Power", "x", 2]
    exp_x = ["Exp", "x"]

    def plus(*terms: Any) -> list[Any]:
        return ["Add", *terms]

    def times(*factors: Any) -> list[Any]:
        return ["Multiply", *factors]

    def over(top: Any, bottom: Any) -> list[Any]:
        return ["Divide", top, bottom]

    def one(point: Any, side: str | None = None) -> dict[str, Any]:
        return {"point": point, "form": "one", **({"side": side} if side else {})}

    bars = over(["Abs", plus("x", -3)], plus("x", -3))
    root = ["Sqrt", plus(times(4, x_squared), 9)]
    line, parabola = plus(times(4, "x"), -4), x_squared
    # label, formulas, limit, right key, wrong key. Some keys are fractions, because
    # an f-string cannot format a SymPy fraction without !s.
    cases: list[tuple[str, list[Any], dict[str, Any], Any, Any]] = [
        ("(x+1)/(x^2-2) at 3", [over(plus("x", 1), plus(x_squared, -2))], one(3), over(4, 7), over(4, 9)),
        ("(x^2-4)/(sqrt x-sqrt 2) at 2",
         [over(plus(x_squared, -4), plus(["Sqrt", "x"], ["Negate", ["Sqrt", 2]]))], one(2), times(8, ["Sqrt", 2]), 8),
        ("(4cos^2 x-3)/(1-2sin x) at pi/6",
         [over(plus(times(4, ["Power", ["Cos", "x"], 2]), -3), plus(1, ["Negate", times(2, ["Sin", "x"])]))],
         one(over("Pi", 6)), 2, -2),
        ("sin 3x/(6x) at 0", [over(["Sin", times(3, "x")], times(6, "x"))], one(0), over(1, 2), 2),
        ("x^2 sin(1/x) at 0", [times(x_squared, ["Sin", over(1, "x")])], one(0), 0, "DNE"),
        ("(x+cos x)/x at pi/2", [over(plus("x", ["Cos", "x"]), "x")], one(half_pi), 1, 0),
        # A number for a limit that does not exist.
        ("|x-3|/(x-3) at 3", [bars], one(3), "DNE", 1),
        ("sin(2/x) at 0", [["Sin", over(2, "x")]], one(0), "DNE", 0),
        ("1/(1+e^(1/x)) at 0", [over(1, plus(1, ["Exp", over(1, "x")]))], one(0), "DNE", 1),
        # An infinity for a limit that does not exist, and the other way round.
        ("1/x at 0", [over(1, "x")], one(0), "DNE", "Infinity"),
        ("1/x^2 at 0", [over(1, x_squared)], one(0), "Infinity", "DNE"),
        # The wrong infinity.
        ("-2/(x+1)^2 at -1", [over(-2, ["Power", plus("x", 1), 2])], one(-1), minus_infinity, "Infinity"),
        ("3/(x-2) at 2-", [over(3, plus("x", -2))], one(2, "left"), minus_infinity, "Infinity"),
        ("cot x at pi-", [["Cot", "x"]], one("Pi", "left"), minus_infinity, "Infinity"),
        ("(x-2)ln(x+1) at -1+", [times(plus("x", -2), ["Ln", plus("x", 1)])], one(-1, "right"),
         "Infinity", minus_infinity),
        # The value of the other side.
        ("|x-3|/(x-3) at 3-", [bars], one(3, "left"), -1, 1),
        ("e^(1/x) at 0-", [["Exp", over(1, "x")]], one(0, "left"), 0, "Infinity"),
        ("pieces at 2-", [plus(times(5, "x"), -3), plus(x_squared, 4)],
         {"point": 2, "side": "left", "form": "pieces"}, 7, 8),
        ("equal pieces at 1", [plus("x", 3), plus(5, ["Negate", "x"])], {"point": 1, "form": "pieces"}, 4, "DNE"),
        ("different pieces at 2", [plus(times(5, "x"), -3), plus(times(4, "x"), 3)],
         {"point": 2, "form": "pieces", "closed": "left"}, "DNE", 7),
        ("x^2-1 with a dot at 2", [plus(x_squared, -1)], {"point": 2, "form": "one", "value": 9}, 3, 9),
        ("two bounds at 2", [line, parabola], {"point": 2, "form": "bounds"}, 4, 2),
        # Infinite points.
        ("(5x^2-1)/(2x^2+3x) at oo",
         [over(plus(times(5, x_squared), -1), plus(times(2, x_squared), times(3, "x")))], one("Infinity"),
         over(5, 2), 0),
        ("(-2x^5+3)/(x^2+4) at -oo",
         [over(plus(times(-2, ["Power", "x", 5]), 3), plus(x_squared, 4))], one(minus_infinity),
         "Infinity", minus_infinity),
        ("sqrt(4x^2+9)/(3x) at -oo", [over(root, times(3, "x"))], one(minus_infinity), over(-2, 3), over(2, 3)),
        ("x^5/e^x at oo", [over(["Power", "x", 5], exp_x)], one("Infinity"), 0, "Infinity"),
        ("sqrt x/ln x at oo", [over(["Sqrt", "x"], ["Ln", "x"])], one("Infinity"), "Infinity", 0),
        ("(4+3^x)/(7-2^x) at -oo",
         [over(plus(4, ["Power", 3, "x"]), plus(7, ["Negate", ["Power", 2, "x"]]))], one(minus_infinity),
         over(4, 7), -1),
        ("(3x^2+cos x)/(2x^2+1) at -oo",
         [over(plus(times(3, x_squared), ["Cos", "x"]), plus(times(2, x_squared), 1))], one(minus_infinity),
         over(3, 2), "DNE"),
        ("cos x at oo", [["Cos", "x"]], one("Infinity"), "DNE", 0),
        ("bounds at oo", [over(-1, "x"), over(1, "x")], {"point": "Infinity", "form": "bounds"}, 0, 1),
        # The variable h.
        ("((2+h)^3-8)/h at 0", [over(plus(["Power", plus(2, "h"), 3], -8), "h")], one(0), 12, 8),
        ("(e^(2+h)-e^2)/h at 0", [over(plus(["Exp", plus(2, "h")], ["Negate", ["Exp", 2]]), "h")], one(0),
         ["Exp", 2], "ExponentialE"),
        ("(ln(e+h)-1)/h at 0", [over(plus(["Ln", plus("ExponentialE", "h")], -1), "h")], one(0),
         over(1, "ExponentialE"), 1),
    ]
    # The same for the k that makes f continuous.
    constants: list[tuple[str, list[Any], dict[str, Any], Any, Any]] = [
        ("kx+1 beside x^2+3 at 2", [plus(times("k", "x"), 1), plus(x_squared, 3)],
         {"point": 2, "form": "pieces", "closed": "right"}, 3, 4),
        ("k^2+x^2 beside kx+2k at 2", [plus(x_squared, ["Power", "k", 2]), plus(times("k", "x"), times(2, "k"))],
         {"point": 2, "form": "pieces", "closed": "left"}, 2, -2),
        ("k sqrt(x+1) beside x+5 at 3", [times("k", ["Sqrt", plus("x", 1)]), plus("x", 5)],
         {"point": 3, "form": "pieces", "closed": "left"}, 4, 2),
        # f(2) = 6. With k = -3 only the right side goes to 6; the left one goes to -6.
        ("one side fits", [times("k", "x"), plus(["Power", "k", 2], "x", -5)],
         {"point": 2, "form": "pieces", "value": 6}, 3, -3),
        ("(x^2-9)/(x-3) and f(3)=k", [over(plus(x_squared, -9), plus("x", -3))],
         {"point": 3, "form": "one", "value": "k"}, 6, 0),
    ]
    # Questions that are wrong with every key; the key here is what a careless check accepts.
    broken: list[tuple[str, str, list[Any], dict[str, Any], Any]] = [
        ("bounds in the wrong order", "limit", [parabola, line], {"point": 2, "form": "bounds"}, 4),
        # In order at 0.05 and farther out, but the upper bound is negative closer to 0.
        ("bounds that change their order near 0", "limit",
         [0, times(x_squared, plus(x_squared, over(-1, 100000)))], {"point": 0, "form": "bounds"}, 0),
        ("bounds with different limits", "limit", ["x", plus(x_squared, 1)], {"point": 2, "form": "bounds"}, 5),
        ("sqrt x at 0 has no left side", "limit", [["Sqrt", "x"]], one(0), 0),
        ("k = 2 and k = -2", "constant", [times(["Power", "k", 2], "x"), plus("x", 6)],
         {"point": 2, "form": "pieces", "closed": "left"}, 2),
        ("no value at the point", "constant", [times("k", "x"), plus("x", 4)], {"point": 2, "form": "pieces"}, 3),
    ]

    def question(kind: str, source: list[Any], limit: dict[str, Any], key: Any) -> dict[str, Any]:
        variable = "h" if "h" in names_in(["Add", *source]) else "x"
        return {
            "answerKind": kind,
            "source": source,
            "limit": limit,
            "answers": [key],
            "domain": {"variable": variable, "intervals": [], "guards": []},
        }

    def by_numbers(q: dict[str, Any]) -> str | None:
        try:
            judge_limit(q, numeric_limit, CLOSE)
        except AssertionError as error:
            return str(error)
        except Undecided as error:
            return f"cannot be decided: {error}"
        return None

    judged, failures = 0, 0

    def expect(label: str, accepted: bool, message: str | None) -> None:
        nonlocal judged, failures
        judged += 1
        if accepted and message is not None:
            failures += 1
            print(f"SELF-TEST FAIL {label}: the right key is refused: {message}", file=sys.stderr)
        elif not accepted and (message is None or message.startswith("cannot be decided")):
            failures += 1
            print(f"SELF-TEST FAIL {label}: the wrong key is not refused ({message})", file=sys.stderr)

    for kind, group in (("limit", cases), ("constant", constants)):
        for label, source, limit, right, wrong in group:
            for key, accepted in ((right, True), (wrong, False)):
                q = question(kind, source, limit, key)
                expect(label, accepted, limit_result(q)[0])
                # The numbers must judge each formula without k like SymPy.
                if "k" not in names_in(["Add", *source]):
                    expect(f"{label}, by numbers", accepted, by_numbers(q))
    for label, kind, source, limit, key in broken:
        expect(label, False, limit_result(question(kind, source, limit, key))[0])
    # The numbers must also refuse a key that is only close to the limit.
    less = over(plus(1, ["Negate", ["Cos", "x"]]), times(3, "x"))
    for key, accepted in ((0, True), (over(1, 10**7), False)):
        q = question("limit", [less], one(0), key)
        expect("(1-cos x)/(3x) at 0, by numbers", accepted, by_numbers(q))

    stopped = False
    try:
        with time_limit(0.05):
            while True:
                pass
    except Undecided:
        stopped = True
    expect("a case without an end is stopped", True, None if stopped else "it was not stopped")
    print(f"self-test: {judged - failures}/{judged} limit keys judged correctly")
    return 1 if failures else 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--corpus", type=Path, default=DEFAULT_CORPUS)
    parser.add_argument("--limit", type=int, default=None, help="questions per family; omit for the full corpus")
    parser.add_argument(
        "--strand",
        choices=("derivatives", "integrals", "limits"),
        default=None,
        help="check one part; omit for all three",
    )
    parser.add_argument(
        "--self-test", action="store_true", help="run the built-in abstract-function, integral and limit cases"
    )
    args = parser.parse_args()
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be positive")
    if args.self_test:
        return max(abstract_self_test(), integral_self_test(), limit_self_test())

    try:
        corpus = load_corpus(args.corpus)
    except (OSError, json.JSONDecodeError, AssertionError) as error:
        print(f"CORPUS ERROR: {error}", file=sys.stderr)
        return 2

    status = 0
    if args.strand in (None, "derivatives"):
        questions = selected_questions(corpus["questions"], args.limit)
        status = run_derivatives(questions, show_progress=args.limit is None)
    if args.strand in (None, "integrals"):
        integrals = selected_questions(corpus["integrals"]["questions"], args.limit)
        status = max(status, run_integrals(integrals))
    if args.strand in (None, "limits"):
        limits = selected_questions(corpus["limits"]["questions"], args.limit)
        status = max(status, run_limits(limits))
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
