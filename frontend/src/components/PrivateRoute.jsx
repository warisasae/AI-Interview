import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext'; // 👈 Import useAuth

const PrivateRoute = () => {
    const { isAuthenticated, isLoading } = useAuth(); // 👈 ใช้ State จาก Context

    // ถ้าระบบกำลังโหลดข้อมูลผู้ใช้ ให้แสดงหน้า Loading...
    if (isLoading) {
        return <div>Loading...</div>;
    }

    // ถ้าโหลดเสร็จแล้ว ให้ตรวจสอบสถานะ
    return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

export default PrivateRoute;