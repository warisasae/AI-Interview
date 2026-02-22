import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
// 🔑 ยืนยัน Path: '../services/apiService'
import { apiCall } from '../services/apiService';
// 🎯 [แก้ไข] Import ไอคอนทั้งหมดที่ใช้สำหรับการ Mapping Style
import { ArrowRight, ArrowLeft, Info, Lightbulb, Star, Award, AlertTriangle, ListChecks, PartyPopper, RefreshCw, Cpu, Feather, Zap, TrendingUp } from 'lucide-react';
import AppHeader from '../components/AppHeader';

// -----------------------------------------------------------
// 🎯 [เพิ่ม] Global Constants (คัดลอกมาจาก QuestionBankPage)
// -----------------------------------------------------------

const BASE_STYLE_MAP = {
    'technical': {
        label: 'เชิงเทคนิค', cardBg: 'bg-white', iconColor: 'text-indigo-600', borderColor: 'border-indigo-300', lightBg: 'bg-indigo-100', icon: Cpu
    },
    'behavioral': {
        label: 'เชิงพฤติกรรม', cardBg: 'bg-white', iconColor: 'text-green-600', borderColor: 'border-green-300', lightBg: 'bg-green-100', icon: Feather
    },
    'situational': {
        label: 'เชิงสถานการณ์', cardBg: 'bg-white', iconColor: 'text-orange-600', borderColor: 'border-orange-300', lightBg: 'bg-orange-100', icon: Zap
    },
    'culturalfitmotivation': {
        label: 'วัฒนธรรม/แรงจูงใจ', cardBg: 'bg-white', iconColor: 'text-pink-600', borderColor: 'border-pink-300', lightBg: 'bg-pink-100', icon: TrendingUp
    },
    'resumebackground': {
        label: 'ประวัติ/ประสบการณ์', cardBg: 'bg-white', iconColor: 'text-blue-600', borderColor: 'border-blue-300', lightBg: 'bg-blue-100', icon: Info
    },
    'knowledge': {
        label: 'ความรู้และแนวคิด', cardBg: 'bg-white', iconColor: 'text-blue-700', borderColor: 'border-blue-300', lightBg: 'bg-blue-100', icon: Lightbulb
    },
    'ทั่วไป': {
        label: 'ทั่วไป', cardBg: 'bg-white', iconColor: 'text-gray-600', borderColor: 'border-gray-300', lightBg: 'bg-gray-100', icon: Lightbulb
    },
};

const STYLE_MAP = {
    ...BASE_STYLE_MAP,
    'cultural': { ...BASE_STYLE_MAP['culturalfitmotivation'] },
    'motivation': { ...BASE_STYLE_MAP['culturalfitmotivation'] },
    'resume': { ...BASE_STYLE_MAP['resumebackground'] },
    'background': { ...BASE_STYLE_MAP['resumebackground'] },
    // 🎯 [เพิ่ม] Mapping สำหรับคำที่ใช้ใน SummaryPage
    'เทคนิค': BASE_STYLE_MAP['technical'],
    'พฤติกรรม': BASE_STYLE_MAP['behavioral'],
    'สถานการณ์': BASE_STYLE_MAP['situational'],
};

// -----------------------------------------------------------
// 🎯 [แก้ไข] ใช้ Logic การ Map แบบเต็มรูปแบบแทน switch-case
// -----------------------------------------------------------
const getQuestionTypeStyle = (type) => {
    // พยายามหา key ที่เป็นตัวพิมพ์เล็ก (เช่น 'technical')
    const typeKey = type ? type.toLowerCase().replace(/[^a-z]/g, '').trim() : 'knowledge';

    // หากหาจาก key ที่เป็นตัวอักษรไม่ได้ ให้ลองหาจาก Label ภาษาไทย (เช่น 'เทคนิค')
    const styleFromKey = STYLE_MAP[typeKey];
    if (styleFromKey) {
        return styleFromKey;
    }

    // Fallback: ลองหาจาก Label ภาษาไทยโดยตรง
    const styleFromLabel = Object.values(STYLE_MAP).find(s => s.label === type);
    if (styleFromLabel) {
        return styleFromLabel;
    }

    // Fallback: คืนค่าทั่วไป
    return STYLE_MAP['knowledge'];
};

