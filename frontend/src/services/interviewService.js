// frontend/src/services/interviewService.js

import { apiCall } from './apiService'; 

// -------------------------------------------------------------
// 1. ฟังก์ชันสำหรับเริ่มการสัมภาษณ์
// -------------------------------------------------------------
export const startInterview = async (positionId, jobTitle) => {
    // ส่ง Position ID และ Job Title ไปยัง Backend
    // คาดหวังการตอบกลับที่มี: { sessionId: string, questions: Array<object> }
     return apiCall({
        url: '/api/interview/start',
        method: 'POST',
        data: {
            position_id: positionId, 
            job_title: jobTitle
        },
    });
};

// -------------------------------------------------------------
// 2. ฟังก์ชันสำหรับดึงคำถามแรก (ที่จำเป็นต่อ InterviewPage.jsx)
// -------------------------------------------------------------
export const getFirstQuestion = async (sessionId) => {
    const endpoint = `/api/interview/${sessionId}/question`;
    // คาดหวังการตอบกลับที่มี: { questionId, question, questionNumber, jobTitle, questionType, ... }
    return apiCall({ 
        url: endpoint, 
        method: 'GET' 
    });
};


// -------------------------------------------------------------
// 3. ฟังก์ชันสำหรับส่งคำตอบและรับคำถาม/Feedback ถัดไป
// -------------------------------------------------------------
export const sendAnswer = async (sessionId, questionId, answer) => {
    const endpoint = '/api/interview/answer'; 
    
    const data = {
        sessionId: sessionId,
        questionId: questionId, // ส่ง ID คำถามที่ตอบ
        answer: answer
    };
    
    // คาดหวังการตอบกลับที่มี: { isFinished: boolean, nextQuestion: object | null, summary: string | null }
    return apiCall({ 
        url: endpoint, 
        method: 'POST', 
        data: data 
    });
};