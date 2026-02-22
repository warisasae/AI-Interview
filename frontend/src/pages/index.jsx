import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css'; 

// 🔑 นำเข้า Component App หลัก
import App from './App.jsx'; 

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    {/* ✅ Render Component App หลัก */}
    <App />
  </React.StrictMode>
);
