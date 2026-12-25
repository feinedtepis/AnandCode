"""Prepare the local solutions.jsonl without executing downloaded code.

The first five questions keep their existing formats. Other ordinary problems
use size-prefixed input and typed output. Dataset-only answers are NOT verified.
"""
import ast
import csv
import json
import math
import re
import sys
import warnings
from collections import Counter

warnings.filterwarnings("ignore", category=SyntaxWarning)

FIRST_FIVE = {
    "two-sum", "add-two-numbers",
    "longest-substring-without-repeating-characters",
    "median-of-two-sorted-arrays", "longest-palindromic-substring"
}
INNER_UNORDERED = {
    "3sum", "4sum", "combination-sum", "combination-sum-ii",
    "combination-sum-iii", "combinations", "subsets", "subsets-ii",
    "group-anagrams"
}
OUTER_UNORDERED = {
    "permutations", "permutations-ii", "n-queens", "palindrome-partitioning",
    "increasing-subsequences", "non-decreasing-subsequences"
}
FLAT_UNORDERED = {
    "letter-combinations-of-a-phone-number", "generate-parentheses",
    "substring-with-concatenation-of-all-words", "restore-ip-addresses",
    "word-break-ii", "repeated-dna-sequences", "minimum-height-trees",
    "majority-element-ii", "find-all-duplicates-in-an-array",
    "find-all-numbers-disappeared-in-an-array"
}
SPECIAL = {
    "find-peak-element": "PEAK_INDEX",
    "course-schedule-ii": "TOPOLOGICAL_ORDER",
    "remove-element": "MUTATION_UNORDERED",
    "remove-duplicates-from-sorted-array": "MUTATION_PREFIX",
    "remove-duplicates-from-sorted-array-ii": "MUTATION_PREFIX",
    "move-zeroes": "MUTATION",
    "sort-colors": "MUTATION",
    "reverse-string": "MUTATION",
    "rotate-array": "MUTATION",
    "next-permutation": "MUTATION",
    "merge-sorted-array": "MUTATION",
    "rotate-image": "MUTATION",
    "set-matrix-zeroes": "MUTATION"
}
IDENTITY_OR_API = {
    "intersection-of-two-linked-lists", "linked-list-cycle",
    "linked-list-cycle-ii", "copy-list-with-random-pointer",
    "clone-graph", "clone-binary-tree-with-random-pointer",
    "lowest-common-ancestor-of-a-binary-tree",
    "lowest-common-ancestor-of-a-binary-search-tree",
    "lowest-common-ancestor-of-a-binary-tree-ii",
    "lowest-common-ancestor-of-a-binary-tree-iii",
    "lowest-common-ancestor-of-a-binary-tree-iv",
    "guess-number-higher-or-lower", "first-bad-version",
    "read-n-characters-given-read4", "read-n-characters-given-read4-ii-call-multiple-times",
    "search-in-a-sorted-array-of-unknown-size", "leftmost-column-with-at-least-a-one",
    "knows-celebrity", "find-the-celebrity"
}
NEEDS_CUSTOM = {
    "find-duplicate-subtrees", "unique-binary-search-trees-ii",
    "all-possible-full-binary-trees", "convert-sorted-array-to-binary-search-tree",
    "convert-sorted-list-to-binary-search-tree", "delete-node-in-a-bst",
    "smallest-sufficient-team", "maximum-split-of-positive-even-integers",
    "maximum-number-of-non-overlapping-substrings", "closest-divisors",
    "sort-array-by-parity", "sort-array-by-parity-ii", "sort-characters-by-frequency",
    "reorganize-string", "rearrange-string-k-distance-apart", "wiggle-sort",
    "wiggle-sort-ii", "find-peak-element-ii", "gray-code",
    "find-valid-matrix-given-row-and-column-sums", "restore-the-array-from-adjacent-pairs",
    "find-missing-observations", "reconstruct-itinerary", "find-original-array-from-doubled-array-ii",
    "rearrange-array-elements-by-sign-ii"
}
SCALARS = {
    "int", "long", "longlong", "longlongint", "unsigned", "unsignedint",
    "unsignedlong", "unsignedlonglong", "uint32_t", "uint64_t", "size_t",
    "bool", "string", "char", "double", "float"
}
INT_TYPES = SCALARS - {"bool", "string", "char", "double", "float"}
SAFE_JSON_INTEGER = (1 << 53) - 1


