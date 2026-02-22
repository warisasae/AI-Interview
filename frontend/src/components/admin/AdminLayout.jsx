import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminHeader from '../../components/admin/AdminHeader';

// ฟังก์ชันสำหรับหาชื่อหน้า (อัปเดตเป็นเมนูเดิม)
const getPageTitle = (pathname) => {
    switch (pathname) {
        case '/admin':
            return 'Dashboard';
        case '/admin/users':
            return 'User Management';
        case '/admin/positions':
            return 'Job & Position';
        case '/admin/questions':
            return 'Question Management';
        case '/admin/analysis':
            return 'Answer Analysis';
        case '/admin/career':
            return 'Career Info';
        case '/admin/feedback':
            return 'Feedback';
        case '/admin/settings':
            return 'System Settings';
        
        // กรณี URL มี ID ต่อท้าย (เช่น /admin/users/edit/1)
        default:
            if (pathname.startsWith('/admin/users')) return 'User Management';
            if (pathname.startsWith('/admin/positions')) return 'Job & Position';
            if (pathname.startsWith('/admin/questions')) return 'Question Management';
            if (pathname.startsWith('/admin/analysis')) return 'Answer Analysis';
            if (pathname.startsWith('/admin/career')) return 'Career Info';
            if (pathname.startsWith('/admin/feedback')) return 'Feedback';
            if (pathname.startsWith('/admin/settings')) return 'System Settings';
            return 'Admin Panel'; // หน้าหลัก (ถ้าไม่ตรง)
    }
};

const AdminLayout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const location = useLocation();

    // หาชื่อหน้าปัจจุบันจาก URL
    const currentPageTitle = getPageTitle(location.pathname);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    return (
        <div className="flex h-screen bg-gray-50">
            
            {/* 1. Sidebar (ยังคงใช้ State ควบคุม) */}
            <AdminSidebar
                isSidebarOpen={isSidebarOpen}
                onToggle={toggleSidebar}
            />

            {/* 2. ส่วนเนื้อหาหลัก */}
            <div className={`flex-1 flex flex-col 
                            ${isSidebarOpen ? 'ml-64' : 'ml-20'}
                            transition-all duration-300 ease-in-out`}
            >
                
                {/* 3. Header (จะแสดง Title ที่ถูกต้อง) */}
                <AdminHeader
                    pageTitle={currentPageTitle}
                    onToggleSidebar={toggleSidebar}
                    isSidebarOpen={isSidebarOpen}
                />

                {/* 4. ส่วนเนื้อหาของแต่ละหน้า */}
                <main className="flex-1 p-6 overflow-y-auto">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;