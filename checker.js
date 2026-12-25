const { isDeepStrictEqual } = require('util');

function getTokens(output) {
    if (!output.trim()) {
        return [];
    }

    return output.trim().split(/\s+/);
}

function getText(output) {
    return output.replace(/\r?\n$/, '');
}

function isNumber(value) {
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)
        && Number.isFinite(Number(value));
}

function normalizeArray(output, sortInner) {
    const arr = JSON.parse(output);

    if (!Array.isArray(arr)) {
        throw new Error('Expected an array');
    }

    const result = [];

    for (const inner of arr) {
        if (!Array.isArray(inner)) {
            throw new Error('Expected a nested array');
        }

        const values = [];

        for (const value of inner) {
            if (typeof value !== 'string' &&
                (typeof value !== 'number' || !Number.isSafeInteger(value))) {
                throw new Error('Unsupported array value');
            }

            values.push(JSON.stringify(value));
        }

        if (sortInner) {
            values.sort();
        }

        result.push(JSON.stringify(values));
    }

    return result.sort();
}

function checkPalindrome(actual, expected, input) {
    const answer = getText(actual);
    const str = getText(input);

    return answer.length === getText(expected).length
        && str.includes(answer)
        && answer === answer.split('').reverse().join('');
}

function readInteger(output) {
    const value = output.trim();

    if (!/^[+-]?\d+$/.test(value)) {
        return null;
    }

    return BigInt(value);
}

function readBoolean(output) {
    const value = output.trim().toLowerCase();

    if (value === 'true' || value === '1') return true;
    if (value === 'false' || value === '0') return false;
    return null;
}

function readArray(output, allowFloat = false) {
    const array = JSON.parse(output);

    function valid(value) {
        if (Array.isArray(value)) return value.every(valid);
        if (typeof value === 'number') {
            return Number.isFinite(value) &&
                (allowFloat || !Number.isInteger(value) || Number.isSafeInteger(value));
        }
        return value === null || typeof value === 'string' || typeof value === 'boolean';
    }

    if (!Array.isArray(array) || !valid(array)) {
        throw new Error('Invalid JSON array');
    }

    return array;
}

function closeNumber(actual, expected) {
    return Number.isFinite(actual) && Number.isFinite(expected)
        && Math.abs(actual - expected) <= Math.max(0.00001, Math.abs(expected) * 0.00001);
}

function compareFloatArray(actual, expected) {
    if (Array.isArray(actual) && Array.isArray(expected)) {
        return actual.length === expected.length &&
            actual.every((value, i) => compareFloatArray(value, expected[i]));
    }

    return typeof actual === 'number' && typeof expected === 'number'
        && closeNumber(actual, expected);
}

function normalizeTree(array) {
    let slots = 1;

    while (array.length && array[array.length - 1] === null) {
        array.pop();
    }

    for (const node of array) {
        if (slots === 0 || (node !== null && !Number.isSafeInteger(node))) {
            throw new Error('Invalid tree');
        }

        slots--;
        if (node !== null) slots += 2;
    }

    return array;
}

function checkPeak(actual, input) {
    const value = readInteger(actual);
    const tokens = getTokens(input);
    const n = Number(tokens.shift());
    const nums = tokens.map(Number);

    if (value === null || value < 0n || value >= BigInt(n) || nums.length !== n) {
        return false;
    }

    const i = Number(value);
    return (i === 0 || nums[i] > nums[i - 1]) &&
        (i === n - 1 || nums[i] > nums[i + 1]);
}

function checkCourseOrder(actual, expected, input) {
    const order = readArray(actual);
    const answer = readArray(expected);

    if (answer.length === 0) {
        return order.length === 0;
    }

    const tokens = getTokens(input).map(Number);
    const n = tokens[0];
    const m = tokens[1];

    if (order.length !== n || new Set(order).size !== n ||
        order.some(course => !Number.isInteger(course) || course < 0 || course >= n)) {
        return false;
    }

    const position = new Map();

    for (let i = 0; i < n; i++) {
        position.set(order[i], i);
    }

    let j = 2;

    for (let i = 0; i < m; i++) {
        if (tokens[j++] !== 2) return false;
        const course = tokens[j++];
        const prerequisite = tokens[j++];

        if (position.get(prerequisite) >= position.get(course)) {
            return false;
        }
    }

    return true;
}

