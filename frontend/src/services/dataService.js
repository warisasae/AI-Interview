import { apiCall } from './apiService'; 

/**
 * ดึงรายการสายงานทั้งหมด (Categories)
 * @returns {Promise<Array<object>>} รายการสายงาน
 */
export const fetchCategories = async () => {
    return apiCall({
        url: '/api/categories', 
        method: 'GET'
    });
}

/**
 * ดึงรายการตำแหน่งงาน (Positions) ตาม Category ID
 * 💡 แก้ไข: เปลี่ยนชื่อฟังก์ชันเป็น fetchJobPositions
 * @param {number} categoryId - ID ของสายงานที่เลือก
 * @returns {Promise<Array<object>>} รายการตำแหน่งงานใน Category นั้น
 */
export const fetchJobPositions = async (categoryId) => { 
    return apiCall({
        // ✅ [FIX] แก้ไข URL ให้ตรงกับ Router ที่อัปเดตแล้ว
        url: `/api/positions/by-category/${categoryId}`, 
        method: 'GET'
    });
};

/**
 * ดึงรายการคำถาม (Questions) ตาม Position ID
 * 💡 ฟังก์ชันนี้ถูกต้องแล้ว
 * @param {number} positionId - ID ของตำแหน่งงานที่เลือก
 * @returns {Promise<Array<object>>} รายการคำถามใน Position นั้น
 */
export const fetchQuestions = async (positionId) => {
    return apiCall({
        url: `/api/questions/${positionId}`, 
        method: 'GET'
    });
};

/**
 * ดึงประวัติการสัมภาษณ์ทั้งหมดของผู้ใช้ที่ล็อกอิน
 * @returns {Promise<Array<object>>} รายการ Session
 */
export const fetchInterviewHistory = async () => {
    return apiCall({
        url: '/api/history', // ⬅️ ตรงกับ /api/history
        method: 'GET'
    });
};