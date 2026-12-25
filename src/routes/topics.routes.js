// Route table for topic lookup.
const express = require('express');
const controller = require('../controllers/topic.controller');
const asyncHandler = require('../middleware/async-handler');
const router = express.Router();

router.get('/topics', asyncHandler(controller.listTopics));

module.exports = router;
