// Build the Express application and connect middleware and route groups.
const express = require('express');
const healthRoutes = require('./routes/health.routes');
const problemRoutes = require('./routes/problems.routes');
const companyRoutes = require('./routes/companies.routes');
const topicRoutes = require('./routes/topics.routes');
const executionRoutes = require('./routes/execution.routes');
const errorHandler = require('./middleware/error-handler');

const app = express();

// Parse JSON request bodies and reject very large payloads.
app.use(express.json({ limit: '1mb' }));

// Keep each feature's URL handlers in its own route file.
app.use(healthRoutes);
app.use(problemRoutes);
app.use(companyRoutes);
app.use(topicRoutes);
app.use(executionRoutes);

// Register centralized error handling after routes.
app.use(errorHandler);

module.exports = app;
