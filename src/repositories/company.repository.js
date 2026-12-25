// Database queries for companies and their associated problem lists.
const pool = require('../config/database');

// Fetch a page of companies and count their linked problems.
async function listCompanies({ search, limit, offset }) {
    const countResult = await pool.query(
        'SELECT COUNT(*)::int AS total FROM companies WHERE ($1::text IS NULL OR name ILIKE $1)',
        [search]
    );

    const companiesResult = await pool.query(
        `SELECT c.id, c.name, COUNT(pc.problem_id)::int AS "problemCount"
         FROM companies c
         LEFT JOIN problem_company pc ON pc.company_id = c.id
         WHERE ($1::text IS NULL OR c.name ILIKE $1)
         GROUP BY c.id
         ORDER BY c.name ASC
         LIMIT $2 OFFSET $3`,
        [search, limit, offset]
    );

    return { rows: companiesResult.rows, total: countResult.rows[0].total };
}

// Fetch a single company and its number of linked problems.
async function getCompanyById(id) {
    const result = await pool.query(
        `SELECT c.id, c.name, COUNT(pc.problem_id)::int AS "problemCount"
         FROM companies c
         LEFT JOIN problem_company pc ON pc.company_id = c.id
         WHERE c.id = $1
         GROUP BY c.id`,
        [id]
    );

    return result.rows[0] ?? null;
}

// Fetch and filter a company's problems. The controller builds parameterized
// conditions; sorting is selected from a fixed allow-list before reaching here.
async function listCompanyProblems({ conditions, values, sortColumn, order, limit, offset }) {
    const whereClause = conditions.join(' AND ');

    const countResult = await pool.query(
        `SELECT COUNT(*)::int AS total
         FROM problems p
         JOIN problem_company pc ON pc.problem_id = p.id
         WHERE ${whereClause}`,
        values
    );

    const problemsResult = await pool.query(
        `SELECT p.id, p.title, p.difficulty, p.link,
                p.acceptance_rate AS "acceptanceRate", p.topics, pc.frequency
         FROM problems p
         JOIN problem_company pc ON pc.problem_id = p.id
         WHERE ${whereClause}
         ORDER BY ${sortColumn} ${order} NULLS LAST, p.id ASC
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset]
    );

    return { rows: problemsResult.rows, total: countResult.rows[0].total };
}

module.exports = { listCompanies, getCompanyById, listCompanyProblems };
