// Find distinct topic names by splitting the CSV topic string on commas.
const pool = require('../config/database');

async function listTopics() {
    const result = await pool.query(`
        SELECT DISTINCT BTRIM(topic_name) AS name
        FROM problems p
        CROSS JOIN LATERAL unnest(
            string_to_array(COALESCE(p.topics, ''), ',')
        ) topic_name
        WHERE BTRIM(topic_name) <> ''
        ORDER BY name
    `);

    return result.rows.map(row => row.name);
}

module.exports = { listTopics };
