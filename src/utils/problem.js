// Shared SQL and response conversion for problem records.
const { topicsArray } = require('./query');

// Select a problem and gather all related companies into one JSON array.
function problemSelect() {
    return `
        SELECT p.id, p.title, p.difficulty, p.link,
               p.acceptance_rate AS "acceptanceRate", p.topics,
               COALESCE(
                   json_agg(DISTINCT jsonb_build_object('id', c.id, 'name', c.name))
                       FILTER (WHERE c.id IS NOT NULL),
                   '[]'::json
               ) AS companies
        FROM problems p
        LEFT JOIN problem_company all_pc ON all_pc.problem_id = p.id
        LEFT JOIN companies c ON c.id = all_pc.company_id
    `;
}

// Change the comma-separated topics string into an array for API clients.
function mapProblem(row) {
    return {
        ...row,
        topics: topicsArray(row.topics)
    };
}

module.exports = { problemSelect, mapProblem };
