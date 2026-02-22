import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
    // ไอคอนเมนูเดิมของคุณ
    LayoutDashboard,
    Users,
    Briefcase,
    ClipboardList,
    MessageSquareText,
    FileText,
    Star,
    Settings,
    
    // ไอคอนสำหรับ Layout ใหม่
    ChevronRight,
    Menu
} from 'lucide-react';

// 1. Array ของเมนู (เหมือนเดิม)
const menuItems = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard, hasSubmenu: false },
    { name: 'User Management', path: '/admin/users', icon: Users, hasSubmenu: false },
    { name: 'Job & Position', path: '/admin/positions', icon: Briefcase, hasSubmenu: false },
    { name: 'Question Management', path: '/admin/questions', icon: ClipboardList, hasSubmenu: false },
    { name: 'Answer Analysis', path: '/admin/analysis', icon: MessageSquareText, hasSubmenu: false },
    { name: 'Career Info', path: '/admin/career', icon: FileText, hasSubmenu: false },
    { name: 'Feedback', path: '/admin/feedback', icon: Star, hasSubmenu: false }
];

// 2. Component Logo (โค้ดส่วนนี้ถูกแก้ไขแล้ว)
const LogoHeader = ({ isSidebarOpen, onToggle }) => {
    const navigate = useNavigate();

    return (
        // ปรับการจัด layout ของ container หลัก
        <div className={`flex items-center h-16 px-4 mb-4 ${
            isSidebarOpen ? 'justify-between' : 'justify-center'
        }`}>

            {/* โลโก้ "Interviewly" จะแสดงแค่ตอน Sidebar เปิด */}
            {isSidebarOpen && (
                <div
                    className="cursor-pointer"
                    onClick={() => navigate('/admin')}
                >
                    <h1 className="text-3xl font-serif italic text-white">
                        Interviewly
                    </h1>
                </div>
            )}

            {/* ปุ่ม Toggle (Menu)
              - เอาเงื่อนไขที่ซ่อนปุ่มออก ทำให้แสดงตลอดเวลา
            */}
            <button 
                onClick={onToggle} 
                className="text-white/80 hover:text-white"
            >
                <Menu size={24} />
            </button>
        </div>
    );
};


// 3. Component เมนู (เหมือนเดิม)
const MenuItem = ({ item, isSidebarOpen }) => {
    const Icon = item.icon;
    return (
        <NavLink
            to={item.path}
            end={item.path === '/admin'}
            className={({ isActive }) =>
                `flex items-center w-full p-3 rounded-lg transition-colors duration-200
                ${
                    isActive
                        ? 'bg-white text-indigo-700' // Active Style
                        : 'text-white/80 hover:bg-white/20 hover:text-white' // Default Style
                }
                ${!isSidebarOpen && 'justify-center'}
                `
            }
        >
            <Icon className="w-5 h-5" />
            {isSidebarOpen && (
                <span className="flex-1 ml-3 whitespace-nowrap">{item.name}</span>
            )}
            {isSidebarOpen && item.hasSubmenu && (
                <ChevronRight className="w-4 h-4" />
            )}
        </NavLink>
    );
};

// 4. Component Sidebar หลัก (เหมือนเดิม)
const AdminSidebar = ({ isSidebarOpen, onToggle }) => {
    return (
        <div className={`h-screen bg-[#8F7EB4] text-white flex flex-col fixed shadow-lg
                          ${isSidebarOpen ? 'w-64' : 'w-20'} 
                          transition-all duration-300 ease-in-out`}
        >
            <LogoHeader isSidebarOpen={isSidebarOpen} onToggle={onToggle} />

            <nav className="flex-1 px-3 space-y-2">
                {menuItems.map((item) => (
                    <MenuItem
                        key={item.name}
                        item={item}
                        isSidebarOpen={isSidebarOpen}
                    />
                ))}
            </nav>
        </div>
    );
};

export default AdminSidebar;