const pool = require('./db');

async function test_db() {
    try {
        // 1. Total number of companies
        let result = await pool.query(`
            SELECT COUNT(*) AS total_companies
            FROM companies
        `);
        console.table(result.rows);

        // 2. Total number of unique problems
        result = await pool.query(`
            SELECT COUNT(*) AS total_problems
            FROM problems
        `);
        console.table(result.rows);

        // 3. Total company-problem relationships
        result = await pool.query(`
            SELECT COUNT(*) AS total_relationships
            FROM problem_company
        `);
        console.table(result.rows);

        // 4. Companies with the most questions
        result = await pool.query(`
            SELECT c.name, COUNT(pc.problem_id) AS problems
            FROM companies c
            LEFT JOIN problem_company pc
                ON c.id = pc.company_id
            GROUP BY c.id, c.name
            ORDER BY problems DESC
            LIMIT 10
        `);
        console.table(result.rows);

        // 5. Most commonly asked problems
        result = await pool.query(`
            SELECT p.title, COUNT(pc.company_id) AS companies
            FROM problems p
            JOIN problem_company pc
                ON p.id = pc.problem_id
            GROUP BY p.id, p.title
            ORDER BY companies DESC
            LIMIT 10
        `);
        console.table(result.rows);

        // 6. Distribution by difficulty
        result = await pool.query(`
            SELECT difficulty, COUNT(*) AS total
            FROM problems
            GROUP BY difficulty
        `);
        console.table(result.rows);

        // 7. Companies without any problems
        result = await pool.query(`
            SELECT c.name
            FROM companies c
            LEFT JOIN problem_company pc
                ON c.id = pc.company_id
            WHERE pc.company_id IS NULL
        `);
        console.log("Companies without problems:");
        console.table(result.rows);

        // 8. Problems without any associated companies
        result = await pool.query(`
            SELECT p.id, p.title
            FROM problems p
            LEFT JOIN problem_company pc
                ON p.id = pc.problem_id
            WHERE pc.problem_id IS NULL
        `);
        console.log("Problems without companies:");
        console.table(result.rows);

        // 9. Check for duplicate problem links
        result = await pool.query(`
            SELECT link, COUNT(*)
            FROM problems
            GROUP BY link
            HAVING COUNT(*) > 1
        `);
        console.log("Duplicate problems:");
        console.table(result.rows);

    } catch (err) {
        console.error(err.message);
    } finally {
        await pool.end();
    }
}

test_db();