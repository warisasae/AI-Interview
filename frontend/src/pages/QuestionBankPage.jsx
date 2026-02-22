import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import { apiCall } from '../services/apiService';
// 1. Import ไอคอนสำหรับ Pagination
import { 
    Loader2, Zap, ArrowLeft, Info, Cpu, Feather, TrendingUp, Lightbulb, 
    ChevronLeft, ChevronRight 
} from 'lucide-react'; 

// --- Constants: BASE_STYLE_MAP ---
const BASE_STYLE_MAP = { 
    technical: { 
        label: 'Technical', 
        iconColor: 'text-indigo-600', 
        borderColor: 'border-indigo-300', 
        lightBg: 'bg-indigo-50', 
        activeBg: 'bg-indigo-600', 
        activeTextColor: 'text-white',
        icon: Cpu 
    },
    behavioral: { 
        label: 'Behavioral', 
        iconColor: 'text-green-600', 
        borderColor: 'border-green-300', 
        lightBg: 'bg-green-50', 
        activeBg: 'bg-green-600', 
        activeTextColor: 'text-white',
        icon: Feather 
    },
    situational: { 
        label: 'Situational', 
        iconColor: 'text-orange-600', 
        borderColor: 'border-orange-300', 
        lightBg: 'bg-orange-50', 
        activeBg: 'bg-orange-600', 
        activeTextColor: 'text-white',
        icon: Zap 
    },
    'culturalfit': { 
        label: 'Cultural Fit', 
        iconColor: 'text-pink-600', 
        borderColor: 'border-pink-300', 
        lightBg: 'bg-pink-50', 
        activeBg: 'bg-pink-600', 
        activeTextColor: 'text-white',
        icon: TrendingUp
    },
    background: { 
        label: 'Background', 
        iconColor: 'text-blue-600', 
        borderColor: 'border-blue-300', 
        lightBg: 'bg-blue-50', 
        activeBg: 'bg-blue-600', 
        activeTextColor: 'text-white',
        icon: Info 
    },
    conceptual: { 
        label: 'Conceptual', 
        iconColor: 'text-purple-600', 
        borderColor: 'border-purple-300', 
        lightBg: 'bg-purple-50', 
        activeBg: 'bg-purple-600', 
        activeTextColor: 'text-white',
        icon: Lightbulb
    },
    'ทั่วไป': { 
        label: 'ทั่วไป', 
        iconColor: 'text-gray-600', 
        borderColor: 'border-gray-300', 
        lightBg: 'bg-gray-100', 
        activeBg: 'bg-gray-600', 
        activeTextColor: 'text-white',
        icon: Lightbulb
    },
    'ทั้งหมด': { 
        label: 'ทั้งหมด', 
        iconColor: 'text-purple-600', 
        borderColor: 'border-purple-300', 
        lightBg: 'bg-purple-50', 
        activeBg: 'bg-purple-600', 
        activeTextColor: 'text-white',
        icon: Lightbulb
    },       
};

// --- STYLE_MAP สำหรับ Key Aliases ---
const STYLE_MAP = {
    ...BASE_STYLE_MAP,
    cultural: { ...BASE_STYLE_MAP['culturalfit'] },
    motivation: { ...BASE_STYLE_MAP['culturalfit'] },
    resume: { ...BASE_STYLE_MAP['background'] },
    background: { ...BASE_STYLE_MAP['background'] },
};

// --- Helper Function: getQuestionTypeStyle ---
const getQuestionTypeStyle = (type) => {
    if (type === 'ทั้งหมด') {
        return STYLE_MAP['ทั้งหมด'];
    }
    const typeKey = type ? type.toLowerCase().replace(/[^a-z]/g, '').trim() : 'ทั่วไป';
    if (STYLE_MAP[typeKey]) {
        return STYLE_MAP[typeKey];
    }
    const matchedKey = Object.keys(BASE_STYLE_MAP).find(key => typeKey.includes(key));
    if (matchedKey && STYLE_MAP[matchedKey]) {
        return STYLE_MAP[matchedKey];
    }
    return STYLE_MAP['ทั่วไป'];
};

// --- Sub-Component: QuestionCard ---
const QuestionCard = ({ question, onStartInterview }) => {
    const { 
        label: typeLabel, 
        iconColor, 
        lightBg, 
        icon: TagIcon 
    } = getQuestionTypeStyle(question.type);

    return (
        <div 
            className="bg-white rounded-xl shadow-lg border border-gray-200 
                       flex flex-col justify-between p-6 
                       transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer"
            onClick={() => onStartInterview(question.id)} 
            role="button" 
            tabIndex={0} 
            onKeyDown={(e) => { 
                if (e.key === 'Enter' || e.key === ' ') {
                    onStartInterview(question.id);
                }
            }}
        >
            <div>
                <span className={`inline-flex items-center text-sm font-semibold py-1 px-3 rounded-full mb-4 ${lightBg} ${iconColor}`}>
                    {TagIcon && <TagIcon className="w-4 h-4 mr-1.5" />}
                    {typeLabel}
                </span>
            </div>
            
            <p className="text-gray-800 font-semibold text-lg flex-grow">
                {question.content}
            </p>
        </div>
    );
};

