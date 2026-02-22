// frontend/src/components/BackButton.jsx

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react'; 

const BackButton = ({ target, title }) => {
    const navigate = useNavigate();

    const handleBack = () => {
        // หากมี target ให้ไปที่ target นั้น หรือย้อนกลับ
        if (target) {
            navigate(target);
        } else {
            navigate(-1); // ย้อนกลับไปหน้าก่อนหน้า
        }
    };

    return (
        <div className="flex items-center text-purple-800">
            <button 
                onClick={handleBack} 
                className="p-2 rounded-full hover:bg-purple-100 transition-colors duration-200 focus:outline-none"
                title="ย้อนกลับ"
            >
                <ChevronLeft className="w-8 h-8" />
            </button>
            <span className="ml-2 text-2xl font-semibold">{title}</span>
        </div>
    );
};

export default BackButton;