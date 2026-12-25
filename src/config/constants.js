// Shared API rules. Keeping these in one file prevents different endpoints
// from accidentally accepting different values for the same option.
const MAX_PAGE_SIZE = 100;
const DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);

// SQL sort expressions must come from this allow-list, not from raw user input.
const SORT_COLUMNS = {
    title: 'p.title',
    difficulty: 'p.difficulty',
    acceptanceRate: 'p.acceptance_rate',
    frequency: 'MAX(all_pc.frequency)'
};

module.exports = { MAX_PAGE_SIZE, DIFFICULTIES, SORT_COLUMNS };
