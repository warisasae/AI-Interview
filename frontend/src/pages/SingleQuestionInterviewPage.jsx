import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import { apiCall } from '../services/apiService';
import {
    Loader2, ArrowLeft, CheckCircle2,
    Info, Lightbulb, Briefcase, Cpu, Feather, Zap, TrendingUp, ArrowRight
} from 'lucide-react';

// -----------------------------------------------------------
// --- Components & Constants ---
// -----------------------------------------------------------

const AccordionItem = ({ title, icon, children, isOpen, onToggle }) => (
    <div className="border-b border-gray-200 last:border-b-0">
        <button onClick={onToggle} className="w-full text-left py-4 px-2 flex justify-between items-center text-gray-700 font-medium hover:bg-gray-50">
            <span className="flex items-center">{icon}{title}</span>
            <ArrowRight className={`w-5 h-5 text-gray-500 transition-transform ${isOpen ? 'transform rotate-90' : ''}`} />
        </button>
        {isOpen && (
            <div className="pb-4 px-2 text-gray-600 text-sm whitespace-pre-wrap">
                {children}
            </div>
        )}
    </div>
);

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
};

const getQuestionTypeStyle = (type) => {
    const typeKey = type ? type.toLowerCase().replace(/[^a-z]/g, '').trim() : 'knowledge';

    if (STYLE_MAP[typeKey]) {
        return STYLE_MAP[typeKey];
    }

    const matchedKey = Object.keys(BASE_STYLE_MAP).find(key => typeKey.includes(key));

    if (matchedKey && STYLE_MAP[matchedKey]) {
        return STYLE_MAP[matchedKey];
    }

    return STYLE_MAP['knowledge'];
};