// --- Sub-Component: Pagination ---
const Pagination = ({ currentPage, totalPages, onPageChange }) => {
    const getPageNumbers = () => {
        const pages = [];
        const maxPagesToShow = 5;
        const half = Math.floor(maxPagesToShow / 2);

        let start = Math.max(1, currentPage - half);
        let end = Math.min(totalPages, currentPage + half);

        if (currentPage - half < 1) {
            end = Math.min(totalPages, maxPagesToShow);
        }
        if (currentPage + half > totalPages) {
            start = Math.max(1, totalPages - maxPagesToShow + 1);
        }

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }
        return pages;
    };

    if (totalPages <= 1) return null;

    return (
        <nav className="flex items-center justify-center space-x-2 mt-10">
            <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-full transition-colors duration-200
                           disabled:opacity-50 disabled:cursor-not-allowed
                           hover:bg-purple-100 text-purple-600"
            >
                <ChevronLeft className="w-5 h-5" />
            </button>
            
            {getPageNumbers().map(page => (
                <button
                    key={page}
                    onClick={() => onPageChange(page)}
                    className={`w-10 h-10 rounded-full font-semibold text-sm transition-all duration-200
                                ${currentPage === page 
                                    ? 'bg-purple-600 text-white shadow-md' 
                                    : 'text-gray-600 hover:bg-purple-100 hover:text-purple-600'
                                }`}
                >
                    {page}
                </button>
            ))}

            <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 rounded-full transition-colors duration-200
                           disabled:opacity-50 disabled:cursor-not-allowed
                           hover:bg-purple-100 text-purple-600"
            >
                <ChevronRight className="w-5 h-5" />
            </button>
        </nav>
    );
};


