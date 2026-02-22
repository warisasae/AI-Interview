import React, { useState } from 'react';
import { Star, X, CheckCircle, Loader2, UploadCloud } from 'lucide-react'; // ✨ [Modern] 1. Import ไอคอนเพิ่ม
import AppHeader from '../components/AppHeader'; 
import { useAuth } from '../context/AuthContext'; // 💡 Import นี้ถูกต้อง หากอนาคตจะเปลี่ยนมาใช้ token จาก context

// ====================================================================
// Component ส่วนหัวข้อ (ปรับปรุงให้ Clean ขึ้น)
// ====================================================================
function FeedbackHeader({ title, subtitle }) {
    return (
        // ✨ [Modern] 2. จัดกลาง, ลบเส้นขอบ, เพิ่มระยะห่าง
        <header className="mb-8 text-center"> 
            <h1 className="text-4xl font-bold text-gray-800">{title}</h1>
            <p className="text-gray-500 mt-2 text-lg">{subtitle}</p>
        </header>
    );
}

// ====================================================================
// 💡 ฟังก์ชัน API (โค้ดส่วนนี้ดีอยู่แล้วครับ)
// ====================================================================
const sendFeedbackToBackend = async (data) => {
    const API_URL = '/api/user/feedback'; 
    const token = localStorage.getItem('authToken'); 
    
    if (!token) {
        throw new Error("Unauthorized: No token found. Please log in again.");
    }

    // 💡 (จำลองการอัปโหลดไฟล์)
    const fileUrl = data.file ? `MOCK_URL/${data.file.name}` : null;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`, 
            },
            body: JSON.stringify({
                rating: data.rating,
                category: data.category,
                feedbackMessage: data.feedback,
                fileUrl: fileUrl, 
            }),
        });
        
        if (response.status === 401) {
             throw new Error("Unauthorized: Token is invalid or expired. Please log in again.");
        }

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'การส่งความคิดเห็นไปยังเซิร์ฟเวอร์ล้มเหลว');
        }

        return await response.json();

    } catch (error) {
        console.error("API Submission Error:", error);
        throw error;
    }
};


// ====================================================================
// UserFeedbackForm (ปรับปรุง UI/UX)
// ====================================================================

export default function UserFeedbackForm() {
    const [rating, setRating] = useState(0);
    // ✨ [Modern] 3. เพิ่ม State สำหรับ Hover ดาว
    const [hoverRating, setHoverRating] = useState(0); 
    
    const [category, setCategory] = useState('');
    const [feedback, setFeedback] = useState('');
    const [file, setFile] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [statusMessage, setStatusMessage] = useState({ type: '', message: '' });
    const [showModal, setShowModal] = useState(false);

    const categories = ['รายงานบั๊ก (Bug Report)', 'เสนอคุณสมบัติใหม่ (Feature Request)', 'UI/UX (การใช้งาน/ดีไซน์)', 'ประสิทธิภาพ (Performance)', 'อื่น ๆ (Other)'];

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;

        if (!category || !feedback) {
            setStatusMessage({ type: 'error', message: 'กรุณาเลือกหมวดหมู่และพิมพ์ความคิดเห็นของคุณ' });
            return;
        }

        setIsSubmitting(true);
        setStatusMessage({ type: '', message: '' });

        try {
            // 💡 (จำลองการรอ 1 วินาที)
            // await new Promise(res => setTimeout(res, 1000)); 
            await sendFeedbackToBackend({ rating, category, feedback, file });
            
            setRating(0);
            setCategory('');
            setFeedback('');
            setFile(null);
            // 💡 เราจะใช้ Modal แสดง Success (บรรทัดนี้ไม่จำเป็นแล้ว)
            // setStatusMessage({ type: 'success', message: 'ส่งความคิดเห็นเรียบร้อยแล้ว' });
            setShowModal(true);

        } catch (error) {
            setStatusMessage({ type: 'error', message: error.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const closeModal = () => {
        setShowModal(false);
        setStatusMessage({ type: '', message: '' });
    }

    // 💡 Helper สำหรับ Label
    const FormLabel = ({ children, required = false }) => (
        <label className="block text-sm font-medium text-gray-700 mb-2">
            {children} {required && <span className="text-red-500">*</span>}
        </label>
    );

    return (
        // ✨ [Modern] 4. เปลี่ยน BG ให้นุ่มนวล
        <div className="min-h-screen bg-purple-50"> 
            
            {/* ✨ [Pro] 5. ลบ <script> และ <style> ที่ import font ออก */}
            {/* การ import Font ควรทำใน index.css หรือ index.html */}

            <AppHeader type="home" /> 

            {/* ส่วนเนื้อหาฟอร์ม */}
            <div className="py-12 px-4 flex flex-col items-center">
                <div className="w-full max-w-2xl bg-white shadow-xl rounded-2xl p-8 md:p-10 border border-gray-100">
                    
                    <FeedbackHeader 
                        title="ส่งความคิดเห็นถึงเรา" 
                        subtitle="เราให้ความสำคัญกับความคิดเห็นของคุณเพื่อนำไปปรับปรุงระบบ" 
                    />
                    
                    {/* Status Message (ดีอยู่แล้ว) */}
                    {statusMessage.message && !showModal && (
                        <div 
                            className={`p-4 rounded-lg mb-6 flex items-center justify-between ${
                                statusMessage.type === 'error' 
                                    ? 'bg-red-100 text-red-700 border border-red-300' 
                                    : 'bg-green-100 text-green-700 border border-green-300'
                            }`}
                            role="alert"
                        >
                            <span>{statusMessage.message}</span>
                            <X size={18} className="cursor-pointer" onClick={() => setStatusMessage({ type: '', message: '' })}/>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        
                        {/* ✨ [Modern] 6. Rating Section (เพิ่ม Logic การ Hover) */}
                        <div>
                            <FormLabel>คะแนนความพึงพอใจโดยรวม</FormLabel>
                            <div className="flex space-x-2" onMouseLeave={() => setHoverRating(0)}>
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                        key={star}
                                        size={32}
                                        onClick={() => setRating(star)}
                                        onMouseEnter={() => setHoverRating(star)}
                                        className={`cursor-pointer transition-all duration-150 transform hover:scale-110 ${
                                            star <= (hoverRating || rating) 
                                                ? 'text-yellow-400 fill-yellow-400' // 💡 ใช้สีที่ซอฟต์ลง
                                                : 'text-gray-300 hover:text-gray-400' // 💡 เพิ่ม hover ให้ดาวสีเทา
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* ✨ [Modern] 7. Category (เปลี่ยนเป็นปุ่ม Chip) */}
                        <div>
                            <FormLabel required>หมวดหมู่ความคิดเห็น</FormLabel>
                            <div className="flex flex-wrap gap-2">
                                {categories.map((cat) => (
                                    <button
                                        key={cat}
                                        type="button" // 💡 สำคัญ: ป้องกันการ Submit Form
                                        onClick={() => setCategory(cat)}
                                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200
                                            ${category === cat
                                                ? 'bg-purple-600 text-white ring-2 ring-purple-300 shadow-md' // 💡 Active (สีม่วง)
                                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Feedback Textarea (ปรับปรุง Focus Ring) */}
                        <div>
                            <FormLabel required>รายละเอียดความคิดเห็นของคุณ</FormLabel>
                            <textarea
                                value={feedback}
                                onChange={(e) => setFeedback(e.target.value)}
                                placeholder="กรุณาให้ข้อมูลอย่างละเอียด หากเป็นบั๊ก โปรดอธิบายขั้นตอนในการเกิดซ้ำ"
                                rows="5"
                                // ✨ [Modern] 8. เปลี่ยนสี Focus เป็นสีม่วง
                                className="w-full border border-gray-300 rounded-xl px-4 py-3 shadow-sm 
                                           focus:ring-2 focus:ring-purple-500 focus:border-purple-500 focus:outline-none transition"
                                required
                            />
                        </div>

                        {/* File Upload (ปรับปรุง Style และ สี) */}
                        <div>
                            <FormLabel>แนบภาพหน้าจอ (ไม่บังคับ)</FormLabel>
                            {/* ✨ [Modern] 9. ดีไซน์ปุ่มอัปโหลดใหม่ */}
                            <label className="w-full flex justify-center px-6 py-8 border-2 border-gray-300 border-dashed rounded-xl 
                                          cursor-pointer bg-gray-50 hover:bg-gray-100 transition">
                                <div className="text-center">
                                    <UploadCloud className="w-10 h-10 mx-auto text-gray-400" />
                                    <p className="mt-2 text-sm text-gray-600">
                                        {file ? (
                                            <span className="font-medium text-purple-600">{file.name}</span>
                                        ) : (
                                            <>
                                                <span className="font-medium text-purple-600">คลิกเพื่ออัปโหลด</span> หรือลากไฟล์มาวาง
                                            </>
                                        )}
                                    </p>
                                    <p className="text-xs text-gray-500">PNG, JPG, GIF (จำลองการอัปโหลด)</p>
                                </div>
                                <input
                                    type="file"
                                    onChange={(e) => setFile(e.target.files[0])}
                                    accept="image/*"
                                    className="hidden"
                                />
                            </label>
                        </div>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={`w-full py-3 mt-4 text-white font-bold rounded-xl shadow-lg transition-all duration-300
                                       flex items-center justify-center gap-2
                                       transform hover:-translate-y-0.5
                                       ${isSubmitting 
                                           ? 'bg-purple-400 cursor-not-allowed' 
                                           : 'bg-purple-600 hover:bg-purple-700 hover:shadow-xl'
                                       }`}
                        >
                            {isSubmitting && <Loader2 className="w-5 h-5 animate-spin" />}
                            {isSubmitting ? 'กำลังส่งข้อมูล...' : 'ส่งความคิดเห็น'}
                        </button>
                    </form>
                </div>
            </div>

            {showModal && (
                <div className="fixed inset-0  backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div 
                        className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center 
                                   transform transition-all duration-300 scale-100 opacity-100"
                        style={{ transform: 'scale(0.95)', opacity: 0, animation: 'popIn 0.3s ease-out forwards' }}
                    >
                        <div className="flex justify-center mb-4">
                            <CheckCircle className="w-16 h-16 text-green-500" /> 
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-3">ได้รับความคิดเห็นแล้ว!</h2>
                        <p className="text-gray-600 mb-6">ขอบคุณที่ช่วยให้เราปรับปรุงระบบ เราจะตรวจสอบความคิดเห็นของคุณโดยเร็วที่สุด</p>
                        <button
                            onClick={closeModal}
                            className="w-full py-2.5 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 transition
                                       focus:outline-none focus:ring-2 focus:ring-purple-400 focus:ring-offset-2"
                        >
                            รับทราบ
                        </button>
                    </div>                 
                    <style>
                        {`
                        @keyframes popIn {
                            0% { transform: scale(0.95); opacity: 0; }
                            100% { transform: scale(1); opacity: 1; }
                        }
                        `}
                    </style>
                </div>
            )}
        </div>
    );
}