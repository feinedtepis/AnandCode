const assert = require('assert');
const fs = require('fs');
const readline = require('readline');
const checkOutput = require('./checker');
const { judgeTestCases } = require('./judge');
const { prepareTest, settings } = require('./import_testcases');
const executeCpp = require('./executor');

const twoSumCode = `
#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> nums(n);

    for (int i = 0; i < n; i++) cin >> nums[i];

    int target;
    cin >> target;

    unordered_map<int, int> seen;

    for (int i = 0; i < n; i++) {
        if (seen.count(target - nums[i])) {
            cout << i << " " << seen[target - nums[i]];
            return 0;
        }
        seen[nums[i]] = i;
    }

    return 0;
}
`;

function testCheckers() {
    assert(checkOutput('hello\n', 'hello', 'EXACT'));
    assert(!checkOutput('hello ', 'hello', 'EXACT'));
    assert(checkOutput('1  2\n', '1 2', 'ORDERED_ARRAY'));
    assert(!checkOutput('2 1', '1 2', 'ORDERED_ARRAY'));
    assert(checkOutput('1 0', '0 1', 'UNORDERED_ARRAY'));
    assert(!checkOutput('1 2 2', '1 1 2', 'UNORDERED_ARRAY'));
    assert(checkOutput('[[2,1],[1,2]]', '[[1,2],[2,1]]', 'OUTER_UNORDERED'));
    assert(!checkOutput('[[1,2],[1,2]]', '[[1,2],[2,1]]', 'OUTER_UNORDERED'));
    assert(checkOutput('[[2,1],[4,3]]', '[[3,4],[1,2]]', 'FULLY_UNORDERED'));
    assert(!checkOutput('not JSON', '[[1,2]]', 'FULLY_UNORDERED'));
    assert(checkOutput('2.500001', '2.5', 'FLOAT_TOLERANCE'));
    assert(!checkOutput('2.6', '2.5', 'FLOAT_TOLERANCE'));
    assert(!checkOutput('', '0', 'FLOAT_TOLERANCE'));
    assert(!checkOutput('NaN', '0', 'FLOAT_TOLERANCE'));
    assert(checkOutput('2 1 2 7', '2 1 2', 'PREFIX_MATCH'));
    assert(!checkOutput('2 1', '2 1 2', 'PREFIX_MATCH'));
    assert(checkOutput('[null,3,1]', '[null,3,1]', 'OPERATION_SEQUENCE'));
    assert(!checkOutput('[null,1,3]', '[null,3,1]', 'OPERATION_SEQUENCE'));
    assert(checkOutput('aba', 'bab', 'CUSTOM_VALIDATOR',
        'babad\n', 'longest-palindromic-substring'));
    assert(!checkOutput('a', 'bab', 'CUSTOM_VALIDATOR',
        'babad\n', 'longest-palindromic-substring'));

    assert(prepareTest('two-sum', {
        input: 'nums = [3,3], target = 6', output: '[0,1]'
    }));
    assert.strictEqual(prepareTest('two-sum', {
        input: 'nums = [-1,-2,-3,-4], target = -8', output: 'None'
    }), null);
    console.log('Checker and input validation tests passed.');
}

async function testJudge() {
    const tests = [
        { input: '2\n3 3\n6\n', expected_output: '0 1' },
        { input: '3\n3 2 4\n6\n', expected_output: '1 2' }
    ];

    let result = await judgeTestCases(twoSumCode, tests, 'UNORDERED_ARRAY');

    assert.strictEqual(result.status, 'ACCEPTED');
    assert.strictEqual(result.passed, 2);
    assert(!('input' in result.results[0]));
    assert(!('expected_output' in result.results[0]));

    const wrongCode = '#include <iostream>\nint main(){std::cout << "0 1";}';
    result = await judgeTestCases(wrongCode, tests, 'UNORDERED_ARRAY');

    assert.strictEqual(result.status, 'FAILED');
    assert.strictEqual(result.passed, 1);
    assert.strictEqual(result.results[1].status, 'WRONG_ANSWER');

    result = await judgeTestCases('invalid cpp', tests, 'UNORDERED_ARRAY');
    assert.strictEqual(result.status, 'COMPILATION_ERROR');

    result = await judgeTestCases('#include <cstdlib>\nint main(){std::abort();}',
        tests.slice(0, 1), 'UNORDERED_ARRAY');
    assert.strictEqual(result.results[0].status, 'RUNTIME_ERROR');

    result = await judgeTestCases(twoSumCode, [], 'UNORDERED_ARRAY');
    assert.strictEqual(result.status, 'NO_TEST_CASES');

    result = await executeCpp('int main(){while(true){}}', '', 100);
    assert.strictEqual(result.status, 'TIME_LIMIT_EXCEEDED');

    result = await executeCpp('#include <iostream>\nint main(){std::cout << 42;}');
    assert.strictEqual(result.status, 'SUCCESS');
    assert.strictEqual(result.stdout, '42');

    console.log('C++ execution and judging tests passed.');
}

