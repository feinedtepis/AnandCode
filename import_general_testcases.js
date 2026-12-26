const fs = require('fs');
const readline = require('readline');
const pool = require('./db');

// Default: source examples and explicit rule checks only.
// --dataset-tests also allows answers taken from the unverified dataset.
const includeDataset = process.argv.includes('--dataset-tests');
const addMissing = process.argv.includes('--add-missing');
const file = process.argv.slice(2).find(arg => !arg.startsWith('--'))
    || './prepared_testcases.jsonl';

async function main() {
    const client = await pool.connect();

    try {
        const problems = await client.query(`
            SELECT id, link, judge_ready, judge_quality, input_format, output_format, checker_type
            FROM problems
        `);

        const bySlug = new Map();

        for (const problem of problems.rows) {
            const slug = new URL(problem.link).pathname.split('/').filter(Boolean)[1];
            bySlug.set(slug, problem);
        }

        const lines = readline.createInterface({
            input: fs.createReadStream(file, { encoding: 'utf8' }),
            crlfDelay: Infinity
        });

        let ready = 0;
        let inserted = 0;
        let missing = 0;
        let addedProblems = 0;
        let skipped = 0;

        for await (const line of lines) {
            if (!line.trim()) continue;

            const row = JSON.parse(line);
            let problem = bySlug.get(row.task_id);

            if (!problem && !addMissing) {
                missing++;
                continue;
            }

            // The five already working problems must never be overwritten.
            if (problem && problem.judge_ready && problem.judge_quality === 'rule_checked') {
                skipped++;
                continue;
            }

            // Do not mix old and new input formats on a previously imported problem.
            if (problem && problem.judge_ready && (
                problem.input_format !== row.input_format ||
                problem.output_format !== row.output_format ||
                problem.checker_type !== row.checker_type
            )) {
                skipped++;
                continue;
            }

            const cases = row.cases.filter(test => includeDataset || test.source !== 'dataset');

            if (cases.length === 0) {
                skipped++;
                continue;
            }

            await client.query('BEGIN');

            try {
                let created = false;

                if (!problem) {
                    if (!/^[a-z0-9-]+$/.test(row.task_id)) {
                        throw new Error('Invalid problem slug');
                    }

                    const result = await client.query(`
                        INSERT INTO problems (title, difficulty, link, description)
                        VALUES ($1, $2, $3, $4)
                        RETURNING id
                    `, [
                        row.title, row.difficulty.toUpperCase(),
                        'https://leetcode.com/problems/' + row.task_id + '/',
                        row.description
                    ]);

                    problem = { id: result.rows[0].id };
                    created = true;
                }

                const existing = await client.query(`
                    SELECT input, expected_output, source
                    FROM test_cases WHERE problem_id = $1
                `, [problem.id]);

                // One input, one prepared expected answer. Do not overwrite
                // existing answers if they disagree with a later import.
                const saved = new Map();

                for (const test of existing.rows) {
                    saved.set(test.input, test.expected_output);
                }

                const newCases = [];

                for (const test of cases) {
                    if (!saved.has(test.input)) {
                        newCases.push(test);
                        saved.set(test.input, test.expected_output);
                    }
                }

                if (newCases.length > 0) {
                    // Insert each problem's cases in one query instead of
                    // making one database request for every test case.
                    await client.query(`
                        INSERT INTO test_cases (problem_id, input, expected_output, source)
                        SELECT $1, t.input, t.expected_output, t.source
                        FROM jsonb_to_recordset($2::jsonb)
                        AS t(input TEXT, expected_output TEXT, source TEXT)
                    `, [problem.id, JSON.stringify(newCases)]);
                }

                const containsDataset = existing.rows.some(test => test.source === 'dataset')
                    || newCases.some(test => test.source === 'dataset');

                await client.query(`
                    UPDATE problems
                    SET input_format = $1, output_format = $2, constraints = $3,
                        checker_type = $4, judge_ready = TRUE, judge_quality = $5
                    WHERE id = $6
                `, [
                    row.input_format, row.output_format, row.constraints,
                    row.checker_type,
                    containsDataset ? 'dataset_unverified' : 'example_or_rule_checked',
                    problem.id
                ]);

                await client.query('COMMIT');
                ready++;
                inserted += newCases.length;
                if (created) {
                    addedProblems++;
                    bySlug.set(row.task_id, {
                        id: problem.id, judge_ready: true,
                        judge_quality: containsDataset ? 'dataset_unverified' : 'example_or_rule_checked',
                        input_format: row.input_format, output_format: row.output_format,
                        checker_type: row.checker_type
                    });
                }

            } catch (err) {
                await client.query('ROLLBACK');
                throw err;
            }
        }

        console.log('General problems ready:', ready);
        console.log('New test cases:', inserted);
        console.log('New problems added without company links:', addedProblems);
        console.log('Problems not found in your database (skipped):', missing);
        console.log('Skipped or already verified problems:', skipped);
        if (includeDataset) {
            console.log('Dataset-only cases are UNVERIFIED. Some may have incorrect answers or invalid constraints.');
        }

    } finally {
        client.release();
        await pool.end();
    }
}

main().catch(err => {
    console.error(err);
    process.exitCode = 1;
});
