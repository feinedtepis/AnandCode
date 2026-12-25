const fs = require('fs');
const pool = require('./db');

async function main() {
    const client = await pool.connect();

    try {
        const rows = fs.readFileSync('./solutions.jsonl', 'utf8')
            .split('\n')
            .filter(line => line.trim())
            .map(line => JSON.parse(line));

        const descriptions = new Map();

        for (const row of rows) {
            if (row.task_id && row.problem_description) {
                descriptions.set(
                    row.task_id,
                    row.problem_description
                );
            }
        }

        const result = await client.query(`
            SELECT id, link FROM problems
        `);

        await client.query('BEGIN');

        let updated = 0;

        for (const problem of result.rows) {
            const slug = new URL(problem.link)
                .pathname.split('/').filter(Boolean)[1];

            if (!descriptions.has(slug)) {
                continue;
            }

            const update = await client.query(`
                UPDATE problems
                SET description = $1
                WHERE id = $2
                AND description IS NULL
            `, [
                descriptions.get(slug),
                problem.id
            ]);

            updated += update.rowCount;
        }

        await client.query('COMMIT');

        console.log("Descriptions imported:", updated);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
    } finally {
        client.release();
        await pool.end();
    }
}

main().catch(console.error);