import axios from 'axios';

// 💡 1. ใช้ Environment Variable สำหรับ URL ของ API เพื่อความยืดหยุ่น
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// 💡 2. สร้าง instance ของ axios และ export มันในชื่อ 'apiCall'
// ⭐️ [แก้ไข] เปลี่ยน 'const apiClient' เป็น 'export const apiCall'
// นี่คือ Object ที่มี .get, .post, .put, .delete
export const apiCall = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// ⭐️ [แก้ไข] เปลี่ยน 'apiClient' เป็น 'apiCall'
apiCall.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('authToken');
        if (token && config.headers.Authorization !== false) {
            config.headers['Authorization'] = `Bearer ${token}`;
        } else {
            delete config.headers.Authorization;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// ⭐️ [แก้ไข] เปลี่ยน 'apiClient' เป็น 'apiCall'
apiCall.interceptors.response.use(
    (response) => {
        // 💡 [ปรับปรุง] ส่งเฉพาะ data กลับไปให้ Component
        // ทำให้ใน Component เรียก res.data ไม่ต้องเรียก res.data.data
        return response.data; // ❗️ (หมายเหตุ: ถ้าคุณต้องการ res.data ให้แก้ตรงนี้)
    },
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userName');
            localStorage.removeItem('profilePictureUrl');
            window.location.href = '/login'; 
        }
        
        // 💡 [ปรับปรุง] ส่ง message ของ Error ไปให้ Component โดยตรง
        const errorMessage = error.response?.data?.message || error.message || "เกิดข้อผิดพลาดบางอย่าง";
        console.error(`API Error:`, errorMessage);
        return Promise.reject(new Error(errorMessage));
    }
);

// ⭐️ [ลบ] ลบฟังก์ชัน 'export const apiCall = async (config) => { ... }' เก่าทิ้ง
// เพราะมันเป็นส่วนที่ทำให้เกิด Bug และไม่จำเป็น
export const startPoll = async ({ url, interval = 3000, maxAttempts = 10, statusCheck }) => {
  
  // 💡 ฟังก์ชันนี้จำเป็นต้องใช้ 'axios' โดยตรง (หรือ Client ที่แยกต่างหาก)
  // เพื่อ "อ่าน" status code (เช่น 202) ก่อนที่ interceptor ของ 'apiCall'
  // จะแปลงมันเป็น Error หรือตัดข้อมูลทิ้ง
  
  // 1. สร้าง Client ใหม่สำหรับ Polling โดยเฉพาะ
  const pollClient = axios.create({
    baseURL: API_BASE_URL,
    // 2. บอกว่า 202 (Accepted/Processing) ไม่ใช่ Error
    validateStatus: (status) => (status >= 200 && status < 300) || status === 202
  });

  // 3. ⭐️ (สำคัญ) ใช้ Interceptor "ฝั่ง Request" ของ apiCall ซ้ำ
  // เพื่อให้ทุก Request ของ pollClient มี Token (Authorization Header) ติดไปด้วย
  pollClient.interceptors.request.use(
    apiCall.interceptors.request.handlers[0].fulfilled,
    apiCall.interceptors.request.handlers[0].rejected
  );


  // 4. เริ่ม Polling Loop
  for (let i = 0; i < maxAttempts; i++) {
    try {
      // 5. ⭐️ ยิง API ด้วย Client ใหม่ (ไม่ใช่ apiCall)
      const response = await pollClient.get(url); 
      
      // 6. ⭐️ เรียกใช้ 'statusCheck' ที่ส่งมาจาก AnalyzingPage.jsx
      // เช่น (res.status === 200 && res.data?.status === 'completed')
      if (statusCheck(response)) {
        // ถ้า 'true' = สำเร็จ! ส่งข้อมูล (data) กลับไป
        return response.data; 
      }

      // 7. ถ้า 'false' (เช่น status 202) Loop จะทำงานต่อ
      
    } catch (error) {
      // 8. ถ้า API พัง (เช่น 500, 404) ให้หยุดทันที
      console.error(`Polling error on attempt ${i + 1}:`, error.message);
      throw new Error(`การประมวลผลล้มเหลวระหว่างรอ: ${error.message}`);
    }
    
    // 9. รอ (Interval) แล้วเริ่ม Loop รอบใหม่
    await new Promise(resolve => setTimeout(resolve, interval));
  }

  // 10. ถ้า Loop จนหมดแล้วยังไม่สำเร็จ = Timeout
  throw new Error(`การประมวลผลใช้เวลานานเกินไป (Timeout after ${maxAttempts} attempts)`);
};

// 💡 Export 'apiCall' (ที่เป็น Object ของ Axios) เป็น default ด้วยก็ได้
// 💡 เผื่อบางไฟล์ import แบบ default (import apiCall from '...')
export default apiCall;