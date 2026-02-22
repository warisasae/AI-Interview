// frontend/src/main.jsx

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom'; // ⭐️ 1. Import BrowserRouter
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx'; // ⭐️ 2. Import AuthProvider
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter> {/* ⭐️ 3. หุ้มทุกอย่างด้วย BrowserRouter */}
      <AuthProvider> {/* ⭐️ 4. AuthProvider ควรอยู่ข้างใน Router */}
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);