// --- Component ย่อยสำหรับแสดงคะแนน ---
const ScoreItem = ({ criteria, score, comment }) => {
    const scoreColor = score >= 4 ? 'text-green-500' : score >= 3 ? 'text-yellow-500' : 'text-red-500';
    return (
        <div className="bg-slate-50/50 p-3 rounded-lg text-center shadow-sm border border-slate-200 flex flex-col">
            <p className="font-semibold text-slate-700 text-sm h-10 flex items-center justify-center">{criteria}</p>
            <div className={`font-bold mt-1 ${scoreColor}`}>
                <span className="text-4xl">{score}</span>
                <span className="text-4xl text-slate-400">/5</span>
            </div>
            <p className="text-xs text-slate-500 mt-2 h-12 overflow-hidden">{comment}</p>
        </div>
    );
};

// 🚀 Component สำหรับหน้าแสดงความยินดี 🚀
const CongratulationsScreen = ({ onViewAnalysis, onNewInterview }) => {
    return (
        <div className="min-h-screen bg-purple-50 flex flex-col justify-center items-center p-6 font-sans text-center">
            <div className="max-w-md w-full">
                <div className="text-8xl" role="img" aria-label="party popper">🎉</div>

                <h1 className="text-3xl font-bold text-gray-800 mt-6">
                    ขอแสดงความยินดี!
                </h1>
                <p className="text-lg text-gray-600 mt-2 mb-10">
                    คุณได้ฝึกซ้อมการสัมภาษณ์เสร็จเรียบร้อยแล้ว
                </p>

                <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
                    <button
                        onClick={onViewAnalysis}
                        className="flex items-center justify-center gap-2 w-full sm:w-auto bg-green-100 text-green-800 font-bold py-3 px-8 rounded-lg border-2 border-green-300 hover:bg-green-200 transition-colors duration-200"
                    >
                        <ListChecks className="w-5 h-5" />
                        ดูผลวิเคราะห์
                    </button>

                    <button
                        onClick={onNewInterview}
                        className="flex items-center justify-center gap-2 w-full sm:w-auto bg-blue-100 text-blue-800 font-bold py-3 px-8 rounded-lg border-2 border-blue-300 hover:bg-blue-200 transition-colors duration-200"
                    >
                        <RefreshCw className="w-5 h-5" />
                        สัมภาษณ์ใหม่
                    </button>
                </div>
            </div>
        </div>
    );
};


