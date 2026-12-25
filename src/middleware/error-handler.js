// Give malformed JSON a readable 400 response and hide internal details for 500s.
module.exports = function errorHandler(error, req, res, next) {
    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
        return res.status(400).json({ error: 'Request body must be valid JSON' });
    }

    console.error('Unhandled API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
};
