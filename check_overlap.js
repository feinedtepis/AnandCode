const fs = require('fs');
const pool = require('./db');

async function main() {
    try {
        const rows = fs.readFileSync('./solutions.jsonl', 'utf8')
            .split('\n')
            .filter(line => line.trim())
            .map(line => JSON.parse(line));

        const complete = rows.filter(row =>
            row.task_id &&
            row.cpp &&
            row.input_output?.length &&
            row.problem_description &&
            row.entry_point
        );

        const slugs = new Set(
            complete.map(row => row.task_id)
        );

        const result = await pool.query(`
            SELECT id, title, link
            FROM problems
        `);

        let matched = 0;

        for (const problem of result.rows) {
            const slug = new URL(problem.link)
                .pathname.split('/').filter(Boolean)[1];

            if (slugs.has(slug)) {
                matched++;
            }
        }

        console.log("Database problems:", result.rows.length);
        console.log("Complete dataset problems:", complete.length);
        console.log("Matched problems:", matched);
        console.log("Unmatched problems:", result.rows.length - matched);

    } finally {
        await pool.end();
    }
}

main().catch(console.error);