def literal(node):
    # Only data literals are accepted. No eval(), calls, imports or execution.
    if isinstance(node, ast.Constant):
        if node.value is None or type(node.value) in (int, float, bool, str):
            return node.value
    if isinstance(node, ast.Name) and node.id in ("true", "false", "null", "nullptr"):
        return {"true": True, "false": False, "null": None, "nullptr": None}[node.id]
    if isinstance(node, (ast.List, ast.Tuple)):
        return [literal(value) for value in node.elts]
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
        value = literal(node.operand)
        if type(value) in (int, float):
            return value if isinstance(node.op, ast.UAdd) else -value
    raise ValueError("not a simple literal")


def parse_input(text):
    expr = ast.parse("f(" + text.strip() + ")", mode="eval").body
    if not isinstance(expr, ast.Call) or expr.args or not expr.keywords:
        raise ValueError("expected named arguments")
    args = {}
    for keyword in expr.keywords:
        if keyword.arg is None or keyword.arg in args:
            raise ValueError("unsupported argument")
        args[keyword.arg] = literal(keyword.value)
    return args


def parse_literal(text):
    return literal(ast.parse(text.strip(), mode="eval").body)


def split_params(text):
    parts, current, depth = [], "", 0
    for ch in text:
        if ch == "," and depth == 0:
            parts.append(current.strip())
            current = ""
            continue
        current += ch
        if ch == "<":
            depth += 1
        elif ch == ">":
            depth -= 1
    if current.strip():
        parts.append(current.strip())
    return parts


def clean_type(text):
    return re.sub(r"\bconst\b|std::|[&\s]", "", text)


def supported_type(t):
    if t in SCALARS or t in ("TreeNode*", "ListNode*"):
        return True
    if t.startswith("vector<") and t.endswith(">"):
        return supported_type(t[7:-1])
    return False


def signature(row):
    method = row["entry_point"].split(".")[-1]
    code = re.sub(r"/\*.*?\*/|//[^\n]*", "", row["cpp"], flags=re.S)
    match = re.search(
        r"(?m)^\s*([A-Za-z_][\w:<>,*& \t]*?)\s+"
        + re.escape(method) + r"\s*\(([^(){};]*)\)\s*(?:const\s*)?\{",
        code
    )
    if not match:
        raise ValueError("function signature not recognized")
    result = clean_type(match.group(1))
    params = []
    for param in split_params(match.group(2)):
        # Default arguments are implementation helpers, not problem inputs.
        if "=" in param:
            continue
        part = re.fullmatch(r"(.*?)\s*([A-Za-z_]\w*)\s*", param, flags=re.S)
        if not part:
            raise ValueError("parameter syntax not recognized")
        kind, name = clean_type(part.group(1)), part.group(2)
        if not supported_type(kind):
            raise ValueError("unsupported parameter type: " + kind)
        params.append((name, kind))
    if not params:
        raise ValueError("no supported parameters")
    if result != "void" and not supported_type(result):
        raise ValueError("unsupported return type: " + result)
    return params, result


def int_bounds(t):
    if t == "int":
        return -(1 << 31), (1 << 31) - 1
    if t in ("unsigned", "unsignedint", "uint32_t"):
        return 0, (1 << 32) - 1
    if t.startswith("unsigned") or t in ("uint64_t", "size_t"):
        return 0, (1 << 64) - 1
    return -(1 << 63), (1 << 63) - 1


