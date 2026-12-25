// Keep topic-related business logic separate from its HTTP route.
const repository = require('../repositories/topic.repository');

async function listTopics() {
    return repository.listTopics();
}

module.exports = { listTopics };
