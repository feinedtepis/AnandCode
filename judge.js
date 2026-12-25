const { compileCpp, runCompiledCpp, cleanupCpp } = require('./executor');
const checkOutput = require('./checker');

async function judgeTestCases(code, testCases, checkerType, slug = '') {
    if (testCases.length === 0) {
        return { status: 'NO_TEST_CASES' };
    }

    // Compile the submitted complete C++ program only once.
    const program = await compileCpp(code);

    if (program.status !== 'SUCCESS') {
        return {
            status: 'COMPILATION_ERROR',
            error: program.stderr
        };
    }

    let passed = 0;
    const results = [];

    try {
        for (let i = 0; i < testCases.length; i++) {
            const test = testCases[i];

            const result = await runCompiledCpp(program, test.input);
            let status = result.status;

            if (status === 'SUCCESS') {
                const correct = checkOutput(
                    result.stdout,
                    test.expected_output,
                    checkerType,
                    test.input,
                    slug
                );

                if (correct) {
                    passed++;
                    status = 'PASSED';
                } else {
                    status = 'WRONG_ANSWER';
                }
            }

            // Do not send hidden test inputs or outputs to the user.
            results.push({
                testCase: i + 1,
                status
            });
        }

        return {
            status: passed === testCases.length ? 'ACCEPTED' : 'FAILED',
            passed,
            total: testCases.length,
            results
        };

    } finally {
        await cleanupCpp(program);
    }
}

async function judgeCode(problemId, code) {
    const pool = require('./db');

    const problem = await pool.query(`
        SELECT checker_type, link, judge_quality
        FROM problems
        WHERE id = $1 AND judge_ready = TRUE
    `, [problemId]);

    if (problem.rows.length === 0) {
        return { status: 'UNSUPPORTED_PROBLEM' };
    }

    const tests = await pool.query(`
        SELECT input, expected_output
        FROM test_cases
        WHERE problem_id = $1
        ORDER BY id
    `, [problemId]);

    const settings = problem.rows[0];
    const slug = new URL(settings.link).pathname.split('/').filter(Boolean)[1];

    const result = await judgeTestCases(code, tests.rows, settings.checker_type, slug);
    result.judgeQuality = settings.judge_quality;
    return result;
}

module.exports = judgeCode;
module.exports.judgeTestCases = judgeTestCases;