def validate(t, value):
    if t in INT_TYPES:
        low, high = int_bounds(t)
        if type(value) != int or not low <= value <= high:
            raise ValueError("integer outside declared type")
        return value
    if t in ("float", "double"):
        if type(value) not in (int, float) or not math.isfinite(float(value)):
            raise ValueError("invalid decimal")
        return value
    if t == "bool":
        if type(value) is not bool and not (type(value) == int and value in (0, 1)):
            raise ValueError("invalid boolean")
        return bool(value)
    if t in ("string", "char"):
        if not isinstance(value, str) or any(c in value for c in "\r\n\0"):
            raise ValueError("not a single-line string")
        if t == "char" and len(value) != 1:
            raise ValueError("not one character")
        return value
    if t == "ListNode*":
        if value is None:
            return []
        return validate("vector<int>", value)
    if t == "TreeNode*":
        if value is None:
            return []
        if not isinstance(value, list):
            raise ValueError("expected level-order tree")
        result = [None if x is None else validate("int", x) for x in value]
        while result and result[-1] is None:
            result.pop()
        # A non-null entry cannot occur after the queue of parent nodes ends.
        slots = 1
        for item in result:
            if slots == 0:
                raise ValueError("invalid tree structure")
            slots -= 1
            if item is not None:
                slots += 2
        return result
    if t.startswith("vector<"):
        if not isinstance(value, list):
            raise ValueError("expected array")
        return [validate(t[7:-1], item) for item in value]
    raise ValueError("unsupported type")


def bind_args(arguments, params, input_names):
    names = [name for name, _ in params]
    if set(arguments) == set(names):
        return [validate(t, arguments[name]) for name, t in params]
    if list(arguments) == input_names and len(input_names) == len(params):
        # The dataset sometimes uses a different parameter name than C++.
        return [validate(t, arguments[name]) for name, (_, t) in zip(input_names, params)]
    raise ValueError("input parameters do not match")


def encode_input(t, value):
    if t == "bool":
        return ("1" if value else "0") + "\n"
    if t in ("string", "char"):
        return value + "\n"
    if t in INT_TYPES or t in ("float", "double"):
        return str(value) + "\n"
    if t == "ListNode*":
        return encode_input("vector<int>", value)
    if t == "TreeNode*":
        return str(len(value)) + "\n" + " ".join("null" if x is None else str(x) for x in value) + "\n"
    inner = t[7:-1]
    if inner in INT_TYPES or inner in ("float", "double", "bool"):
        values = [str(int(x)) if type(x) == bool else str(x) for x in value]
        return str(len(value)) + "\n" + " ".join(values) + "\n"
    return str(len(value)) + "\n" + "".join(encode_input(inner, item) for item in value)


def input_instruction(t):
    if t in INT_TYPES:
        return "one integer" + (" (use long long or unsigned long long as appropriate)" if t != "int" else "")
    if t in ("float", "double"):
        return "one decimal number"
    if t == "bool":
        return "0 or 1"
    if t in ("string", "char"):
        return "one entire line (may contain spaces; use getline)"
    if t == "ListNode*":
        return "list length, then its integer values on the next line"
    if t == "TreeNode*":
        return "number of level-order entries, then entries on the next line (null means a missing node)"
    inner = t[7:-1]
    if inner in INT_TYPES or inner in ("float", "double", "bool"):
        return "array length, then all elements on the next line (0/1 for booleans)"
    return "array length, then for each element: " + input_instruction(inner)


def json_safe(value):
    if type(value) == int:
        return abs(value) <= SAFE_JSON_INTEGER
    if isinstance(value, list):
        return all(json_safe(x) for x in value)
    return True


def encode_output(t, value):
    value = validate(t, value)
    if t == "bool":
        return "true" if value else "false"
    if t in ("string", "char"):
        return value
    if t in INT_TYPES or t in ("float", "double"):
        return str(value)
    if not json_safe(value):
        raise ValueError("output JSON contains an integer beyond safe range")
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def parse_output(t, raw, example=False):
    if t in ("string", "char"):
        if example and raw.startswith(('"', "'")):
            return validate(t, parse_literal(raw))
        return validate(t, raw)
    if t == "bool" and raw.strip().lower() in ("true", "false"):
        return raw.strip().lower() == "true"
    return validate(t, parse_literal(raw))


