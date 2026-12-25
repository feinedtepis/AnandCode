// Route table for the C++ code execution endpoint.
const express = require('express');
const controller = require('../controllers/execution.controller');
const asyncHandler = require('../middleware/async-handler');
const router = express.Router();

router.post('/execute', asyncHandler(controller.execute));

module.exports = router;
