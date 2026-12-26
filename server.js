const express = require('express');
const executeCpp = require('./executor');
const path = require('path');
const judgeCode = require('./judge');
const pool = require('./db');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Execute code with custom input
app.post('/execute', async (req, res) => {
    try {
        const { code, input } = req.body;

        if (typeof code !== 'string' || !code.trim()) {
            return res.status(400).json({
                error: "Source code is required"
            });
        }

        if (input !== undefined && typeof input !== 'string') {
            return res.status(400).json({
                error: "Input must be a string"
            });
        }

        const result = await executeCpp(code, input ?? '', 2000);

        res.json(result);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: "Execution failed"
        });
    }
});

// Retrieve companies and their problem counts
app.get('/companies', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT c.id, c.name,
                   COUNT(DISTINCT p.id)::int AS question_count
            FROM companies c
            JOIN problem_company pc
                ON c.id = pc.company_id
            JOIN problems p
                ON pc.problem_id = p.id
            WHERE p.description IS NOT NULL
                AND TRIM(p.description) <> ''
            GROUP BY c.id, c.name
            ORDER BY question_count DESC
        `);

        res.status(200).json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: 'Failed to retrieve companies'
        });
    }
});

// Search and filter problems
app.get('/problems', async (req, res) => {
    try {
        const { search, company } = req.query;

        const conditions = [
            'p.description IS NOT NULL',
            "TRIM(p.description) <> ''"
        ];

        const values = [];

        if (search) {
            values.push(`%${search}%`);
            conditions.push(`p.title ILIKE $${values.length}`);
        }

        if (company) {
            values.push(company);

            conditions.push(`
                EXISTS (
                    SELECT 1
                    FROM problem_company pc
                    JOIN companies c
                        ON pc.company_id = c.id
                    WHERE pc.problem_id = p.id
                    AND c.name ILIKE $${values.length}
                )
            `);
        }
        if (req.query.ready === 'true') {
            conditions.push('p.judge_ready = TRUE');
        }
        const whereClause = `WHERE ${conditions.join(' AND ')}`;

        const query = `
            SELECT p.id, p.title, p.difficulty,
                   p.topics, p.link, p.judge_ready, p.judge_quality
            FROM problems p
            ${whereClause}
            ORDER BY p.title
            LIMIT 20
        `;

        const result = await pool.query(query, values);

        res.status(200).json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: 'Failed to retrieve problems'
        });
    }
});

// Retrieve an individual problem
app.get('/problems/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            return res.status(400).json({
                error: 'Invalid problem ID'
            });
        }

        const result = await pool.query(`
            SELECT id, title, difficulty, description,
                   topics, acceptance_rate, link, input_format, output_format,
                   constraints, judge_ready, judge_quality
            FROM problems
            WHERE id = $1
                AND description IS NOT NULL
                AND TRIM(description) <> ''
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Problem not found'
            });
        }

        res.status(200).json(result.rows[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: 'Failed to retrieve problem'
        });
    }
});

// Submit code for automated judging
app.post('/submit', async (req, res) => {
    try {
        const { problemId, code } = req.body;

        if (!Number.isInteger(problemId) || problemId <= 0 ||
            problemId > 2147483647 ||
            typeof code !== 'string' || !code.trim()) {

            return res.status(400).json({
                error: 'Valid problem ID and source code are required'
            });
        }

        const result = await judgeCode(problemId, code);

        res.json(result);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: 'Submission failed'
        });
    }
});

app.listen(3000, '127.0.0.1', () => {
    console.log("Server running on port 3000");
});