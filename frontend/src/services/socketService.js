// frontend/src/services/socketService.js (ตัวอย่าง)
import { io } from 'socket.io-client';

const BACKEND_WS_URL = 'ws://localhost:5000'; // หรือ URL ของคุณ

export const connectSocket = (sessionId) => {
    // ส่ง Session ID หรือ Auth Token ไปใน Query เพื่อระบุตัวตน
    return io(BACKEND_WS_URL, { query: { sessionId } }); 
};

export const subscribeToSummary = (socket, callback) => {
    // 💡 รอรับ event ที่ Backend จะส่งมาเมื่อประมวลผลเสร็จ
    socket.on('analysisComplete', (summaryData) => {
        callback(summaryData);
    });
}; 