def choose_checker(slug, result, desc):
    if slug in NEEDS_CUSTOM:
        raise ValueError("known multiple valid outputs or special checker needed")
    if slug in IDENTITY_OR_API or re.search(
        r"\binteractive problem\b|\bprovided api\b|\bread4\b|\bguess api\b",
        desc.lower()
    ):
        raise ValueError("node identity, interactive or external API needs special handling")
    if slug in SPECIAL:
        return SPECIAL[slug]
    if result == "void":
        raise ValueError("void return needs a modified-input checker")
    if re.search(r"\bin[- ]place\b|\bmodify (?:the|its|nums|matrix)\b.*?\breturn\b", desc.lower()):
        raise ValueError("possible modified input needs review")
    statement = desc.split("Example 1:", 1)[0].lower()
    # Explicit known collection rules take precedence over ambiguous wording.
    if slug in INNER_UNORDERED:
        return "FULLY_UNORDERED"
    if slug in OUTER_UNORDERED:
        return "OUTER_UNORDERED"
    if slug in FLAT_UNORDERED:
        return "JSON_UNORDERED"
    order = bool(re.search(r"(?:return|output|answer|result|solution).{0,90}\bin any order\b|\bany order\b.{0,40}(?:answer|result)", statement, re.S))
    any_answer = re.search(
        r"(?:return|find|output)\s+any\s+(?!order)|\bany (?:valid|possible|one of|such|of the)\b|"
        r"\b(?:multiple|more than one|several)\s+(?:valid\s+|possible\s+)?(?:answers?|solutions?|indices|ways to arrange)\b|"
        r"\b(?:answer|solution|result)\s+(?:is|may|might)\s+not unique\b|"
        r"\b(?:any of them|any answer|any solution|any one of|any one)\b|\bif there (?:are|is) multiple (?:ways|choices|optimal)\b",
        statement
    )
    # For scalar/string outputs, "any order" may refer to processing only.
    if any_answer:
        raise ValueError("possible multiple correct answers; custom checker needed")
    if result.startswith("vector<"):
        if order:
            if result.startswith("vector<vector<"):
                raise ValueError("nested order rules need review")
            return "JSON_UNORDERED"
        if result in ("vector<double>", "vector<float>"):
            return "JSON_FLOAT"
        return "JSON_EXACT"
    if result == "TreeNode*":
        if any_answer or order:
            raise ValueError("multiple tree shapes need special checker")
        return "JSON_TREE"
    if result == "ListNode*":
        return "JSON_EXACT"
    if result in INT_TYPES:
        return "INTEGER"
    if result == "bool":
        return "BOOLEAN"
    if result in ("float", "double"):
        return "FLOAT_RELATIVE"
    if result in ("string", "char"):
        if any_answer:
            raise ValueError("multiple string answers need special checker")
        return "EXACT"
    raise ValueError("unknown output checker")


def output_instruction(checker, result):
    if checker.startswith("MUTATION"):
        return "Print the modified array or matrix as a JSON array. For removal problems print only the kept prefix (its length is k)."
    if checker == "PEAK_INDEX":
        return "Print any valid zero-based peak index."
    if checker == "TOPOLOGICAL_ORDER":
        return "Print a JSON array of courses in any valid order, or [] if impossible."
    if result == "bool":
        return "Print true or false (1 or 0 also accepted)."
    if result in INT_TYPES:
        return "Print one integer."
    if result in ("double", "float"):
        return "Print one decimal with sufficient precision (absolute or relative tolerance 1e-5)."
    if result in ("string", "char"):
        return "Print the answer exactly, without surrounding quotes."
    if result == "TreeNode*":
        return "Print a JSON level-order array; use null for missing children and omit trailing nulls."
    if checker in ("JSON_UNORDERED", "FULLY_UNORDERED", "OUTER_UNORDERED"):
        return "Print the answer as a JSON array with brackets, commas and quoted string values. " + {
            "JSON_UNORDERED": "Element order is ignored.",
            "FULLY_UNORDERED": "Both inner and outer ordering are ignored.",
            "OUTER_UNORDERED": "Only outer ordering is ignored."
        }[checker]
    return "Print the answer as a JSON array with brackets, commas and quoted string values; order matters."


def canonical(checker, value):
    # Used only to detect contradictory expected outputs for the same input.
    if checker == "PEAK_INDEX":
        return "valid_peak"
    if checker == "TOPOLOGICAL_ORDER":
        return bool(value)
    if checker in ("JSON_UNORDERED", "MUTATION_UNORDERED"):
        return sorted(json.dumps(v, ensure_ascii=False, sort_keys=True) for v in value)
    if checker in ("FULLY_UNORDERED", "OUTER_UNORDERED"):
        groups = []
        for group in value:
            inner = [json.dumps(v, ensure_ascii=False, sort_keys=True) for v in group]
            if checker == "FULLY_UNORDERED":
                inner.sort()
            groups.append(json.dumps(inner, ensure_ascii=False))
        return sorted(groups)
    return value


