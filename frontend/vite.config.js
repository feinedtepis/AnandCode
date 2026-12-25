// Vite serves the frontend locally and forwards API calls to the Express server.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        proxy: {
            '/health': 'http://127.0.0.1:3000',
            '/problems': 'http://127.0.0.1:3000',
            '/companies': 'http://127.0.0.1:3000',
            '/topics': 'http://127.0.0.1:3000',
            '/execute': 'http://127.0.0.1:3000'
        }
    }
});
