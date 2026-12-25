// Shared SQL for problems. Include the new description column from main.
const { topicsArray } = require('./query');

function problemSelect() {
    return `
        SELECT p.id, p.title, p.difficulty, p.link,
               p.acceptance_rate AS "acceptanceRate",
               p.topics, p.description,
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

// Convert comma-separated topics into an array before sending JSON to the client.
function mapProblem(row) {
    return {
        ...row,
        topics: topicsArray(row.topics)
    };
}

module.exports = { problemSelect, mapProblem };