const SingleQuestionInterviewPage = () => {
    const { questionId } = useParams();
    const navigate = useNavigate();

    const [question, setQuestion] = useState(null);
    const [answer, setAnswer] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    // 🎯 แก้ไข: ซ่อนตัวช่วยตอบคำถามเมื่อโหลดหน้า
    const [showHelpers, setShowHelpers] = useState(false); 

    const [activeTab, setActiveTab] = useState('examples');
    const [openAccordion, setOpenAccordion] = useState(null);

    const handleAccordionToggle = (accordionId) => {
        setOpenAccordion(openAccordion === accordionId ? null : accordionId);
    };


    // 1. โหลดคำถามเดียวเมื่อ Component ถูกโหลด
    useEffect(() => {
        const fetchQuestion = async () => {
            if (!questionId) return;

            setIsLoading(true);
            try {
                // ต้องแน่ใจว่า apiCall ถูก implement ใน ../services/apiService
                const response = await apiCall({ 
                    url: `/api/questions/item/${questionId}`,
                    method: 'GET'
                });

                // Logic JSON.parse() เพื่อรองรับข้อมูลที่มาจาก DB ในรูปแบบ String
                let parsedExampleAnswer = null;
try {
    parsedExampleAnswer = typeof response.exampleAnswer === 'string' ? JSON.parse(response.exampleAnswer) : response.exampleAnswer;
} catch (e) {
    console.error("Failed to parse exampleAnswer:", e);
}
                
                setQuestion({
                    id: response.id || questionId,
                    content: response.content || response.question,
                    type: response.type || response.questionType || 'ทั่วไป',
                    exampleAnswer: parsedExampleAnswer || null, 
                    roleTitle: response.roleTitle || response.role || 'คลังคำถาม'
                });
                setError(null);
            } catch (err) {
                setError(`ไม่สามารถโหลดคำถามได้: ${err.message}. โปรดตรวจสอบ API Endpoint และข้อมูลในฐานข้อมูล`);
                console.error("Fetch Error:", err);
            } finally {
                setIsLoading(false);
                // 🎯 FIX: ซ่อนตัวช่วยและยุบ Accordion อีกครั้งเมื่อโหลดเสร็จ (เผื่อมีสถานะค้าง)
                setShowHelpers(false);
                setOpenAccordion(null); 
            }
        };
        fetchQuestion();
    }, [questionId]);


    // 2. Logic การส่งคำตอบและนำทางไปหน้าวิเคราะห์
    const handleSubmit = useCallback(async () => {
        if (isSubmitting || !answer.trim()) return;

        setIsSubmitting(true);
        setError(null);

        try {
            // ต้องแน่ใจว่า apiCall ถูก implement ใน ../services/apiService
            const result = await apiCall({
                url: `/api/analysis/single-question/${questionId}`,
                method: 'POST',
                data: { answer: answer }
            });

            const analysisId = result.analysisId;

            // 🎯 [แก้ไข] นำทางไปยัง Analyzing Page ด้วย Route ที่ถูกต้อง
            navigate(`/analysis-result/${analysisId}`);

        } catch (err) {
            setError(err.message || 'เกิดข้อผิดพลาดในการวิเคราะห์และบันทึกคำตอบ');
        } finally {
            setIsSubmitting(false);
        }
    }, [answer, questionId, navigate, isSubmitting]);


    // 3. Render Logic
    if (isLoading || !question) {
        return <div className="min-h-screen flex justify-center items-center"><Loader2 className="w-10 h-10 animate-spin text-purple-600" /></div>;
    }

    const {
        label: categoryLabel,
        lightBg: categoryBg,
        iconColor: categoryIconColor,
        icon: CategoryIcon
    } = getQuestionTypeStyle(question.type);


    return (
        <div className="min-h-screen bg-fuchsia-50 font-sans">
            <AppHeader type="simple" />

            {/* Header Bar ด้านบน Card */}
            <div className="flex justify-between m-5 ">
                <div className="flex items-center text-xl font-medium text-gray-800">
                    <ArrowLeft
                        className="w-6 h-6 mr-3 cursor-pointer"
                        onClick={() => navigate(-1)}
                    />
                    {question.roleTitle || 'คลังคำถาม'}
                </div>
            </div>

            {/* Main Content Card */}
            <main className="w-full max-w-3xl mx-auto p-6 flex flex-col gap-4 mt-8">

                <div className="bg-white p-8 rounded-2xl shadow-xl relative">

                    {/* ประเภทคำถาม / ปุ่ม Lightbulb */}
                    <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-3">
                            <span className={`inline-flex items-center px-4 py-2 rounded-lg text-base font-semibold border-none ${categoryBg} ${categoryIconColor}`}>
                                {CategoryIcon && <CategoryIcon className="w-5 h-5 mr-2" />}
                                {categoryLabel}
                            </span>

                            <button
                                onClick={() => setShowHelpers(!showHelpers)}
                                title="แสดง/ซ่อนตัวช่วย"
                                // className จะเปลี่ยนไปตาม showHelpers
                                className={`p-2 border-2 rounded-lg transition-colors ${showHelpers ? 'border-purple-400 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}
                            >
                                <Lightbulb className={`w-6 h-6 transition-colors ${showHelpers ? 'text-yellow-500' : 'text-purple-500'}`} />
                            </button>
                        </div>
                    </div>

                    {/* เนื้อหาคำถาม */}
                    <h2 className="text-2xl font-semibold text-gray-800 leading-relaxed">
                        {error ? `เกิดข้อผิดพลาด: ${error}` : question.content}
                    </h2>

                    <div className="border-b-2 border-gray-200 my-6"></div>

                    {/* Textarea และปุ่มส่งคำตอบ */}
                    <div className="relative flex flex-col">
                        <textarea
                            value={answer}
                            onChange={(e) => setAnswer(e.target.value)}
                            placeholder="พิมพ์คำตอบของคุณที่นี่..."
                            rows="7"
                            className="w-full p-4 bg-gray-50 border-2 border-gray-200 rounded-lg resize-none focus:outline-none focus:border-purple-300 focus:ring-1 focus:ring-purple-300 text-slate-700 text-lg placeholder-gray-400 transition-colors"
                            disabled={isSubmitting}
                        />
                        <div className="flex justify-end mt-4">
                            <button
                                onClick={handleSubmit}
                                disabled={!answer.trim() || isSubmitting}
                                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-semibold rounded-lg shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                            >
                                {isSubmitting ? 'กำลังวิเคราะห์...' : 'ส่งคำตอบและวิเคราะห์ผลลัพธ์'}
                                <CheckCircle2 className="w-5 h-5 ml-2 -mr-1" />
                            </button>
                        </div>
                        {/* 🎯 แสดง Error Message หากมี */}
                        {error && <p className="text-red-500 mt-4">{error}</p>}

                    </div>

                </div>

                {/* 🎯 ส่วนนี้จะถูกแสดงเมื่อ showHelpers เป็น true เท่านั้น */}
                {showHelpers && (
                    <div className="w-full bg-white p-6 rounded-2xl shadow-sm animate-fade-in">
                        {/* Tabs Navigation */}
                        <div className="flex items-center gap-3 border-b border-gray-200 pb-4">
                            <button
                                onClick={() => setActiveTab('examples')}
                                className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-colors ${activeTab === 'examples' ? 'bg-purple-100 text-purple-700' : 'text-gray-500 hover:bg-gray-100'}`}
                            >
                                <CheckCircle2 className="w-5 h-5 mr-2" />
                                ตัวอย่างคำตอบ
                            </button>
                        </div>

                        {/* Tabs Content */}
                        <div className="mt-4">
                            {/* Tab 1: ตัวอย่างคำตอบ */}
                            {activeTab === 'examples' && (
                                (question.exampleAnswer && (question.exampleAnswer.short || question.exampleAnswer.long)) ? (
                                    <div>
                                        {question.exampleAnswer.short && (
                                            <AccordionItem title="ตัวอย่างคำตอบแบบกระชับ" icon={<CheckCircle2 className="w-5 h-5 mr-3 text-green-500" />} isOpen={openAccordion === 'example-short'} onToggle={() => handleAccordionToggle('example-short')}>
                                                {question.exampleAnswer.short}
                                            </AccordionItem>
                                        )}
                                        {question.exampleAnswer.long && (
                                            <AccordionItem title="ตัวอย่างคำตอบแบบละเอียด" icon={<CheckCircle2 className="w-5 h-5 mr-3 text-green-500" />} isOpen={openAccordion === 'example-long'} onToggle={() => handleAccordionToggle('example-long')}>
                                                {question.exampleAnswer.long}
                                            </AccordionItem>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-gray-500 p-2">ไม่มีตัวอย่างคำตอบสำหรับคำถามนี้</p>
                                )
                            )}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default SingleQuestionInterviewPage;