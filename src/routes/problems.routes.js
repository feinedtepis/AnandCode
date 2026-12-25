// Route table for problem endpoints. Controllers do the work; this file maps URLs.
const express = require('express');
const controller = require('../controllers/problem.controller');
const asyncHandler = require('../middleware/async-handler');
const router = express.Router();

router.get('/problems', asyncHandler(controller.listProblems));
router.get('/problems/:id', asyncHandler(controller.getProblem));

module.exports = router;