// -----------------------------------------------------------
// --- Main Component: QuestionBankPage ---
// -----------------------------------------------------------
const QuestionBankPage = () => {
    const { role } = useParams();
    const navigate = useNavigate();
    const [allQuestionsFlat, setAllQuestionsFlat] = useState([]); 
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeType, setActiveType] = useState('ทั้งหมด'); 

    // State สำหรับ Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10; // 10 รายการต่อหน้า

    // useEffect (ดึงข้อมูล)
    useEffect(() => {
        const fetchQuestions = async () => {
            setLoading(true);
            setError(null);
            try {
                const groupedData = await apiCall({ url: `/api/questions/bank/${role}`, method: 'GET' });
                
                let flatList = [];
                Object.values(groupedData).forEach(qs => {
                    flatList = flatList.concat(qs);
                });

                setAllQuestionsFlat(flatList); 
            } catch (err) {
                setError(err.message || 'ไม่สามารถโหลดคลังคำถามได้ กรุณาลองใหม่อีกครั้ง');
            } finally {
                setLoading(false);
            }
        };

        if (role) {
            fetchQuestions();
        }
    }, [role]);

    // useMemo (คำนวณประเภทคำถาม)
    const { allTypes, totalByType, totalQuestionCount } = useMemo(() => {
        let typeCounts = {};

        allQuestionsFlat.forEach(q => {
            typeCounts[q.type] = (typeCounts[q.type] || 0) + 1;
        });

        const otherTypesSorted = Object.keys(typeCounts).sort();
        const types = ['ทั้งหมด', ...otherTypesSorted];
        
        const count = allQuestionsFlat.length;

        return { 
            allTypes: types, 
            totalByType: typeCounts,
            totalQuestionCount: count
        };
    }, [allQuestionsFlat]);


    // --- Logic การแบ่งหน้า ---
    
    // 1. กรองคำถามตามประเภท (Filter)
    const filteredQuestions = useMemo(() => {
        return allQuestionsFlat.filter(q => 
            activeType === 'ทั้งหมด' || q.type === activeType
        );
    }, [allQuestionsFlat, activeType]);

    // 2. คำนวณจำนวนหน้าทั้งหมด
    const totalPages = Math.ceil(filteredQuestions.length / itemsPerPage);

    // 3. กรองคำถามเฉพาะสำหรับหน้าปัจจุบัน (Paginate)
    const currentQuestions = useMemo(() => {
        const end = currentPage * itemsPerPage;
        const start = end - itemsPerPage;
        return filteredQuestions.slice(start, end);
    }, [filteredQuestions, currentPage, itemsPerPage]);
    
    // --- Handlers ---
    
    const handleStartInterview = (questionId) => {
        navigate(`/interview/single-question/${questionId}`); 
    };

    const handleTypeChange = (type) => {
        setActiveType(type);
        setCurrentPage(1); // รีเซ็ตกลับไปหน้า 1 เมื่อเปลี่ยน Filter
    };

    const handlePageChange = (page) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);
        }
    };
    
    // --- Render States (Loading / Error) ---
    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex justify-center items-center">
                <AppHeader type="simple" />
                <Loader2 className="w-10 h-10 animate-spin text-purple-600" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-50">
                <AppHeader type="simple" />
                <div className="text-center p-10 text-red-600">{error}</div>
            </div>
        );
    }

    const roleTitle = decodeURIComponent(role);
    
    // --- Render UI (Main) ---
    return (
        <div className="min-h-screen bg-purple-50">
            <AppHeader type="simple" />
            <div className="container mx-auto p-6 max-w-5xl">
                
                {/* --- Header Section --- */}
                <div className="mb-10">
                    <button 
                        onClick={() => navigate(-1)} 
                        className="group flex items-center text-sm font-medium text-purple-600 hover:text-purple-800 transition-colors mb-4"
                    >
                        <ArrowLeft className="w-4 h-4 mr-1.5 transition-transform group-hover:-translate-x-1" />
                        ย้อนกลับ
                    </button>
                    
                    <h1 className="text-center text-4xl font-bold text-purple-800 mb-3">
                        คลังคำถาม
                    </h1>
                    
                    <p className="text-center text-lg text-purple-800 max-w-2xl mx-auto">
                        {/* 💡 (แก้ไข) ซ่อน roleTitle ที่ซ้ำซ้อนออก เหลือแค่คำอธิบาย */}
                        เลือกประเภทคำถามที่ต้องการฝึกซ้อม และเตรียมตัวให้พร้อมสำหรับสัมภาษณ์!
                    </p>
                </div>

                {/* --- Type Filter Section --- */}
                <div className=" mb-10 overflow-x-auto whitespace-nowrap">
                    {allTypes.map(type => {
                        const count = type === 'ทั้งหมด' ? totalQuestionCount : totalByType[type];
                        const isActive = activeType === type;
                        
                        const { lightBg, iconColor, label: typeLabel, activeBg, activeTextColor } = getQuestionTypeStyle(type); 
                        
                        const displayLabel = type === 'ทั้งหมด' ? type : typeLabel;

                        const buttonClasses = isActive 
                            ? `${activeBg} ${activeTextColor} shadow-lg scale-105` 
                            : `${lightBg} ${iconColor} shadow-sm hover:shadow-md hover:brightness-105`;
                            
                        return (
                            <button
                                key={type}
                                onClick={() => handleTypeChange(type)}
                                // 💡 (แก้ไข) เพิ่ม mb-2 ที่ปุ่ม (แก้บั๊กกล่องครอบ)
                                className={`inline-flex items-center text-sm font-semibold py-2 px-4 rounded-full mr-3 mb-2
                                            transition-all duration-300 ${buttonClasses}`}
                            >
                                <span>{displayLabel} ({count})</span>
                            </button>
                        );
                    })}
                </div>

                {/* --- Question Grid Section (พร้อมบั๊กฟิกซ์) --- */}
                {totalQuestionCount === 0 ? (
                    // 1. ถ้าไม่มีคำถามในตำแหน่งนี้ "เลย"
                    <div className="text-center p-20 bg-white rounded-xl shadow-lg border border-gray-200">
                        <p className="text-gray-500 text-lg">ไม่พบคำถามสำหรับตำแหน่งนี้</p>
                    </div>

                ) : filteredQuestions.length === 0 ? (
                    // 2. ถ้ามีคำถาม แต่ "Filter ที่เลือก" ไม่มีข้อมูล
                    <div className="text-center p-20 bg-white rounded-xl shadow-lg border border-gray-200">
                        <p className="text-gray-500 text-lg">ไม่พบคำถามที่ตรงกับประเภทที่เลือก</p>
                        <p className="text-gray-400 text-sm mt-1">ลองเลือกประเภท "ทั้งหมด"</p>
                    </div>

                ) : (
                    // 3. ถ้ามีคำถาม และ Filter นี้มีข้อมูล (แสดง Grid + Pagination)
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* map จาก currentQuestions */}
                            {currentQuestions.map(q => (
                                <QuestionCard 
                                    key={q.id} 
                                    question={q} 
                                    onStartInterview={handleStartInterview} 
                                />
                            ))}
                        </div>

                        {/* แสดง Pagination Controls */}
                        <Pagination 
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={handlePageChange}
                        />
                    </>
                )}
            </div>
        </div>
    );
};

export default QuestionBankPage;
