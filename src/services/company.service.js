// Company service contains business-level transformations for company data.
const repository = require('../repositories/company.repository');
const { mapProblem } = require('../utils/problem');

async function listCompanies(filters) {
    const result = await repository.listCompanies(filters);
    return { data: result.rows, totalItems: result.total };
}

async function getCompany(id) {
    return repository.getCompanyById(id);
}

async function listCompanyProblems(filters) {
    const result = await repository.listCompanyProblems(filters);
    return {
        data: result.rows.map(mapProblem),
        totalItems: result.total
    };
}

module.exports = { listCompanies, getCompany, listCompanyProblems };
