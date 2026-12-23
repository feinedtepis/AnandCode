const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const pool = require('./db');

const datasetPath = './dataset';

function readCSV(filePath) {
    return new Promise((resolve, reject) => {
        const rows = [];

        const stream = fs.createReadStream(filePath);

        stream.on('error', reject);

        stream
            .pipe(csv())
            .on('data', row => rows.push(row))
            .on('end', () => resolve(rows))
            .on('error', reject);
    });
}

async function importCompany(company, rows) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Insert company and retrieve its ID
        const companyResult = await client.query(`
            INSERT INTO companies (name)
            VALUES ($1)
            ON CONFLICT (name)
            DO UPDATE SET name = EXCLUDED.name
            RETURNING id
        `, [company]);

        const companyId = companyResult.rows[0].id;

        for (const row of rows) {

            // 2. Insert problem and retrieve its ID
            const problemResult = await client.query(`
                INSERT INTO problems
                    (title, difficulty, link, acceptance_rate, topics)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (link)
                DO UPDATE SET
                    title = EXCLUDED.title,
                    topics = EXCLUDED.topics
                RETURNING id
            `, [
                row.Title,
                row.Difficulty.toUpperCase(),
                row.Link.trim(),
                row['Acceptance Rate'] || null,
                row.Topics || null
            ]);

            const problemId = problemResult.rows[0].id;

            // 3. Insert company-problem relationship
            await client.query(`
                INSERT INTO problem_company
                    (problem_id, company_id, frequency)
                VALUES ($1, $2, $3)
                ON CONFLICT (problem_id, company_id)
                DO UPDATE SET frequency = EXCLUDED.frequency
            `, [
                problemId,
                companyId,
                row.Frequency || null
            ]);
        }

        await client.query('COMMIT');

        console.log(`${company}: ${rows.length} problems imported`);

    } catch (err) {
        await client.query('ROLLBACK');

        console.error(`${company} failed:`, err.message);
        throw err;

    } finally {
        client.release();
    }
}

async function main() {
    try {
        const companies = fs.readdirSync(datasetPath, {
            withFileTypes: true
        })
        .filter(item => item.isDirectory())
        .map(item => item.name);

        for (const company of companies) {
            const folder = path.join(datasetPath, company);

            const filename = fs.readdirSync(folder)
                .find(name => /^(?:\d+\.\s*)?all\.csv$/i.test(name));

            if (!filename) {
                console.log(`Skipping ${company}: CSV not found`);
                continue;
            }

            const filePath = path.join(folder, filename);
            const rows = await readCSV(filePath);

            await importCompany(company, rows);
        }
    } finally {
        await pool.end();
    }
}

main().catch(console.error);