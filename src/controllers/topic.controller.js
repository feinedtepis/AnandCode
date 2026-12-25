// Controller for the distinct topic list used by the frontend filter menu.
const service = require('../services/topic.service');

async function listTopics(req, res) {
    const topics = await service.listTopics();
    return res.json({ data: topics });
}

module.exports = { listTopics };
