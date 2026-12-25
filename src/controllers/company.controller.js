// HTTP handlers for company search, company details, and company problem lists.
const service = require('../services/company.service');
const { parsePagination, parseDifficulty, parseOrder } = require('../utils/query');

// Only these trusted SQL fields can be selected for company problem sorting.
const COMPANY_PROBLEM_SORTS = {
    title: 'p.title',
    difficulty: 'p.difficulty',
    acceptanceRate: 'p.acceptance_rate',
    frequency: 'pc.frequency'
};

function paginationResponse(page, limit, totalItems) {
    return {
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit)
    };
}

// GET /companies: search company names and return one page of results.
async function listCompanies(req, res) {
    const pagination = parsePagination(req.query);
    if (pagination.error) {
        return res.status(400).json({ error: pagination.error });
    }

    const search = req.query.search === undefined
        ? null
        : `%${String(req.query.search).trim()}%`;

    const result = await service.listCompanies({ search, ...pagination });
    return res.json({
        data: result.data,
        pagination: paginationResponse(pagination.page, pagination.limit, result.totalItems)
    });
}

// GET /companies/:id: validate the ID and return a company's summary.
async function getCompany(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ error: 'Company id must be a positive integer' });
    }

    const company = await service.getCompany(id);
    if (!company) {
        return res.status(404).json({ error: 'Company not found' });
    }

    return res.json({ data: company });
}

// GET /companies/:id/problems: list one company's problems with optional filters.
async function listCompanyProblems(req, res) {
    const companyId = Number(req.params.id);
    if (!Number.isInteger(companyId) || companyId < 1) {
        return res.status(400).json({ error: 'Company id must be a positive integer' });
    }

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
    if (!Object.hasOwn(COMPANY_PROBLEM_SORTS, sortBy)) {
        return res.status(400).json({
            error: `sortBy must be one of: ${Object.keys(COMPANY_PROBLEM_SORTS).join(', ')}`
        });
    }

    // First parameter always identifies the company. Any optional filters are
    // appended with their own numbered placeholders to keep SQL parameterized.
    const conditions = ['pc.company_id = $1'];
    const values = [companyId];

    if (difficulty) {
        values.push(difficulty);
        conditions.push(`p.difficulty = $${values.length}`);
    }
    if (req.query.topic !== undefined) {
        values.push(String(req.query.topic).trim());
        conditions.push(
            `EXISTS (
                SELECT 1
                FROM unnest(string_to_array(COALESCE(p.topics, ''), ',')) topic_name
                WHERE BTRIM(topic_name) ILIKE $${values.length}
            )`
        );
    }
    if (req.query.search !== undefined) {
        values.push(`%${String(req.query.search).trim()}%`);
        conditions.push(`p.title ILIKE $${values.length}`);
    }

    const result = await service.listCompanyProblems({
        conditions,
        values,
        sortColumn: COMPANY_PROBLEM_SORTS[sortBy],
        order,
        ...pagination
    });

    return res.json({
        data: result.data,
        pagination: paginationResponse(pagination.page, pagination.limit, result.totalItems)
    });
}

module.exports = { listCompanies, getCompany, listCompanyProblems };
