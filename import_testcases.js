const fs = require('fs');
const readline = require('readline');

// Add a new entry and its input checks when supporting another problem.
const settings = {
    'two-sum': {
        inputFormat: 'First line: int n. Second line: n integers (nums). Third line: int target.',
        outputFormat: 'Print two zero-based indices separated by a space. Either order is allowed.',
        constraints: '2 <= n <= 10000; -1000000000 <= nums[i], target <= 1000000000; exactly one pair exists.',
        checkerType: 'UNORDERED_ARRAY'
    },
    'add-two-numbers': {
        inputFormat: 'First line: int n. Second line: n digits of l1. Third line: int m. Fourth line: m digits of l2. Both numbers are in reverse digit order.',
        outputFormat: 'Print the digits of the sum in reverse order, separated by spaces.',
        constraints: '1 <= n, m <= 100; digits are 0 to 9; no leading zero in either number except 0 itself.',
        checkerType: 'ORDERED_ARRAY'
    },
    'longest-substring-without-repeating-characters': {
        inputFormat: 'One line containing string s (possibly empty or containing spaces). Read the whole line using getline.',
        outputFormat: 'Print one integer: the length of the longest substring without repeated characters.',
        constraints: '0 <= s.length <= 50000; English letters, digits, symbols and spaces.',
        checkerType: 'ORDERED_ARRAY'
    },
    'median-of-two-sorted-arrays': {
        inputFormat: 'First line: int m. Second line: m integers. Third line: int n. Fourth line: n integers. Both arrays are sorted.',
        outputFormat: 'Print the median as a single decimal number.',
        constraints: '0 <= m, n <= 1000; 1 <= m+n <= 2000; -1000000 <= array elements <= 1000000.',
        checkerType: 'FLOAT_TOLERANCE'
    },
    'longest-palindromic-substring': {
        inputFormat: 'One line containing string s.',
        outputFormat: 'Print any longest palindromic substring, without quotes.',
        constraints: '1 <= s.length <= 1000; only English letters and digits.',
        checkerType: 'CUSTOM_VALIDATOR'
    }
};

function validArray(arr, min, max) {
    return Array.isArray(arr) && arr.every(x =>
        Number.isInteger(x) && x >= min && x <= max
    );
}

function sameArray(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
}

// The source uses named input strings, not JSON objects.
// Parse the supported formats without eval() or running dataset code.
function parseTwoArrays(input, name1, name2) {
    const pattern = new RegExp(
        '^\\s*' + name1 + '\\s*=\\s*(\\[[^\\]]*\\])\\s*,\\s*' +
        name2 + '\\s*=\\s*(\\[[^\\]]*\\])\\s*$'
    );

    const match = input.match(pattern);

    if (!match) {
        return null;
    }

    return [JSON.parse(match[1]), JSON.parse(match[2])];
}

function parseString(input) {
    const match = input.match(/^\s*s\s*=\s*(".*")\s*$/);

    if (!match) {
        return null;
    }

    return JSON.parse(match[1]);
}

function checkTwoSum(test) {
    const match = test.input.match(
        /^\s*nums\s*=\s*(\[[^\]]*\])\s*,\s*target\s*=\s*(-?\d+)\s*$/
    );

    if (!match) {
        return null;
    }

    const nums = JSON.parse(match[1]);
    const target = Number(match[2]);

    if (!validArray(nums, -1000000000, 1000000000) ||
        nums.length < 2 || nums.length > 10000 ||
        Math.abs(target) > 1000000000) {
        return null;
    }

    // Two Sum guarantees exactly one valid pair.
    const seen = new Map();
    let pairs = 0;

    for (const num of nums) {
        pairs += seen.get(target - num) || 0;
        seen.set(num, (seen.get(num) || 0) + 1);

        if (pairs > 1) {
            return null;
        }
    }

    if (pairs !== 1) {
        return null;
    }

    const answer = JSON.parse(test.output);

    if (!validArray(answer, 0, nums.length - 1) || answer.length !== 2 ||
        answer[0] === answer[1] ||
        nums[answer[0]] + nums[answer[1]] !== target) {
        return null;
    }

    return {
        input: nums.length + '\n' + nums.join(' ') + '\n' + target + '\n',
        expected_output: answer.join(' ')
    };
}