function checkOutput(actual, expected, type, input = '', slug = '') {
    switch (type) {

        case 'EXACT':
            return getText(actual) === getText(expected);

        case 'ORDERED_ARRAY':
            return isDeepStrictEqual(getTokens(actual), getTokens(expected));

        case 'UNORDERED_ARRAY':
            return isDeepStrictEqual(
                getTokens(actual).sort(),
                getTokens(expected).sort()
            );

        case 'OUTER_UNORDERED':
        case 'FULLY_UNORDERED':
            try {
                const sortInner = type === 'FULLY_UNORDERED';

                return isDeepStrictEqual(
                    normalizeArray(actual, sortInner),
                    normalizeArray(expected, sortInner)
                );
            } catch {
                return false;
            }

        case 'FLOAT_TOLERANCE':
            const a = actual.trim();
            const b = expected.trim();

            if (!isNumber(a) || !isNumber(b)) {
                return false;
            }

            return Math.abs(Number(a) - Number(b)) <= 0.00001;

        case 'INTEGER':
            const integer = readInteger(actual);
            return integer !== null && integer === readInteger(expected);

        case 'BOOLEAN':
            const boolean = readBoolean(actual);
            return boolean !== null && boolean === readBoolean(expected);

        case 'FLOAT_RELATIVE':
            return isNumber(actual.trim()) && isNumber(expected.trim()) &&
                closeNumber(Number(actual), Number(expected));

        case 'JSON_EXACT':
        case 'JSON_UNORDERED':
        case 'JSON_FLOAT':
        case 'JSON_TREE':
        case 'MUTATION':
        case 'MUTATION_PREFIX':
        case 'MUTATION_UNORDERED':
            try {
                const float = type === 'JSON_FLOAT';
                let actualArray = readArray(actual, float);
                let expectedArray = readArray(expected, float);

                if (float) return compareFloatArray(actualArray, expectedArray);

                if (type === 'JSON_TREE') {
                    actualArray = normalizeTree(actualArray);
                    expectedArray = normalizeTree(expectedArray);
                }

                if (type === 'JSON_UNORDERED' || type === 'MUTATION_UNORDERED') {
                    actualArray = actualArray.map(x => JSON.stringify(x)).sort();
                    expectedArray = expectedArray.map(x => JSON.stringify(x)).sort();
                }

                return isDeepStrictEqual(actualArray, expectedArray);

            } catch {
                return false;
            }

        case 'PEAK_INDEX':
            try {
                return checkPeak(actual, input);
            } catch {
                return false;
            }

        case 'TOPOLOGICAL_ORDER':
            try {
                return checkCourseOrder(actual, expected, input);
            } catch {
                return false;
            }

        case 'PREFIX_MATCH':
            const expectedValues = getTokens(expected);
            const actualValues = getTokens(actual);

            return isDeepStrictEqual(
                actualValues.slice(0, expectedValues.length),
                expectedValues
            );

        case 'OPERATION_SEQUENCE':
            try {
                const actualSequence = JSON.parse(actual);
                const expectedSequence = JSON.parse(expected);

                return Array.isArray(actualSequence)
                    && Array.isArray(expectedSequence)
                    && isDeepStrictEqual(actualSequence, expectedSequence);
            } catch {
                return false;
            }

        case 'CUSTOM_VALIDATOR':
            if (slug === 'longest-palindromic-substring') {
                return checkPalindrome(actual, expected, input);
            }

            throw new Error('No custom checker for this problem');

        default:
            throw new Error('Unsupported checker type');
    }
}

module.exports = checkOutput;