def mutation_answer(slug, values):
    # The dataset often says None for these problems; check the actual mutation.
    a = values[0]
    if slug == "remove-element":
        return [x for x in a if x != values[1]]
    if slug.startswith("remove-duplicates-from-sorted-array"):
        if a != sorted(a):
            raise ValueError("array must be sorted")
        limit = 2 if slug.endswith("-ii") else 1
        result = []
        for x in a:
            if len(result) < limit or result[-limit] != x:
                result.append(x)
        return result
    if slug == "move-zeroes":
        return [x for x in a if x != 0] + [0] * a.count(0)
    if slug == "sort-colors":
        if any(x not in (0, 1, 2) for x in a):
            raise ValueError("invalid color")
        return sorted(a)
    if slug == "reverse-string":
        return list(reversed(a))
    if slug == "rotate-array":
        if not a or values[1] < 0:
            raise ValueError("invalid rotation")
        k = values[1] % len(a)
        return a[-k:] + a[:-k] if k else a[:]
    if slug == "next-permutation":
        b = a[:]
        i = len(b) - 2
        while i >= 0 and b[i] >= b[i + 1]:
            i -= 1
        if i >= 0:
            j = len(b) - 1
            while b[j] <= b[i]:
                j -= 1
            b[i], b[j] = b[j], b[i]
        return b[:i + 1] + list(reversed(b[i + 1:]))
    if slug == "merge-sorted-array":
        m, b, n = values[1:]
        if m < 0 or n < 0 or len(a) != m + n or len(b) != n:
            raise ValueError("invalid array sizes")
        if a[:m] != sorted(a[:m]) or b != sorted(b):
            raise ValueError("unsorted array")
        return sorted(a[:m] + b)
    if slug == "rotate-image":
        if not a or any(len(row) != len(a) for row in a):
            raise ValueError("matrix must be square")
        return [list(row) for row in zip(*a[::-1])]
    if slug == "set-matrix-zeroes":
        if not a or not a[0] or any(len(row) != len(a[0]) for row in a):
            raise ValueError("invalid matrix")
        rows = {i for i, row in enumerate(a) if 0 in row}
        cols = {j for row in a for j, x in enumerate(row) if x == 0}
        return [[0 if i in rows or j in cols else x for j, x in enumerate(row)] for i, row in enumerate(a)]
    raise ValueError("no mutation rule")


def peak_answer(values, expected):
    nums = values[0]
    if not nums or any(a == b for a, b in zip(nums, nums[1:])):
        raise ValueError("invalid peak input")
    i = expected
    if not (0 <= i < len(nums) and (i == 0 or nums[i] > nums[i - 1])
            and (i == len(nums) - 1 or nums[i] > nums[i + 1])):
        raise ValueError("dataset peak is not valid")
    return i


def topo_answer(values, expected):
    n, pairs = values
    if not 1 <= n <= 2000 or any(len(pair) != 2 for pair in pairs):
        raise ValueError("invalid course input")
    edges = [[] for _ in range(n)]
    degree = [0] * n
    seen = set()
    for a, b in pairs:
        if not 0 <= a < n or not 0 <= b < n or a == b or (a, b) in seen:
            raise ValueError("invalid prerequisite")
        seen.add((a, b))
        edges[b].append(a)
        degree[a] += 1
    queue = [i for i in range(n) if degree[i] == 0]
    for i in queue:
        for j in edges[i]:
            degree[j] -= 1
            if degree[j] == 0:
                queue.append(j)
    if len(queue) != n:
        if expected != []:
            raise ValueError("wrong expected answer for cycle")
        return []
    if len(expected) != n or sorted(expected) != list(range(n)):
        raise ValueError("invalid expected course order")
    order = {x: i for i, x in enumerate(expected)}
    if any(order[b] >= order[a] for a, b in pairs):
        raise ValueError("invalid expected course order")
    return expected