function validDigits(arr) {
    return validArray(arr, 0, 9) &&
        arr.length >= 1 && arr.length <= 100 &&
        (arr.length === 1 || arr[arr.length - 1] !== 0);
}

function checkAddTwoNumbers(test) {
    const arrays = parseTwoArrays(test.input, 'l1', 'l2');

    if (!arrays) {
        return null;
    }

    const [a, b] = arrays;

    if (!validDigits(a) || !validDigits(b)) {
        return null;
    }

    const answer = JSON.parse(test.output);
    const sum = [];
    let carry = 0;

    for (let i = 0; i < Math.max(a.length, b.length) || carry; i++) {
        const digit = (a[i] || 0) + (b[i] || 0) + carry;
        sum.push(digit % 10);
        carry = Math.floor(digit / 10);
    }

    if (!sameArray(answer, sum)) {
        return null;
    }

    return {
        input: a.length + '\n' + a.join(' ') + '\n' +
            b.length + '\n' + b.join(' ') + '\n',
        expected_output: answer.join(' ')
    };
}

function checkLongestSubstring(test) {
    const str = parseString(test.input);

    if (typeof str !== 'string' || str.length > 50000 ||
        !/^[\x20-\x7E]*$/.test(str)) {
        return null;
    }

    const seen = new Map();
    let left = 0;
    let maximum = 0;

    for (let i = 0; i < str.length; i++) {
        if (seen.has(str[i])) {
            left = Math.max(left, seen.get(str[i]) + 1);
        }

        seen.set(str[i], i);
        maximum = Math.max(maximum, i - left + 1);
    }

    if (!/^\d+$/.test(test.output.trim()) || Number(test.output) !== maximum) {
        return null;
    }

    return {
        input: str + '\n',
        expected_output: String(maximum)
    };
}

function isSorted(arr) {
    for (let i = 1; i < arr.length; i++) {
        if (arr[i] < arr[i - 1]) {
            return false;
        }
    }

    return true;
}

function checkMedian(test) {
    const arrays = parseTwoArrays(test.input, 'nums1', 'nums2');

    if (!arrays) {
        return null;
    }

    const [a, b] = arrays;

    if (!validArray(a, -1000000, 1000000) ||
        !validArray(b, -1000000, 1000000) ||
        a.length > 1000 || b.length > 1000 ||
        a.length + b.length === 0 ||
        !isSorted(a) || !isSorted(b)) {
        return null;
    }

    const merged = [...a, ...b].sort((x, y) => x - y);
    const n = merged.length;
    const median = (merged[Math.floor((n - 1) / 2)] + merged[Math.floor(n / 2)]) / 2;

    if (!test.output.trim() || Number(test.output) !== median) {
        return null;
    }

    return {
        input: a.length + '\n' + a.join(' ') + '\n' +
            b.length + '\n' + b.join(' ') + '\n',
        expected_output: String(median)
    };
}

function palindromeLength(str, left, right) {
    while (left >= 0 && right < str.length && str[left] === str[right]) {
        left--;
        right++;
    }

    return right - left - 1;
}

function checkLongestPalindrome(test) {
    const str = parseString(test.input);

    if (typeof str !== 'string' || str.length < 1 ||
        str.length > 1000 || !/^[a-zA-Z0-9]+$/.test(str)) {
        return null;
    }

    let maximum = 0;

    for (let i = 0; i < str.length; i++) {
        maximum = Math.max(maximum,
            palindromeLength(str, i, i),
            palindromeLength(str, i, i + 1)
        );
    }

    const answer = test.output;

    if (answer.length !== maximum || !str.includes(answer) ||
        answer !== answer.split('').reverse().join('')) {
        return null;
    }

    return {
        input: str + '\n',
        expected_output: answer
    };
}