// Optional: run all the supported cases in your local solutions.jsonl.
// These small solutions are for testing the judge only, not user submissions.
const samplePrograms = {
    'two-sum': twoSumCode,
    'add-two-numbers': `
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n, m;
    cin >> n;
    vector<int> a(n);
    for (int &x : a) cin >> x;
    cin >> m;
    vector<int> b(m);
    for (int &x : b) cin >> x;

    int carry = 0;
    for (int i = 0; i < max(n, m) || carry; i++) {
        int sum = carry;
        if (i < n) sum += a[i];
        if (i < m) sum += b[i];
        cout << sum % 10 << " ";
        carry = sum / 10;
    }
    return 0;
}
`,
    'longest-substring-without-repeating-characters': `
#include <iostream>
#include <string>
#include <algorithm>
#include <unordered_map>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    unordered_map<char, int> seen;
    int left = 0, ans = 0;

    for (int i = 0; i < (int)s.size(); i++) {
        if (seen.count(s[i])) left = max(left, seen[s[i]] + 1);
        seen[s[i]] = i;
        ans = max(ans, i - left + 1);
    }

    cout << ans;
    return 0;
}
`,
    'median-of-two-sorted-arrays': `
#include <iostream>
#include <vector>
#include <algorithm>
#include <iomanip>
using namespace std;

int main() {
    int m, n, x;
    cin >> m;
    vector<int> arr;
    for (int i = 0; i < m; i++) {
        cin >> x;
        arr.push_back(x);
    }
    cin >> n;
    for (int i = 0; i < n; i++) {
        cin >> x;
        arr.push_back(x);
    }
    sort(arr.begin(), arr.end());
    int size = arr.size();
    cout << fixed << setprecision(5)
         << (arr[(size - 1) / 2] + arr[size / 2]) / 2.0;
    return 0;
}
`,
    'longest-palindromic-substring': `
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s, best;
    getline(cin, s);
    for (int i = 0; i < (int)s.size(); i++) {
        for (int odd = 0; odd < 2; odd++) {
            int l = i, r = i + odd;
            while (l >= 0 && r < (int)s.size() && s[l] == s[r]) {
                if (r - l + 1 >= (int)best.size())
                    best = s.substr(l, r - l + 1);
                l--;
                r++;
            }
        }
    }
    cout << best;
    return 0;
}
`
};

async function testDataset(file) {
    const lines = readline.createInterface({
        input: fs.createReadStream(file),
        crlfDelay: Infinity
    });

    for await (const line of lines) {
        if (!line.trim()) continue;

        const row = JSON.parse(line);
        const slug = row.task_id;

        if (!Object.hasOwn(samplePrograms, slug) || !Array.isArray(row.input_output)) {
            continue;
        }

        const cases = [];
        const seen = new Set();

        for (const test of row.input_output) {
            const prepared = prepareTest(slug, test);

            if (prepared) {
                const key = JSON.stringify(prepared);

                if (!seen.has(key)) {
                    cases.push(prepared);
                    seen.add(key);
                }
            }
        }

        assert(cases.length > 0);
        const result = await judgeTestCases(
            samplePrograms[slug], cases, settings[slug].checkerType, slug
        );

        console.log(slug + ': ' + result.passed + '/' + result.total + ' passed');
        assert.strictEqual(result.status, 'ACCEPTED');
    }
}

async function main() {
    testCheckers();
    await testJudge();

    if (process.argv[2]) {
        await testDataset(process.argv[2]);
    }

    console.log('All tests passed.');
}

main().catch(err => {
    console.error(err);
    process.exitCode = 1;
});
