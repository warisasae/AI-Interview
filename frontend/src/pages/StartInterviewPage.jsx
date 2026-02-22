import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { apiCall } from '../services/apiService'; 
import AppHeader from '../components/AppHeader'; 
import { ArrowLeft, Loader2 } from 'lucide-react'; 
import AutoSlider from '../components/AutoSlider';

const StartInterviewPage = () => {
    const navigate = useNavigate(); 
    const location = useLocation(); 

    // 💡 1. ดึงข้อมูลที่ส่งมาจากหน้า JobPositionPage
    const positionId = location.state?.positionId;
    const jobTitle = location.state?.jobTitle || 'เลือกตำแหน่งงาน';
    const categoryName = location.state?.categoryName || 'สายงาน';

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    
    const handleStartInterview = async () => {
        setIsLoading(true);
        setError(null);
        
        try {
            // 💡 2. ส่ง positionId และ jobTitle ที่ถูกต้องไปกับ API
            const result = await apiCall({
                url: '/api/interview/start',
                method: 'POST',
                data: {
                    positionId: positionId,
                    // ส่ง jobTitle ในรูปแบบ "Category / Position" เพื่อการแสดงผลที่ถูกต้องในหน้าประวัติ
                    jobTitle: `${categoryName} / ${jobTitle}`
                }
            });
            
            if (result.sessionId) {
                // 💡 3. ถ้าสำเร็จ, นำทางไปยังหน้าสัมภาษณ์
                navigate(`/interview/${result.sessionId}`);
            } else {
                throw new Error("Backend did not return a session ID.");
            }

        } catch (err) {
            console.error("Error starting interview:", err);
            setError(err.message || 'เกิดข้อผิดพลาดในการเริ่มต้นการสัมภาษณ์'); 
            setIsLoading(false);
        }
    };

    // 🎯 [ใหม่] สร้าง URL สำหรับหน้าคลังคำถาม 🎯
    const roleForQuestionBank = jobTitle; // ใช้ jobTitle เป็นชื่อ role ที่จะส่งไป
    
    const handleGoToQuestionBank = () => {
        if (roleForQuestionBank && roleForQuestionBank !== 'เลือกตำแหน่งงาน') {
             // 💡 ใช้ encodeURIComponent เพื่อจัดการช่องว่างและอักขระพิเศษใน URL
             const encodedRole = encodeURIComponent(roleForQuestionBank);
             navigate(`/question-bank/${encodedRole}`);
        } else {
             setError("กรุณาเลือกตำแหน่งงานก่อนดูคลังคำถาม");
        }
    };
    
    return (
        <div className="min-h-screen bg-purple-50"> 
            <AppHeader type="simple" /> 

            <div className="w-full max-w-xl mx-auto p-4">
               <div className="flex items-center gap-3 mb-8 mt-4">
  {/* ปุ่มย้อนกลับ */}
  <button
    onClick={() => navigate(-1)}
    className="flex items-center justify-center w-10 h-10 rounded-full bg-purple-100 text-purple-600 hover:bg-purple-200 hover:text-purple-800 transition-all duration-200 shadow-sm"
    title="ย้อนกลับ"
  >
    <ArrowLeft className="w-5 h-5" />
  </button>

  {/* ชื่อหัวข้อ */}
  <h1 className="text-xl md:text-2xl font-semibold text-purple-600 hover:text-purple-800 truncate">
    {jobTitle}
  </h1>
</div>


                <div className="bg-white rounded-xl shadow-2xl space-y-4 py-8 px-4 sm:px-8">
                    
                    <AutoSlider />

                    <div className="text-center space-y-5 pt-4">
                        <p className="text-xl font-medium text-gray-800">
                            ตอบคำถามสัมภาษณ์ 5 ข้อ
                        </p>
                        <p className="text-base text-gray-600">
                            เมื่อคุณตอบคำถามครบแล้ว ให้ตรวจสอบผลวิเคราะห์ของคุณ
                        </p>

                        <button
                            onClick={handleStartInterview}
                            className="mt-6 w-full py-4 text-xl rounded-xl text-white font-bold transition duration-300 shadow-lg bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                            disabled={isLoading || !positionId} 
                        >
                            {isLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : 'เริ่ม'}
                        </button>
                        
                        <p className="mt-5 text-center text-base">
                            {/* 🎯 [แก้ไข] เปลี่ยนจาก <a> tag และ Hardcoded URL เป็น <button> และฟังก์ชัน navigate 🎯 */}
                            <button 
                                onClick={handleGoToQuestionBank}
                                className="text-purple-600 hover:text-purple-800 underline disabled:text-gray-500 disabled:cursor-not-allowed"
                                disabled={!positionId} // ปิดการใช้งานถ้าไม่มี positionId
                            >
                                ดูคำถามทั้งหมด
                            </button>
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="mt-4 p-3 bg-red-100 text-red-700 rounded-lg text-center shadow-md">
                        <p className="font-bold">เกิดข้อผิดพลาดในการเริ่มต้นสัมภาษณ์</p>
                        <p className="text-sm">{error}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StartInterviewPage;