function prepareTest(slug, test) {
    if (!test || typeof test.input !== 'string' ||
        typeof test.output !== 'string') {
        return null;
    }

    try {
        switch (slug) {
            case 'two-sum':
                return checkTwoSum(test);

            case 'add-two-numbers':
                return checkAddTwoNumbers(test);

            case 'longest-substring-without-repeating-characters':
                return checkLongestSubstring(test);

            case 'median-of-two-sorted-arrays':
                return checkMedian(test);

            case 'longest-palindromic-substring':
                return checkLongestPalindrome(test);

            default:
                return null;
        }
    } catch {
        // Skip malformed or unparseable test cases instead of importing them.
        return null;
    }
}

async function main() {
    const pool = require('./db');
    const client = await pool.connect();

    try {
        const problems = await client.query('SELECT id, link FROM problems');
        const ids = new Map();

        for (const problem of problems.rows) {
            const slug = new URL(problem.link).pathname.split('/').filter(Boolean)[1];
            ids.set(slug, problem.id);
        }

        const file = process.argv.slice(2).find(arg => !arg.startsWith('--')) || './solutions.jsonl';
        const addMissing = process.argv.includes('--add-missing');
        const lines = readline.createInterface({
            input: fs.createReadStream(file, { encoding: 'utf8' }),
            crlfDelay: Infinity
        });

        let imported = 0;
        let skipped = 0;
        let ready = 0;

        await client.query('BEGIN');

        for await (const line of lines) {
            if (!line.trim()) {
                continue;
            }

            let row;

            try {
                row = JSON.parse(line);
            } catch {
                skipped++;
                continue;
            }

            if (!row || typeof row !== 'object') {
                skipped++;
                continue;
            }

            const slug = row.task_id;

            if (!Object.hasOwn(settings, slug) || !Array.isArray(row.input_output)) {
                continue;
            }

            if (!ids.has(slug)) {
                if (!addMissing) continue;

                const result = await client.query(`
                    INSERT INTO problems (title, difficulty, link, description)
                    VALUES ($1, $2, $3, $4)
                    RETURNING id
                `, [
                    row.title, row.difficulty || 'Unknown',
                    'https://leetcode.com/problems/' + slug + '/',
                    row.problem_description || ''
                ]);

                ids.set(slug, result.rows[0].id);
            }

            const id = ids.get(slug);
            const config = settings[slug];
            let valid = 0;
            let invalid = 0;
            let added = 0;

            for (const test of row.input_output) {
                const prepared = prepareTest(slug, test);

                if (!prepared) {
                    invalid++;
                    continue;
                }

                valid++;

                // Re-running the importer does not insert the same case twice.
                const result = await client.query(`
                    INSERT INTO test_cases (problem_id, input, expected_output)
                    SELECT $1, $2, $3
                    WHERE NOT EXISTS (
                        SELECT 1 FROM test_cases
                        WHERE problem_id = $1 AND input = $2 AND expected_output = $3
                    )
                `, [id, prepared.input, prepared.expected_output]);

                added += result.rowCount;
            }

            if (valid > 0) {
                await client.query(`
                    UPDATE problems
                    SET input_format = $1, output_format = $2, constraints = $3,
                        checker_type = $4, judge_ready = TRUE, judge_quality = 'rule_checked'
                    WHERE id = $5
                `, [
                    config.inputFormat, config.outputFormat, config.constraints,
                    config.checkerType, id
                ]);

                ready++;
            }

            imported += added;
            skipped += invalid;

            console.log(slug, '| Valid:', valid, '| Invalid:', invalid, '| Added:', added);
        }

        await client.query('COMMIT');

        console.log('Problems ready:', ready);
        console.log('New test cases imported:', imported);
        console.log('Invalid test cases or malformed rows skipped:', skipped);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        process.exitCode = 1;

    } finally {
        client.release();
        await pool.end();
    }
}

if (require.main === module) {
    main().catch(err => {
        console.error(err);
        process.exitCode = 1;
    });
}

module.exports = { prepareTest, settings };