def basic_constraints(desc, params, values, names):
    # Only apply simple, unambiguous literal bounds. The plain-text dataset
    # collapses some exponent notation (e.g. 10^5 into 105), so those are skipped.
    rules = desc.split("Constraints:", 1)
    if len(rules) != 2:
        return
    constraints = rules[1]
    by_name = {name: value for (name, _), value in zip(params, values)}
    by_name.update(zip(names, values))
    for line in constraints.splitlines():
        match = re.fullmatch(
            r"\s*(-?\d+)\s*<=\s*(\w+)(\.length|\[i\])?\s*<=\s*(-?\d+)\s*[.]?\s*", line
        )
        if not match:
            continue
        low, name, accessor, high = match.groups()
        if name not in by_name or any(re.fullmatch(r"-?10\d{1,2}", bound) for bound in (low, high)):
            continue
        low, high = int(low), int(high)
        value = by_name[name]
        if accessor == ".length" and isinstance(value, (list, str)):
            candidates = [len(value)]
        elif accessor == "[i]" and isinstance(value, list):
            candidates = value
        elif accessor is None:
            candidates = [value]
        else:
            continue
        for item in candidates:
            if type(item) in (int, float) and not low <= item <= high:
                raise ValueError("violates a simple constraint")


def build_case(raw_input, raw_output, params, result, names, checker, slug, desc, example=False):
    values = bind_args(parse_input(raw_input), params, names)
    basic_constraints(desc, params, values, names)
    stdin = "".join(encode_input(t, value) for (_, t), value in zip(params, values))
    if checker.startswith("MUTATION"):
        answer = mutation_answer(slug, values)
        output = json.dumps(answer, ensure_ascii=False, separators=(",", ":"))
        source = "rule_checked"
    else:
        answer = parse_output(result, raw_output, example)
        if checker == "PEAK_INDEX":
            answer = peak_answer(values, answer)
        if checker == "TOPOLOGICAL_ORDER":
            answer = topo_answer(values, answer)
        output = encode_output(result, answer)
        source = "rule_checked" if checker in ("PEAK_INDEX", "TOPOLOGICAL_ORDER") else "example_checked" if example else "dataset"
    if len(stdin.encode("utf-8")) > 1024 * 1024 or len(output.encode("utf-8")) > 1024 * 1024:
        raise ValueError("input or output exceeds executor buffer")
    key = json.dumps(canonical(checker, answer), ensure_ascii=False, sort_keys=True)
    return {"input": stdin, "expected_output": output, "source": source}, key


def examples(desc):
    pattern = r"\bInput:\s*(.*?)\s*\bOutput:\s*(.*?)(?=\bExplanation:|\bExample\s*\d*\s*:|\bConstraints:|\bNote:|\Z)"
    for match in re.finditer(pattern, desc, flags=re.S):
        yield match.group(1).strip(), match.group(2).strip()


