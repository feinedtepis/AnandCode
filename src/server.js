// Load local settings before requiring the app and database connection.
require('dotenv').config();
const app = require('./app');

// Use the configured port or fall back to 3000 for local development.
const PORT = Number(process.env.PORT) || 3000;

// Listen only on this computer's loopback network interface.
app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server running on http://127.0.0.1:${PORT}`);
});
