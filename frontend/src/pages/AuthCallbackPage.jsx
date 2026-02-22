// ในไฟล์ pages/AuthCallbackPage.jsx

import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AuthCallbackPage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { login } = useAuth(); 

    useEffect(() => {
        // 1. ดึงข้อมูลทั้งหมดจาก URL
        const token = searchParams.get('token');
        // ⭐️ [แก้ไข] ดึง firstName และ lastName แยกกัน ⭐️
        const firstName = searchParams.get('firstName');
        const lastName = searchParams.get('lastName');
        const pic = searchParams.get('pic');
        const role = searchParams.get('role');

        // 2. ตรวจสอบว่าได้ข้อมูลหลักที่จำเป็นหรือไม่
        if (token && role) { // 👈 [แก้ไข] เช็คแค่ token และ role ก็พอ (firstName, pic อนุญาตให้เป็นค่าว่างได้)
            
            // 3. ประกอบข้อมูลสำหรับส่งเข้า Context
            const apiResponse = {
                token: token,
                user: {
                    firstName: decodeURIComponent(firstName || ''),
                    lastName: decodeURIComponent(lastName || ''),
                    name: `${decodeURIComponent(firstName || '')} ${decodeURIComponent(lastName || '')}`.trim(),
                    
                    // ⭐️ [แก้ไข] ⭐️
                    // pic: pic ? decodeURIComponent(pic) : '', // <-- อันเก่า
                    profilePictureUrl: pic ? decodeURIComponent(pic) : '', // <-- อันใหม่ที่ถูกต้อง
                    
                    role: role 
                }
            };

            // 4. ส่ง object ก้อนนั้นเข้าไปในฟังก์ชัน login()
            login(apiResponse);

            // 5. ไปยังหน้าแรก
            navigate('/home', { replace: true });

        } else {
            // ถ้าข้อมูลจาก URL ไม่ครบ (เช่น ไม่มี token หรือ role)
            console.error("AuthCallback Error: Missing required data from URL.");
            navigate('/login'); // เด้งกลับไปหน้า login
        }
    
    // เราใส่ dependency [login, navigate, searchParams] เพื่อความถูกต้อง
    }, [login, navigate, searchParams]);

    return <div>กำลังดำเนินการ...</div>;
};

export default AuthCallbackPage;