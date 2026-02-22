import { apiCall } from '../services/apiService';
import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // --------------------------------------------------
    // 1. Logout Function
    // --------------------------------------------------
    const logout = useCallback(async () => {
        try {
            await apiCall({ url: '/api/auth/logout', method: 'POST' }); 
        } catch (error) {
            console.warn("Logout API failed, proceeding with local clear:", error);
        }
        
        localStorage.removeItem('authToken');
        localStorage.removeItem('userName');
        localStorage.removeItem('userRole');
        localStorage.removeItem('profilePictureUrl'); 
        
        setUser(null);
    }, []); 

    // --------------------------------------------------
    // 2. Login Function
    // --------------------------------------------------
    const login = useCallback((apiResponse) => {
        try {
            const token = apiResponse.token || apiResponse.accessToken;
            const userData = apiResponse.user || apiResponse.userData || apiResponse; 
            
            // ⭐️ [แก้ไข 1: แก้บั๊ก Google Login] ⭐️
            // ลบ !userData.name ออกจากการตรวจสอบ
            if (!token || !userData.role) {
                throw new Error("Invalid response data (Missing token or role).");
            }

            // ⭐️ [แก้ไข 2: ใช้ Logic ไอคอน 👤] ⭐️
            // 1. ถ้ามี URL (จาก Google) ก็ใช้
            // 2. ถ้าไม่มี (จาก Email) ให้เก็บเป็น null
            const finalPictureUrl = userData.profilePictureUrl || null;

            // 1. บันทึกข้อมูลที่สำคัญ
            localStorage.setItem('authToken', token);
            localStorage.setItem('userName', userData.name || ''); // เก็บ '' ถ้า name เป็น null
            localStorage.setItem('userRole', userData.role);
            // 🌟 [แก้ไข 3]: เก็บ '' (สตริงว่าง) ลง local storage แทน null
            localStorage.setItem('profilePictureUrl', finalPictureUrl || ''); 

            // 2. ตั้งค่า State (ใน State เราใช้ null ได้)
            setUser({ 
                ...userData, 
                profilePictureUrl: finalPictureUrl, // 👈 (เป็น URL หรือ null)
                name: userData.name, 
                role: userData.role,
                email: userData.email // 💡 (แนะนำ) ควรเก็บ email ไว้ใน state ด้วย
            });

        } catch (error) {
            console.error("Failed to process login", error);
            logout(); 
        }
    }, [logout]);
    
    // --------------------------------------------------
    // 3. Update User Function (สำหรับ ProfileEditor) 🌟 [FIX]
    // --------------------------------------------------
    const updateUser = useCallback((updatedData) => {
        // 💡 เราต้องใช้ setUser(callback) แทนเพื่อเข้าถึง State ล่าสุด
        setUser(prevUser => {
            // 1. คำนวณชื่อใหม่
            const newName = updatedData.firstName && updatedData.lastName 
                            ? `${updatedData.firstName} ${updatedData.lastName}`.trim() 
                            : prevUser.name;
            // 2. ใช้ URL ใหม่ หรือ URL เดิม
            const newPicUrl = updatedData.profilePictureUrl || prevUser.profilePictureUrl; 
            
            // 3. อัปเดต Local Storage
            localStorage.setItem('profilePictureUrl', newPicUrl || '');
            localStorage.setItem('userName', newName || '');
            
            // 4. คืนค่า State ใหม่
            return ({
                ...prevUser,
                ...updatedData,
                name: newName,
                profilePictureUrl: newPicUrl,
            });
        });

    }, []); // 💡 ไม่ต้องมี dependency เพราะใช้ setUser(callback)

    // --------------------------------------------------
    // 4. Initial Load
    // --------------------------------------------------
    useEffect(() => {
        try {
            const token = localStorage.getItem('authToken');
            if (token) {
                const userName = localStorage.getItem('userName');
                const userRole = localStorage.getItem('userRole');
                const profilePictureUrl = localStorage.getItem('profilePictureUrl'); // 👈 จะได้ URL หรือ ""

                // ⭐️ [แก้ไข 4] ⭐️
                // เราเช็คแค่ token กับ role ก็พอ
                if (userRole) { 
                    setUser({ 
                        name: userName, 
                            // 🌟 ถ้าเป็น "" (สตริงว่าง) ให้แปลงกลับเป็น null
                        profilePictureUrl: profilePictureUrl || null, 
                        role: userRole 
                    });
                } else {
                    localStorage.clear();
                    setUser(null);
                }
            } else {
                setUser(null);
            }
        } catch (error) {
            console.error("Failed to load user from storage", error);
            setUser(null);
        } finally {
            setIsLoading(false);
        }
        // 💡 [แก้ไข 5] Dependency ควรเป็น [logout] ไม่ใช่ [login]
  }, [logout]);

    // 5. Value Object ที่ส่งให้ Context
    const value = useMemo(() => ({
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        updateUser 
    }), [user, isLoading, login, logout, updateUser]); 

    return (
        <AuthContext.Provider value={value}>
            {!isLoading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    return useContext(AuthContext);
};
