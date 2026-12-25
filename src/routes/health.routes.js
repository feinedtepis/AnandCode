// Liveness plus database readiness check for local development and monitoring.
const express = require('express');
const pool = require('../config/database');
const asyncHandler = require('../middleware/async-handler');
const router = express.Router();

router.get('/health', asyncHandler(async (req, res) => {
    try {
        // A tiny query confirms the app can reach PostgreSQL.
        await pool.query('SELECT 1');
        return res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
        // Avoid returning database internals to the caller.
        console.error('Health check database error:', error.message);
        return res.status(503).json({ status: 'error', database: 'unavailable' });
    }
}));

module.exports = router;
