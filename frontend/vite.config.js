import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // 💡 [NEW] เพิ่มส่วน server และ proxy
  server: {
    // กำหนดให้ Vite Dev Server ส่ง Request ที่ขึ้นต้นด้วย /api ไปยัง Backend
    proxy: {
      '/api': {
        // 🚨 URL ของ Backend Server (ตามที่ตั้งค่าใน server.js)
        target: 'http://localhost:5000', 
        changeOrigin: true, // จำเป็นสำหรับ CORS
        secure: false,      // ปิดการตรวจสอบ SSL สำหรับการพัฒนา
      }
    },
    // Port ของ Frontend คือ 5173
    port: 5173,
  }
});