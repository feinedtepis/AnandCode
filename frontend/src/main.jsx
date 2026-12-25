import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Mount the React app inside the root element from index.html.
ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
