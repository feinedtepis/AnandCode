// Services connect controllers to repositories and apply response shaping.
const repository = require('../repositories/problem.repository');
const { mapProblem } = require('../utils/problem');

// Load problems, then format topics into arrays before returning them to HTTP.
async function listProblems(filters) {
    const result = await repository.listProblems(filters);
    return {
        data: result.rows.map(mapProblem),
        totalItems: result.total
    };
}

// Fetch a single problem and format it, preserving null for missing IDs.
async function getProblem(id) {
    const row = await repository.getProblemById(id);
    return row ? mapProblem(row) : null;
}

module.exports = { listProblems, getProblem };
