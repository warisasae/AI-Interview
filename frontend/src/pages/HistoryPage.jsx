// frontend/src/pages/ProfilePage.jsx

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import { apiCall } from '../services/apiService'; 
// 💡 [แก้ไข] ตรวจสอบว่ามี User icon (จากเดิมมีอยู่แล้ว)
import { Clock, Loader2, AlertTriangle, Search, Camera, CheckCircle, ListChecks, User } from 'lucide-react';
// 🌟 [แก้ไข 1]: ดึง user, isLoading, updateUser, และ logout มาจาก Context
import { useAuth } from '../context/AuthContext'; 

const ProfileEditor = ({ initialData, onSave }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [formData, setFormData] = useState(initialData);
    const [selectedFile, setSelectedFile] = useState(null);
    
    // 🌟 [แก้ไข]: ใช้ URL รูปโปรไฟล์จาก initialData โดยตรง (จะเป็น URL หรือ null)
    const [previewUrl, setPreviewUrl] = useState(initialData.profilePictureUrl);
    const fileInputRef = useRef(null);

    // Effect นี้จะคอยอัปเดตฟอร์มเมื่อข้อมูลหลัก (props) เปลี่ยนไป
    useEffect(() => {
        setFormData(initialData);
        // 🌟 [แก้ไข]: อัปเดต previewUrl เมื่อ initialData เปลี่ยน
        setPreviewUrl(initialData.profilePictureUrl);
    }, [initialData]);
    
    // Effect ลบ blob URL (เหมือนเดิม)
    useEffect(() => {
        return () => {
            if (previewUrl && previewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const handleEditClick = () => {
        setIsEditing(true);
        setError(null);
    };

    const handleCancelClick = () => {
        setIsEditing(false);
        setSelectedFile(null);
        // 🌟 [แก้ไข]: ยกเลิกการแก้ไข: กลับไปใช้ URL จาก initialData (URL หรือ null)
        setPreviewUrl(initialData.profilePictureUrl);
        setFormData(initialData);
        setError(null);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            // 💡 สร้าง Blob URL สำหรับ Preview เท่านั้น
            setPreviewUrl(URL.createObjectURL(file)); 
        }
    };

    // handleSubmit (เหมือนเดิม)
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        // 💡 [ปรับปรุง] อนุญาตให้ name ว่างได้ แต่ backend ควร handle
        const submissionData = new FormData();
        submissionData.append('firstName', formData.firstName || '');
        submissionData.append('lastName', formData.lastName || '');
        submissionData.append('bio', formData.bio || ''); 
        if (selectedFile) {
            submissionData.append('profilePicture', selectedFile);
        }

        try {
            const response = await apiCall({
                url: '/api/user/profile', 
                method: 'PUT',
                data: submissionData
            });
            
            onSave(response.user || response); 
            setIsEditing(false);
            setSelectedFile(null);

            // 🌟 [แก้ไข]: อัปเดต previewUrl ด้วย URL ที่มาจาก Backend (อาจเป็น URL หรือ null)
            const newFinalUrl = (response.user || response).profilePictureUrl;
            setPreviewUrl(newFinalUrl); 
            
        } catch (err) {
            setError(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
        } finally {
            setIsLoading(false);
        }
    };

    // --- โหมดแก้ไข ---
    if (isEditing) {
        return (
            <form onSubmit={handleSubmit} className="w-full p-6 rounded-2xl">
                {error && <p className="text-red-500 text-sm mb-3 text-center">{error}</p>}
                <div className="flex items-start space-x-6">
                    <div className="relative flex-shrink-0">
                        
                        {/* ⭐️⭐️ [นี่คือ Logic ใหม่] ⭐️⭐️ */}
                       {previewUrl ? (
                            // 1. ถ้ามี URL (Google/Blob)
                            <img 
                                src={previewUrl}
                                alt="Profile" 
                                className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md"
                                referrerPolicy="no-referrer"
                            />
                        ) : (
                            // 2. ถ้าเป็น null (Email Login)
                            <div className="w-24 h-24 rounded-full bg-purple-500 text-white flex items-center justify-center border-4 border-white shadow-md">
                                {/* 💡 แสดงไอคอนรูปคน */}
                                <User className="w-12 h-12" />
                            </div>
                        )}
                        
                        <button type="button" onClick={() => fileInputRef.current.click()} className="absolute bottom-0 right-0 p-1.5 bg-purple-600 text-white rounded-full shadow-md hover:bg-purple-700 transition">
                            <Camera className="w-5 h-5" />
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden"/>
                    </div>
                    
                    <div className="flex-grow space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <input type="text" name="firstName" value={formData.firstName || ''} onChange={handleInputChange} placeholder="ชื่อจริง" required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400"/>
                            <input type="text" name="lastName" value={formData.lastName || ''} onChange={handleInputChange} placeholder="นามสกุล" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400"/>
                        </div>
                        <textarea name="bio" value={formData.bio || ''} onChange={handleInputChange} placeholder="Bio (แนะนำตัวสั้นๆ)" rows="2" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400"/>
                    </div>
                    <div className="self-start flex flex-col space-y-2">
                        <button type="submit" disabled={isLoading} className="bg-purple-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-purple-700 transition disabled:bg-purple-300 flex items-center justify-center">
                            {isLoading ? <Loader2 className="animate-spin w-5 h-5 mr-2" /> : 'บันทึก'}
                        </button>
                        <button type="button" onClick={handleCancelClick} className="bg-gray-400 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition">
                            ยกเลิก
                        </button>
                    </div>
                </div>
            </form>
        );
    }
    
    // --- โหมดแสดงผล ---
    // 🌟 [แก้ไข]: คำนวณ URL ที่แสดงผลสุดท้าย (จาก initialData โดยตรง)
    const finalDisplayUrl = initialData.profilePictureUrl;

    return (
        <div className="w-full p-6 rounded-2xl flex items-center space-x-6">
            
            {/* ⭐️⭐️ [นี่คือ Logic ใหม่] ⭐️⭐️ */}
           {finalDisplayUrl ? (
                // 1. ถ้ามี URL (Google)
                <img 
                    src={finalDisplayUrl} 
                    alt="Profile" 
                    className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md"
                    referrerPolicy="no-referrer" 
                />
            ) : (
                // 2. ถ้าเป็น null (Email)
                <div className="w-24 h-24 rounded-full bg-purple-500 text-white flex items-center justify-center border-4 border-white shadow-md">
                    {/* 💡 แสดงไอคอนรูปคน */}
                    <User className="w-12 h-12" />
                </div>
            )}
            
            <div className="flex-grow">
                {/* 💡 [ปรับปรุง] แสดง name หรือ firstName/lastName หรือ email */}
                <h2 className="text-3xl font-bold text-gray-800">
                    {initialData.name || `${initialData.firstName} ${initialData.lastName}`.trim() || initialData.email}
                </h2>
              
                {initialData.bio && <p className="text-gray-600 mt-2">{initialData.bio}</p>}
            </div>
         
        </div>
    );
};


// ===================================================================
// 3. HistoryItem Component (โค้ดถูกต้องแล้ว - ไม่มีการแก้ไข)
// ===================================================================
const HistoryItem = ({ item, navigate }) => {
    // ... (โค้ดส่วนนี้เหมือนเดิมทั้งหมด) ...
    const isSingleQuestion = item.type === 'single_question'; 
    const score = item.score !== null && item.score !== undefined ? item.score : 0; 
    const status = item.overallStatus || 'FAIL';
    
    let path = item.path; 
    let primaryContent = '';   
    let secondaryContent = '';
    let categoryLabel = '';
    let positionLabel = '';

    if (isSingleQuestion) {
        const parts = item.title.split(':').map(p => p.trim());
        categoryLabel = parts[0] || 'คำถามเดี่ยว'; 
        positionLabel = parts.slice(1).join(': ').replace('...', '').trim() || 'ไม่ระบุคำถาม'; 
        primaryContent = categoryLabel;  
        secondaryContent = positionLabel; 
    } else {
        const jobTitleValue = item.jobTitle || '';
        const jobTitleParts = jobTitleValue.split('/').map(p => p.trim());
        if (jobTitleParts.length > 1) {
            categoryLabel = jobTitleParts[0];
            positionLabel = jobTitleParts.slice(1).join(' / ');
        } else {
            categoryLabel = item.position?.category?.name || 'ไม่ระบุสายงาน';
            positionLabel = jobTitleValue || 'ไม่ระบุตำแหน่ง';
        }
        primaryContent = `${categoryLabel} / ${positionLabel}`;
        secondaryContent = `คะแนน: ${score.toFixed(0)}%`;
    }

    const isPassed = status === 'PASS' || score >= 60;
    const statusStyle = {
        color: isPassed ? 'text-green-700' : 'text-orange-700',
        bg: isPassed ? 'bg-green-50' : 'bg-orange-50',
        icon: isPassed ? CheckCircle : AlertTriangle,
        statusText: isPassed ? 'ผ่าน' : 'ควรปรับปรุง'
    };

    return (
        <div className={`p-4 rounded-xl shadow-sm border border-gray-200 mb-3 hover:shadow-md transition-shadow ${statusStyle.bg}`}>
            <div className="flex justify-between items-center">
                <div className="flex-grow pr-4">
                    <p className="text-base font-semibold text-gray-800">
                        {primaryContent}
                    </p>
                    <p className={`text-sm ${isSingleQuestion ? 'text-slate-600' : `font-bold ${statusStyle.color}`} mt-0.5 whitespace-normal break-words`}>
                        {secondaryContent}
                    </p>
                    <p className="flex items-center text-xs text-gray-500 mt-2">
                        <Clock className="w-3 h-3 mr-1" />
                        {new Date(item.date).toLocaleDateString('th-TH', { year: 'numeric', month: '2-digit', day: '2-digit' })}
                    </p>
                </div>
                <div className="flex items-center space-x-3 flex-shrink-0">
                    <div className="flex items-center space-x-2"> 
                        <statusStyle.icon className={`w-5 h-5 ${statusStyle.color}`} />
                        <span className={`text-sm font-semibold ${statusStyle.color} w-32`}> 
                            {statusStyle.statusText}
                        </span>
                    </div>
                    <button onClick={() => navigate(path)} className="bg-blue-100 text-blue-700 font-semibold text-sm py-2 px-4 rounded-lg hover:bg-blue-200 transition-colors flex items-center">
                        <Search className="w-4 h-4 mr-1.5" />
                        ดูผลวิเคราะห์
                    </button>
                </div>
            </div>
        </div>
    );
};

// ===================================================================
// 4. Main ProfilePage Component (นี่คือส่วนที่แก้ไข)
// ===================================================================
const ProfilePage = () => {
    const navigate = useNavigate();
    
    // 🌟 [แก้ไข 1]: ดึง user, isLoading, updateUser, และ logout มาจาก Context
    const { 
        logout: authContextLogout, 
        updateUser, 
        user, 
        isLoading: isAuthLoading 
    } = useAuth(); 

    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [historyError, setHistoryError] = useState(null); // 💡 ใช้ Error State แยกสำหรับ History
    
    // 🌟 [แก้ไข 2]: ใช้ 'user' จาก Context เป็นข้อมูลเริ่มต้น
    const [userData, setUserData] = useState(user); 

    // ฟังก์ชันนี้ถูกต้อง 100% (เหมือนเดิม)
    const handleProfileUpdate = (updatedData) => {
        if (updatedData) { 
            // 1. อัปเดต State ภายในหน้า ProfilePage
            setUserData(prev => ({ ...prev, ...updatedData }));

            // 2. 🌟 อัปเดต Auth Context เพื่อให้ Header อัปเดตได้
            if (updateUser) {
                updateUser(updatedData); 
            }
        }
    };

    // ฟังก์ชัน Logout (เหมือนเดิม)
    const handleLogout = () => {
        if (authContextLogout) {
            authContextLogout(); 
        } else {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userName');
            localStorage.removeItem('profilePictureUrl');
        }
        navigate('/home'); 
    };


    // โหลดประวัติ (เหมือนเดิม)
    useEffect(() => {
        const loadHistory = async () => {
            if (!userData) return; 
            setLoadingHistory(true);
            try {
                const data = await apiCall({ url: '/api/history', method: 'GET' });
                setHistory(data);
            } catch (err) {
                setHistoryError(err.message || "ไม่สามารถโหลดประวัติได้");
            } finally {
                setLoadingHistory(false);
            }
        };
        loadHistory();
    }, [userData]); 

    // 🌟 [แก้ไข 4]: เปลี่ยนเงื่อนไข Loading ไปใช้ isAuthLoading จาก Context
    if (isAuthLoading || !userData) {
        return (
            <div className="min-h-screen bg-gray-50 flex justify-center items-center">
                <AppHeader type="home"/>
                <Loader2 className="w-10 h-10 animate-spin text-purple-600" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-purple-50">
            <AppHeader type="simple" className="bg-transparent" />
            <div className="container mx-auto p-6 max-w-4xl">
                
                {/* 1. ส่วนแก้ไขโปรไฟล์ */}
                {/* 💡 ส่ง userData (ที่มาจาก context) เข้าไปโดยตรง */}
                <ProfileEditor initialData={userData} onSave={handleProfileUpdate} />

                {/* 2. หัวข้อ "ประวัติ" (เหมือนเดิม) */}
                <div className="mt-8 border-b border-gray-200 flex items-center space-x-2 pb-2">
                    <ListChecks className="w-6 h-6 text-purple-600"/>
                    <h2 className="text-xl font-bold text-gray-800">ประวัติการฝึกซ้อม</h2>
                </div>

                <div className="mt-6">
                    {/* 3. แสดงเนื้อหาประวัติโดยตรง */}
                    {loadingHistory ? (
                        <div className="text-center p-10"><Loader2 className="w-8 h-8 animate-spin text-purple-600 mx-auto" /></div>
                    ) : historyError ? ( // 💡 [แก้ไข]
                        <div className="bg-red-100 text-red-700 p-3 rounded text-center">{historyError}</div>
                    ) : history.length > 0 ? (
                        history.map(item => <HistoryItem key={item.id || item.analysisId} item={item} navigate={navigate} />)
                    ) : (
                        <div className="text-center p-10 text-gray-500 bg-white rounded-lg shadow">คุณยังไม่เคยฝึกซ้อมการสัมภาษณ์</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;