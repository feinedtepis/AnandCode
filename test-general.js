const assert = require('assert');
const fs = require('fs');
const readline = require('readline');
const checkOutput = require('./checker');
const { judgeTestCases } = require('./judge');

function testCheckers() {
    assert(checkOutput('9223372036854775807', '9223372036854775807', 'INTEGER'));
    assert(!checkOutput('9223372036854775806', '9223372036854775807', 'INTEGER'));
    assert(checkOutput('1', 'true', 'BOOLEAN'));
    assert(!checkOutput('2', 'true', 'BOOLEAN'));
    assert(checkOutput('[3,1,2]', '[1,2,3]', 'JSON_UNORDERED'));
    assert(!checkOutput('[1,1,2]', '[1,2,2]', 'JSON_UNORDERED'));
    assert(!checkOutput('[3,1,2]', '[1,2,3]', 'JSON_EXACT'));
    assert(checkOutput('[[2,1],[4,3]]', '[[3,4],[1,2]]', 'FULLY_UNORDERED'));
    assert(!checkOutput('[[2,1],[3,4]]', '[[1,2],[3,4]]', 'OUTER_UNORDERED'));
    assert(checkOutput('[1,null,2,null]', '[1,null,2]', 'JSON_TREE'));
    assert(!checkOutput('[null,1]', '[]', 'JSON_TREE'));
    assert(checkOutput('[1.000001,2]', '[1,2]', 'JSON_FLOAT'));
    assert(!checkOutput('[1.1,2]', '[1,2]', 'JSON_FLOAT'));
    assert(checkOutput('0', '2', 'PEAK_INDEX', '3\n3 1 3\n'));
    assert(!checkOutput('1', '2', 'PEAK_INDEX', '3\n3 1 3\n'));
    assert(checkOutput('[0,2,1,3]', '[0,1,2,3]', 'TOPOLOGICAL_ORDER',
        '4\n3\n2\n1 0\n2\n2 0\n2\n3 1\n'));
    assert(!checkOutput('[1,0,2,3]', '[0,1,2,3]', 'TOPOLOGICAL_ORDER',
        '4\n3\n2\n1 0\n2\n2 0\n2\n3 1\n'));
    assert(checkOutput('[2,1,2]', '[1,2,2]', 'MUTATION_UNORDERED'));
    assert(!checkOutput('[1,2]', '[1,2,2]', 'MUTATION_UNORDERED'));
    console.log('General checker tests passed.');
}

async function testPrograms() {
    const samples = [
        {
            slug: 'house-robber',
            type: 'INTEGER',
            tests: [
                { input: '4\n1 2 3 1\n', expected_output: '4' },
                { input: '5\n2 7 9 3 1\n', expected_output: '12' }
            ],
            code: `
#include <iostream>
#include <algorithm>
using namespace std;
int main() {
    int n;
    cin >> n;
    int prev = 0, prev2 = 0;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        int ans = max(prev, prev2 + x);
        prev2 = prev;
        prev = ans;
    }
    cout << prev;
    return 0;
}
`
        },
        {
            slug: 'valid-parentheses',
            type: 'BOOLEAN',
            tests: [
                { input: '()[]{}\n', expected_output: 'true' },
                { input: '(]\n', expected_output: 'false' }
            ],
            code: `
#include <iostream>
#include <stack>
#include <string>
using namespace std;
int main() {
    string s;
    getline(cin, s);
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else {
            if (st.empty() || (c == ')' && st.top() != '(')
                || (c == ']' && st.top() != '[')
                || (c == '}' && st.top() != '{')) {
                cout << false;
                return 0;
            }
            st.pop();
        }
    }
    cout << st.empty();
    return 0;
}
`
        },
        {
            slug: 'sort-colors',
            type: 'MUTATION',
            tests: [
                { input: '6\n2 0 2 1 1 0\n', expected_output: '[0,0,1,1,2,2]' },
                { input: '3\n2 0 1\n', expected_output: '[0,1,2]' }
            ],
            code: `
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;
int main() {
    int n;
    cin >> n;
    vector<int> nums(n);
    for (int &x : nums) cin >> x;
    sort(nums.begin(), nums.end());
    cout << "[";
    for (int i = 0; i < n; i++) {
        if (i) cout << ",";
        cout << nums[i];
    }
    cout << "]";
    return 0;
}
`
        },
        {
            slug: 'find-peak-element',
            type: 'PEAK_INDEX',
            tests: [
                { input: '3\n3 1 3\n', expected_output: '2' },
                { input: '4\n1 2 3 1\n', expected_output: '2' }
            ],
            code: `
#include <iostream>
#include <vector>
using namespace std;
int main() {
    int n;
    cin >> n;
    vector<int> nums(n);
    for (int &x : nums) cin >> x;
    for (int i = 0; i < n; i++) {
        if ((i == 0 || nums[i] > nums[i-1]) &&
            (i == n-1 || nums[i] > nums[i+1])) {
            cout << i;
            return 0;
        }
    }
    return 0;
}
`
        }
    ];

    for (const sample of samples) {
        const result = await judgeTestCases(
            sample.code, sample.tests, sample.type, sample.slug
        );
        assert.strictEqual(result.status, 'ACCEPTED');
        console.log(sample.slug + ': ' + result.passed + '/' + result.total + ' passed');
    }
}

async function checkPreparedFile(file) {
    const lines = readline.createInterface({
        input: fs.createReadStream(file),
        crlfDelay: Infinity
    });
    let count = 0;
    let problems = 0;

    for await (const line of lines) {
        if (!line.trim()) continue;
        const row = JSON.parse(line);
        problems++;

        for (const test of row.cases) {
            // This confirms formatting compatibility, NOT answer correctness.
            assert(checkOutput(test.expected_output, test.expected_output,
                row.checker_type, test.input, row.task_id), row.task_id);
            count++;
        }
    }

    console.log(count + ' prepared outputs match their own checker format across ' +
        problems + ' questions.');
}

async function main() {
    testCheckers();
    await testPrograms();

    if (process.argv[2]) {
        await checkPreparedFile(process.argv[2]);
    }
}

main().catch(err => {
    console.error(err);
    process.exitCode = 1;
});