def prepare(row):
    slug = row.get("task_id")
    tests = row.get("input_output")
    if not isinstance(slug, str) or not re.fullmatch(r"[a-z0-9-]+", slug) or not row.get("cpp") or not tests or not row.get("entry_point"):
        return None, "missing C++ code, slug or test cases"
    if slug in FIRST_FIVE:
        return None, "existing verified importer"
    desc = row.get("problem_description") or ""
    try:
        params, result = signature(row)
        checker = choose_checker(slug, result, desc)
    except ValueError as err:
        return None, str(err)

    names = None
    declared = [name for name, _ in params]
    for test in tests:
        try:
            args = parse_input(test["input"])
            if len(args) == len(params):
                names = declared if set(args) == set(declared) else list(args)
                bind_args(args, params, names)
                break
        except (ValueError, SyntaxError, TypeError, KeyError, OverflowError, RecursionError):
            continue
    if names is None:
        return None, "no input matches function parameters"

    cases = {}
    keys = {}
    conflicts = set()
    invalid = 0

    def add(raw_input, raw_output, example=False):
        nonlocal invalid
        try:
            case, key = build_case(
                raw_input, raw_output, params, result, names, checker, slug, desc, example
            )
        except (ValueError, SyntaxError, TypeError, KeyError, OverflowError, RecursionError, IndexError):
            if not example:
                invalid += 1
            return
        stdin = case["input"]
        if stdin in conflicts:
            return
        if stdin in keys and keys[stdin] != key:
            # Never import conflicting answers for the same input.
            if cases[stdin]["source"] in ("example_checked", "rule_checked") and case["source"] == "dataset":
                invalid += 1
                return
            if cases[stdin]["source"] == "dataset" and case["source"] in ("example_checked", "rule_checked"):
                cases[stdin], keys[stdin] = case, key
                invalid += 1
                return
            conflicts.add(stdin)
            cases.pop(stdin)
            keys.pop(stdin)
            invalid += 1
            return
        if stdin not in cases or (cases[stdin]["source"] == "dataset" and case["source"] != "dataset"):
            cases[stdin], keys[stdin] = case, key

    # Prefer explicit examples. They are source examples, not an independent proof.
    for raw_input, raw_output in examples(desc):
        add(raw_input, raw_output, True)
    for test in tests:
        if isinstance(test, dict) and isinstance(test.get("input"), str) and isinstance(test.get("output"), str):
            add(test["input"], test["output"])
        else:
            invalid += 1
    if not cases:
        return None, "no parseable, type-compatible test cases"

    input_format = "\n".join(
        f"{i + 1}. {name} ({t}): {input_instruction(t)}."
        for i, (name, (_, t)) in enumerate(zip(names, params))
    )
    input_format += "\nRead parameters in this order. Numeric arrays have a size line; strings occupy a whole line, including empty strings."
    config = {
        "task_id": slug,
        "title": row.get("title") or slug,
        "difficulty": row.get("difficulty") or "Unknown",
        "description": desc,
        "input_format": input_format,
        "output_format": output_instruction(checker, result),
        "constraints": desc.split("Constraints:", 1)[1].strip() if "Constraints:" in desc else "See problem statement.",
        "checker_type": checker,
        "cases": list(cases.values()),
        "skipped": invalid,
        "conflicting_inputs": len(conflicts)
    }
    return config, ""


def main():
    source = sys.argv[1] if len(sys.argv) > 1 else "solutions.jsonl"
    destination = sys.argv[2] if len(sys.argv) > 2 else "prepared_testcases.jsonl"
    counts = Counter()
    reasons = Counter()
    with open(source, encoding="utf-8-sig") as src, open(destination, "w", encoding="utf-8") as dst, open("judge_coverage.csv", "w", encoding="utf-8", newline="") as report:
        writer = csv.writer(report)
        writer.writerow(["task_id", "title", "status", "checker", "example_or_rule_cases", "dataset_only_cases", "reason"])
        for line in src:
            if not line.strip():
                continue
            counts["records"] += 1
            try:
                row = json.loads(line)
                config, reason = prepare(row)
            except (ValueError, TypeError, KeyError, RecursionError, OverflowError) as err:
                counts["skipped"] += 1
                reasons["malformed row"] += 1
                writer.writerow(["", "", "skipped", "", 0, 0, "malformed row"])
                continue
            if config is None:
                counts["existing" if reason == "existing verified importer" else "skipped"] += 1
                reasons[reason] += 1
                writer.writerow([row.get("task_id"), row.get("title"), "existing" if reason == "existing verified importer" else "skipped", "", 0, 0, reason])
                continue
            reviewed = sum(c["source"] != "dataset" for c in config["cases"])
            candidate = len(config["cases"]) - reviewed
            counts["prepared"] += 1
            counts["with_examples_or_rules"] += bool(reviewed)
            counts["example_or_rule_cases"] += reviewed
            counts["dataset_only_cases"] += candidate
            counts["invalid_or_conflicting_cases"] += config["skipped"]
            writer.writerow([config["task_id"], row.get("title"), "prepared", config["checker_type"], reviewed, candidate, ""])
            dst.write(json.dumps(config, ensure_ascii=False) + "\n")
    print(json.dumps(dict(counts), indent=2))
    print("Most common skip reasons:", reasons.most_common(10))
    print("Prepared data:", destination, "| Full audit: judge_coverage.csv")


if __name__ == "__main__":
    main()
