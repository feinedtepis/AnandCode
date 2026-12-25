// Database queries for the problem catalogue.
const pool = require('../config/database');
const { SORT_COLUMNS } = require('../config/constants');
const { problemSelect } = require('../utils/problem');

// Return one page of problems plus the total count used by pagination metadata.
async function listProblems({ conditions, values, sortBy, order, limit, offset }) {
    const whereClause = conditions.length > 0
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    // Count query uses the same filters so totalItems matches the visible results.
    const countResult = await pool.query(
        `SELECT COUNT(*)::int AS total FROM problems p ${whereClause}`,
        values
    );

    // sortBy/order were validated by the controller; limit/offset are parameters.
    const problemsResult = await pool.query(
        `${problemSelect()} ${whereClause}
         GROUP BY p.id
         ORDER BY ${SORT_COLUMNS[sortBy]} ${order} NULLS LAST, p.id ASC
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset]
    );

    return {
        rows: problemsResult.rows,
        total: countResult.rows[0].total
    };
}

// Return one problem by ID, or null when no matching row exists.
async function getProblemById(id) {
    const result = await pool.query(
        `${problemSelect()} WHERE p.id = $1 GROUP BY p.id`,
        [id]
    );

    return result.rows[0] ?? null;
}

module.exports = { listProblems, getProblemById };
