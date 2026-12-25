// Endpoint handlers for looking up and searching problems.
const service = require('../services/problem.service');
const { parsePagination, parseDifficulty, parseOrder } = require('../utils/query');
const { SORT_COLUMNS } = require('../config/constants');

// Send consistent metadata with every paginated list response.
function paginationResponse(page, limit, totalItems) {
    return {
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit)
    };
}

// GET /problems: support title search, filters, sorting, and pagination.
async function listProblems(req, res) {
    const pagination = parsePagination(req.query);
    if (pagination.error) {
        return res.status(400).json({ error: pagination.error });
    }

    const difficulty = parseDifficulty(req.query.difficulty);
    if (difficulty === false) {
        return res.status(400).json({ error: 'difficulty must be EASY, MEDIUM, or HARD' });
    }

    const order = parseOrder(req.query.order);
    if (!order) {
        return res.status(400).json({ error: 'order must be asc or desc' });
    }

    const sortBy = String(req.query.sortBy ?? 'title');
    if (!Object.hasOwn(SORT_COLUMNS, sortBy)) {
        return res.status(400).json({
            error: `sortBy must be one of: ${Object.keys(SORT_COLUMNS).join(', ')}`
        });
    }

    // SQL values are parameterized ($1, $2, ...), keeping user input out of SQL text.
    const conditions = [];
    const values = [];
    function addCondition(sqlWithQuestionMark, value) {
        values.push(value);
        conditions.push(sqlWithQuestionMark.replace('?', `$${values.length}`));
    }

    if (req.query.search !== undefined) {
        addCondition('p.title ILIKE ?', `%${String(req.query.search).trim()}%`);
    }
    if (difficulty) {
        addCondition('p.difficulty = ?', difficulty);
    }
    if (req.query.topic !== undefined) {
        addCondition(
            `EXISTS (
                SELECT 1
                FROM unnest(string_to_array(COALESCE(p.topics, ''), ',')) topic_name
                WHERE BTRIM(topic_name) ILIKE ?
            )`,
            String(req.query.topic).trim()
        );
    }
    if (req.query.company !== undefined) {
        addCondition(
            `EXISTS (
                SELECT 1
                FROM problem_company filter_pc
                JOIN companies filter_c ON filter_c.id = filter_pc.company_id
                WHERE filter_pc.problem_id = p.id AND filter_c.name ILIKE ?
            )`,
            String(req.query.company).trim()
        );
    }

    const result = await service.listProblems({
        conditions,
        values,
        sortBy,
        order,
        ...pagination
    });

    return res.json({
        data: result.data,
        pagination: paginationResponse(pagination.page, pagination.limit, result.totalItems)
    });
}

// GET /problems/:id: validate the ID and return 404 when it does not exist.
async function getProblem(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ error: 'Problem id must be a positive integer' });
    }

    const problem = await service.getProblem(id);
    if (!problem) {
        return res.status(404).json({ error: 'Problem not found' });
    }

    return res.json({ data: problem });
}

module.exports = { listProblems, getProblem };
