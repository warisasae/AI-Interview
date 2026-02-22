// frontend/src/components/admin/AdminHeader.jsx
import React, { useState, useEffect } from 'react';
// 💡 [แก้ไข] ตรวจสอบว่ามี User icon import มา (จากเดิมมีอยู่แล้ว)
import { Bell, ChevronDown, Calendar, Globe, Menu, Home, LogOut, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Loader2 } from 'lucide-react';

// ❌ [ลบ] เราไม่จำเป็นต้องใช้ getInitials อีกต่อไป
/*
const getInitials = (fullName) => {
    if (!fullName) return '?';
    const parts = fullName.trim().split(/\s+/);
    const firstInitial = parts[0] ? parts[0][0].toUpperCase() : '';
    const lastInitial = parts.length > 1 ? parts[parts.length - 1][0].toUpperCase() : '';
    return firstInitial + lastInitial;
};
*/

const AdminHeader = ({ pageTitle, onToggleSidebar, isSidebarOpen }) => {
    const navigate = useNavigate();
    const { user, logout, isLoading } = useAuth();

    const [currentTime, setCurrentTime] = useState('');
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
    };

    // useEffect สำหรับเวลา (เหมือนเดิม)
    useEffect(() => {
        const updateTime = () => {
            setCurrentTime(new Date().toLocaleDateString('th-TH', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            }));
        };
        updateTime();
        const timer = setInterval(updateTime, 60000);
        return () => clearInterval(timer);
    }, []);

    // ⭐️ [FIX] แสดง Loading (เหมือนเดิม)
    if (isLoading || !user) {
        return (
            <header className="bg-white shadow-sm p-4 flex justify-between items-center z-10">
                <div className="flex items-center">
                    <h1 className="text-2xl font-semibold text-gray-400">Loading...</h1>
                </div>
                <div className="flex items-center space-x-6">
                    <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                </div>
            </header>
        );
    }

    // ⭐️ [แก้ไข] เตรียมข้อมูล Profile
    const profileName = user.name || user.email || 'Admin'; // 💡 ใช้ email เป็น fallback
    const profileRole = user.role === 'admin' ? 'Super Admin' : 'ผู้ดูแลระบบ';
    const profileAvatarUrl = user.profilePictureUrl || null; // 👈 (จะเป็น URL หรือ null)
    // ❌ ลบ const initials = getInitials(profileName);

    // จำนวนแจ้งเตือน (Hardcoded)
    const notificationsCount = 0;

    return (
        <header className="bg-white shadow-sm p-4 flex justify-between items-center z-10">

            {/* ส่วนซ้าย: ชื่อหน้า & Hamburger (เหมือนเดิม) */}
            <div className="flex items-center">
                {!isSidebarOpen && (
                    <button onClick={onToggleSidebar} className="text-gray-600 mr-4 lg:hidden">
                        <Menu size={24} />
                    </button>
                )}
                <h1 className="text-2xl font-semibold text-gray-800">{pageTitle}</h1>
            </div>

            {/* ส่วนขวา: ไอคอน & โปรไฟล์ */}
            <div className="flex items-center space-x-6">

                {/* ... (ภาษา, แจ้งเตือน เหมือนเดิม) ... */}
                <div className="flex items-center space-x-1 text-sm text-gray-600 cursor-pointer hover:text-black">
                    <Globe size={18} />
                    <span>Thai</span>
                </div>
                <div className="relative cursor-pointer">
                    <Bell size={20} className="text-gray-600 hover:text-black" />
                    {notificationsCount > 0 && (
                        <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center border-2 border-white">
                            {notificationsCount}
                        </span>
                    )}
                </div>

                {/* โปรไฟล์ Dropdown */}
                <div className="relative">
                    {/* ปุ่มโปรไฟล์ */}
                    <button
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="flex items-center space-x-2 cursor-pointer p-1 rounded-lg hover:bg-gray-100 transition"
                    >
                        {/* ⭐️⭐️ [นี่คือ Logic ใหม่] ⭐️⭐️ */}
                        {profileAvatarUrl ? (
                            // 1. ถ้ามี URL (Google Login)
                            <img
                                src={profileAvatarUrl}
                                alt="Profile"
                                className="w-10 h-10 rounded-full border-2 border-gray-200 object-cover"
                                referrerPolicy="no-referrer"  // 👈 เพิ่มบรรทัดนี้ครับ!
                            />
                        ) : (
                            // 2. ถ้าเป็น null (Email Login)
                            <div className="w-10 h-10 rounded-full bg-indigo-500 text-white flex items-center justify-center border-2 border-gray-200">
                                {/* 💡 แสดงไอคอนรูปคน */}
                                <User className="w-6 h-6" />
                            </div>
                        )}

                        {/* ชื่อและบทบาท (ใช้ profileName) */}
                        <div>
                            <div className="text-sm font-medium text-gray-800">{profileName}</div>
                            <div className="text-xs text-gray-500">{profileRole}</div>
                        </div>
                        <ChevronDown size={16} className={`text-gray-400 transform transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {/* Dropdown Menu (ใช้ profileName) */}
                    {isMenuOpen && (
                        <div
                            className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl py-1 z-50 ring-1 ring-black ring-opacity-5"
                            onMouseLeave={() => setIsMenuOpen(false)}
                        >
                            <div className="px-4 py-2 text-sm text-gray-700 border-b font-medium">{profileName}</div>
                            <button
                                onClick={() => { setIsMenuOpen(false); navigate('/home'); }}
                                className="w-full text-left flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600"
                            >
                                <Home className="w-4 h-4 mr-3" />
                                กลับหน้า Home
                            </button>
                           
                            <button
                                onClick={handleLogout}
                                className="w-full text-left flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                            >
                                <LogOut className="w-4 h-4 mr-3" />
                                ออกจากระบบ
                                </button>
                        </div>
                    )}
                </div>

                {/* วันที่ (เหมือนเดิม) */}
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Calendar size={18} />
                    <span>{currentTime}</span>
                </div>

            </div>
        </header>
    );
};

export default AdminHeader;