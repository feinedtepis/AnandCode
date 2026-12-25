// Import problem statements from solutions.jsonl into matching database rows.
const fs = require('fs');
const pool = require('./db');

function readDescriptions() {
    const lines = fs.readFileSync('./solutions.jsonl', 'utf8').split('\n');
    const descriptionsBySlug = new Map();

    for (const line of lines) {
        if (!line.trim()) continue;

        const row = JSON.parse(line);
        if (row.task_id && row.problem_description) {
            descriptionsBySlug.set(row.task_id, row.problem_description);
        }
    }

    return descriptionsBySlug;
}

function getProblemSlug(link) {
    const pathParts = new URL(link).pathname.split('/').filter(Boolean);
    return pathParts[1];
}

async function main() {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        // Read local descriptions and database problem links before updating rows.
        const descriptions = readDescriptions();
        const problemsResult = await client.query('SELECT id, link FROM problems');

        await client.query('BEGIN');
        transactionStarted = true;

        let updatedCount = 0;

        for (const problem of problemsResult.rows) {
            const slug = getProblemSlug(problem.link);
            const description = descriptions.get(slug);

            // Keep existing descriptions: this script only fills empty values.
            if (!description) continue;

            const updateResult = await client.query(
                `UPDATE problems
                 SET description = $1
                 WHERE id = $2 AND description IS NULL`,
                [description, problem.id]
            );

            updatedCount += updateResult.rowCount;
        }

        await client.query('COMMIT');
        transactionStarted = false;
        console.log('Problem descriptions imported:', updatedCount);
    } catch (error) {
        if (transactionStarted) await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

main().catch(error => {
    console.error('Description import failed:', error.message);
    process.exitCode = 1;
});
