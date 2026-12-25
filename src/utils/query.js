// Shared helpers for validating URL query parameters.
const { MAX_PAGE_SIZE, DIFFICULTIES } = require('../config/constants');

// Read page and limit, apply defaults, and calculate SQL's OFFSET value.
function parsePagination(query) {
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 20);

    if (!Number.isInteger(page) || page < 1) {
        return { error: 'page must be a positive integer' };
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
        return { error: `limit must be an integer between 1 and ${MAX_PAGE_SIZE}` };
    }

    return {
        page,
        limit,
        offset: (page - 1) * limit
    };
}

// Normalize difficulty to uppercase and reject unsupported values.
function parseDifficulty(value) {
    if (value === undefined) return null;

    const difficulty = String(value).toUpperCase();
    if (!DIFFICULTIES.has(difficulty)) return false;
    return difficulty;
}

// Only ASC and DESC are safe values to insert into an ORDER BY query.
function parseOrder(value) {
    const order = String(value ?? 'asc').toLowerCase();
    if (order !== 'asc' && order !== 'desc') return null;
    return order.toUpperCase();
}

// Topics in CSV/database text use commas between names.
// Trim spaces and remove empty entries so API responses are clean arrays.
function topicsArray(value) {
    if (!value) return [];
    return String(value)
        .split(',')
        .map(topic => topic.trim())
        .filter(Boolean);
}

module.exports = { parsePagination, parseDifficulty, parseOrder, topicsArray };
