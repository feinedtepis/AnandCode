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
