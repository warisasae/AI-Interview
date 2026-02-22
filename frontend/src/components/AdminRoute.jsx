// frontend/src/components/AdminRoute.jsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext'; // ⭐️ 1. Import จาก AuthContext
import { Loader2 } from 'lucide-react'; // (Loading spinner)

const AdminRoute = () => {
    const { user, isLoading } = useAuth(); // ⭐️ 2. ดึงข้อมูล User จาก Context

    if (isLoading) {
        // 3. ถ้าระบบยังโหลด (เช่น เช็ค token) ให้แสดง Loading
        return (
            <div className="min-h-screen flex justify-center items-center">
                <Loader2 className="w-10 h-10 animate-spin text-purple-600" />
            </div>
        );
    }

    // 4. ถ้าโหลดเสร็จ และ User เป็น Admin
    if (user && user.role === 'admin') {
        // ⭐️ อนุญาตให้แสดงหน้า Admin (<Outlet> คือหน้าที่เราต้องการไป)
        return <Outlet />; 
    }

    // 5. ถ้าไม่ได้ล็อกอิน หรือ "ไม่ใช่ Admin"
    // ❗️ ส่งกลับไปหน้าแรก
    return <Navigate to="/" replace />; 
};

export default AdminRoute;