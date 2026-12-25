// All browser-to-backend requests live here so components stay easy to read.
async function request(path, options = {}) {
    const response = await fetch(path, options);
    const responseBody = await response.json();

    if (!response.ok) {
        throw new Error(responseBody.error || 'The request failed');
    }

    return responseBody;
}

export async function getProblems(filters, page = 1) {
    const query = new URLSearchParams({ page: String(page), limit: '20' });

    if (filters.search) query.set('search', filters.search);
    if (filters.difficulty) query.set('difficulty', filters.difficulty);
    if (filters.topic) query.set('topic', filters.topic);
    if (filters.sortBy) query.set('sortBy', filters.sortBy);
    if (filters.order) query.set('order', filters.order);

    let path = `/problems?${query.toString()}`;
    if (filters.companyId) {
        path = `/companies/${filters.companyId}/problems?${query.toString()}`;
    }

    return request(path);
}

export async function getCompanies() {
    const result = await request('/companies?limit=100');
    return result.data;
}

export async function getTopics() {
    const result = await request('/topics');
    return result.data;
}

export async function getProblem(id) {
    const result = await request(`/problems/${id}`);
    return result.data;
}

export async function runCode(code, input) {
    return request('/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, input })
    });
}

export async function getHealth() {
    return request('/health');
}
