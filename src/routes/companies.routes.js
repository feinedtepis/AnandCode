// Route table for company endpoints.
const express = require('express');
const controller = require('../controllers/company.controller');
const asyncHandler = require('../middleware/async-handler');
const router = express.Router();

router.get('/companies', asyncHandler(controller.listCompanies));
router.get('/companies/:id', asyncHandler(controller.getCompany));
router.get('/companies/:id/problems', asyncHandler(controller.listCompanyProblems));

module.exports = router;