const SummaryPage = () => {
    const { sessionId, analysisId } = useParams();
    const navigate = useNavigate();

    // --- State ---
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [showCongrats, setShowCongrats] = useState(!analysisId);

    // 🎯 [ใหม่] Logic ในการกำหนด ID และประเภท
    const isSingleQuestion = !!analysisId;
    const targetId = isSingleQuestion ? analysisId : sessionId;

    // ------------------- 1. Logic ดึงข้อมูลสรุป -------------------
   useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
        navigate('/login');
        return;
    }

    let isMounted = true;

    const loadSummary = async () => {
        if (!isMounted || !targetId) {
            return;
        }

        setLoading(true);
        setError(null);

        try {
            let endpoint;

            if (isSingleQuestion) {
                // Endpoint สำหรับ "ข้อเดียว"
                endpoint = `/api/analysis/summary/${targetId}`; 
            } else {
                // Endpoint สำหรับ "หลายข้อ" (Session)
                endpoint = `/api/interview/${targetId}/summary`;
            }

            const result = await apiCall({ url: endpoint, method: 'GET' });

            if (isMounted) {
                
                // 🎯 [Logic ที่แก้ไขแล้ว]
                // ไม่ว่าจะเป็น Single หรือ Multi-Question
                // Backend ของเราจะส่ง { summary: {...} } กลับมาเสมอ
                
                if (result && result.summary) {
                    setSummary(result.summary);
                
                } else {
                    // ถ้าไม่เจอ result.summary = ข้อมูลไม่ถูกต้อง
                    throw new Error('Backend did not return a valid summary object.');
                }
            }
        } catch (err) {
            if (isMounted) {
                console.error("Error loading summary:", err);
                setError(`Error fetching summary data: ${err.message || 'API Call Failed'}. Check Network tab for details.`);
            }
        } finally {
            if (isMounted) {
                setLoading(false);
            }
        }
    };

    loadSummary();

    return () => {
        isMounted = false;
    };
}, [targetId, isSingleQuestion, navigate]);

    // ------------------- 2. Event Handlers -------------------
    const startNewInterview = () => {
        navigate('/category');
    };

    const handleNext = () => {
        if (summary && currentQuestionIndex < summary.questionAnalysis.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
        }
    };

    const handlePrevious = () => {
        if (currentQuestionIndex > 0) {
            setCurrentQuestionIndex(prev => prev - 1);
        }
    };

    // --- Loading State ---
    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex justify-center items-center font-sans">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-500 mx-auto mb-4"></div>
                    <p className="text-xl text-slate-700 font-medium">กำลังโหลดผลวิเคราะห์...</p>
                </div>
            </div>
        );
    }

    // --- Error State ---
    if (error) {
        return (
            <div className="min-h-screen bg-red-50 flex justify-center items-center p-6 font-sans">
                <div className="max-w-md p-6 bg-white rounded-xl shadow-lg text-center border border-red-300">
                    <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-red-700">ข้อผิดพลาดในการโหลดผลสรุป</h1>
                    <p className="text-red-600 mt-2">{error}</p>
                    <button
                        // 🎯 [แก้ไข] เปลี่ยน URL ปลายทางสำหรับ Multi-Question
                        onClick={() => navigate(isSingleQuestion ? `/analysis-result/${targetId}` : `/interview/${targetId}/summary`)}
                        className="mt-6 bg-purple-600 text-white py-2 px-4 rounded-lg shadow-md hover:bg-purple-700 transition"
                    >
                        ลองโหลดใหม่
                    </button>
                </div>
            </div>
        );
    }

    // 🎯 [แก้ไข] เพิ่มการตรวจสอบ summary.questionAnalysis ที่เข้มงวดขึ้น
    if (!summary || !Array.isArray(summary.questionAnalysis) || summary.questionAnalysis.length === 0) {
        // (เราเพิ่ม Error State ไปแล้ว ส่วนนี้อาจจะไม่เห็น แต่เก็บไว้กันเหนียวก็ดี)
        return (
            <div className="min-h-screen bg-red-50 flex justify-center items-center p-6 font-sans">
                <div className="max-w-md p-6 bg-white rounded-xl shadow-lg text-center border border-red-300">
                    <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-red-700">ไม่พบข้อมูล</h1>
                    <p className="text-red-600 mt-2">ไม่พบข้อมูลวิเคราะห์สำหรับ Session นี้ (อาจจะยังประมวลผลไม่เสร็จ หรือข้อมูลเสียหาย)</p>
                    <button
                        onClick={() => navigate(isSingleQuestion ? `/analysis-result/${targetId}` : `/interview/${targetId}/summary`)}
                        className="mt-6 bg-purple-600 text-white py-2 px-4 rounded-lg shadow-md hover:bg-purple-700 transition"
                    >
                        ลองโหลดใหม่
                    </button>
                </div>
            </div>
        );
    }

    // ✨ แสดงหน้าแสดงความยินดีก่อน (เฉพาะ Multi-Question Session)
    if (showCongrats && !isSingleQuestion) {
        return (
            <CongratulationsScreen
                onViewAnalysis={() => setShowCongrats(false)}
                onNewInterview={startNewInterview}
            />
        );
    }

    // 💡 สำหรับ Single Question, totalQuestions จะเป็น 1 เสมอ
    // 🎯 [แก้ไข] เรามั่นใจได้ว่า summary.questionAnalysis[0] จะมีข้อมูลเสมอ
    const currentAnalysis = summary.questionAnalysis[isSingleQuestion ? 0 : currentQuestionIndex];
    const totalQuestions = summary.questionAnalysis.length;
    // 🎯 [แก้ไข] ใช้ getQuestionTypeStyle แทน getCategoryStyle
    const categoryStyle = getQuestionTypeStyle(currentAnalysis.type);
    const CategoryIcon = categoryStyle.icon; // ดึง Icon Component

    // --- ส่วนการแสดงผลวิเคราะห์ ---
    return (
        <div className="min-h-screen bg-purple-50">
            <AppHeader type="simple" />
            <div className="bg-purple-50 min-h-screen p-6 font-sans">
                <div className="container mx-auto p-6 max-w-2xl">
                    <div className="text-center mb-10">
                        <h1 className="text-4xl font-bold text-slate-800 flex items-center justify-center">
                            <ListChecks className="w-10 h-10 mr-3 text-green-500" />
                            ผลวิเคราะห์ {isSingleQuestion ? '' : 'การสัมภาษณ์'}
                        </h1>
                    </div>

                    {/* ------------------- 3. Render การ์ดคำถาม/คำตอบ ------------------- */}
                    <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-200 relative">
                        <div className="flex justify-between items-center mb-3">
                            {/* 🎯 [แก้ไข] ใช้ Style และ Icon จาก getQuestionTypeStyle */}
                            <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold ${categoryStyle.lightBg} ${categoryStyle.iconColor}`}>
                                {CategoryIcon && <CategoryIcon className="w-4 h-4 mr-1.5" />}
                                {categoryStyle.label}
                            </span>

                            {/* 💡 [แก้ไข] ซ่อน Question Counter หากเป็น Single Question */}
                            {!isSingleQuestion && (
                                <span className="text-slate-500 font-semibold text-sm">{currentAnalysis.questionNumber || (currentQuestionIndex + 1)} / {totalQuestions}</span>
                            )}
                        </div>
                        <h3 className="text-lg font-bold mt-2 text-slate-800 leading-snug">{currentAnalysis.questionText}</h3>
                        <div className="mt-4 border-t border-slate-200 pt-4">
                            <p className="text-slate-600 whitespace-pre-wrap">{currentAnalysis.userAnswer}</p>
                        </div>

                        <div className="mt-4 flex justify-between items-center">
                            {/* 💡 [แก้ไข] ซ่อนปุ่ม Next/Previous หากเป็น Single Question */}
                            {!isSingleQuestion && (
                                <>
                                    <button
                                        onClick={handlePrevious}
                                        disabled={currentQuestionIndex === 0}
                                        className="p-2 rounded-lg border border-purple-300 text-purple-500 hover:bg-purple-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        aria-label="Go to previous question analysis"
                                    >
                                        <ArrowLeft className="w-5 h-5" />
                                    </button>
                                    <button
                                        onClick={handleNext}
                                        disabled={currentQuestionIndex === totalQuestions - 1}
                                        className="p-2 rounded-lg border border-purple-300 text-purple-500 hover:bg-purple-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        aria-label="Go to next question analysis"
                                    >
                                        <ArrowRight className="w-5 h-5" />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* ------------------- 4. Render ส่วนคะแนนและคำแนะนำ ------------------- */}
                    <div className="mt-8 bg-white p-6 rounded-xl shadow-lg border border-gray-200">
                        <h4 className="text-xl font-bold text-gray-700 mb-4 text-center">คะแนนการวิเคราะห์</h4>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                            {Array.isArray(currentAnalysis.subScores) && currentAnalysis.subScores.map(score => <ScoreItem key={score.criteria} {...score} />)}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                            <div className="bg-green-50/50 p-4 rounded-lg border border-green-200">
                                <h5 className="font-bold text-green-800">จุดแข็ง</h5>
                                <ul className="list-disc list-inside mt-2 text-sm text-green-700 space-y-1">
                                    {Array.isArray(currentAnalysis.strengths) && currentAnalysis.strengths.map((item, i) => <li key={i}>{item}</li>)}
                                </ul>
                            </div>
                            <div className="bg-yellow-50/50 p-4 rounded-lg border border-yellow-300">
                                <h5 className="font-bold text-yellow-800">จุดที่ควรปรับปรุง</h5>
                                <ul className="list-disc list-inside mt-2 text-sm text-yellow-700 space-y-1">
                                    {Array.isArray(currentAnalysis.improvements) && currentAnalysis.improvements.map((item, i) => <li key={i}>{item}</li>)}
                                </ul>
                            </div>
                        </div>

                        <div className="mt-6 space-y-4">
                            <div className="bg-blue-50/50 p-4 rounded-lg border border-blue-200">
                                <h5 className="font-bold text-blue-800 flex items-center"><Lightbulb className="w-4 h-4 mr-2" /> คำแนะนำจาก AI</h5>
                                <p className="mt-2 text-sm text-blue-700">{currentAnalysis.aiRecommendation}</p>
                            </div>
                            <div className="bg-yellow-50/50 p-4 rounded-lg border border-yellow-300">
                                <h5 className="font-bold text-yellow-800 flex items-center"><Star className="w-4 h-4 mr-2" /> คำตอบที่ดีกว่า</h5>
                                <p className="mt-2 text-sm text-yellow-700">{currentAnalysis.suggestedAnswer}</p>
                            </div>
                        </div>
                    </div>

                    <div className="text-center mt-8">
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SummaryPage;