// Compare problem slugs in PostgreSQL with the downloaded dataset before import.
const fs = require('fs');
const pool = require('./db');

function readDataset() {
    const lines = fs.readFileSync('./solutions.jsonl', 'utf8').split('\n');
    const rows = [];

    for (const line of lines) {
        if (line.trim()) rows.push(JSON.parse(line));
    }
    return rows;
}

function getProblemSlug(link) {
    const pathParts = new URL(link).pathname.split('/').filter(Boolean);
    return pathParts[1];
}

async function main() {
    try {
        const rows = readDataset();
        const completeSlugs = new Set();

        for (const row of rows) {
            if (row.task_id && row.cpp && row.input_output?.length &&
                row.problem_description && row.entry_point) {
                completeSlugs.add(row.task_id);
            }
        }

        const result = await pool.query('SELECT id, title, link FROM problems');
        let matched = 0;

        for (const problem of result.rows) {
            if (completeSlugs.has(getProblemSlug(problem.link))) matched += 1;
        }

        console.log('Database problems:', result.rows.length);
        console.log('Complete dataset problems:', completeSlugs.size);
        console.log('Matched problems:', matched);
        console.log('Unmatched problems:', result.rows.length - matched);
    } finally {
        await pool.end();
    }
}

main().catch(error => {
    console.error('Could not compare dataset:', error.message);
    process.exitCode = 1;
});
