// Request validation and response formatting for the code execution endpoint.
const executeCpp = require('../services/cpp-executor');

async function execute(req, res) {
    const { code, input } = req.body ?? {};

    // Code is required, while standard input is optional and defaults to empty.
    if (typeof code !== 'string' || !code.trim()) {
        return res.status(400).json({ error: 'Source code is required' });
    }
    if (input !== undefined && typeof input !== 'string') {
        return res.status(400).json({ error: 'Input must be a string' });
    }

    // Run C++ with a fixed two-second execution timeout.
    const result = await executeCpp(code, input ?? '', 2000);
    return res.json({ ...result, executionTimeMs: result.executionTime });
}

module.exports = { execute };
