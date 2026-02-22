import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { getFirstQuestion, sendAnswer } from '../services/interviewService';
// 🎯 อัปเดต: Import ไอคอนทั้งหมดที่ใช้ร่วมกัน
import { Info, Lightbulb, ArrowLeft, ArrowRight, CheckCircle2, Briefcase, LogOut, Cpu, Feather, Zap, TrendingUp } from 'lucide-react';
import AppHeader from '../components/AppHeader';

// --- Components ---
const BackButton = ({ target, title }) => (
    <Link to={target} className="flex items-center text-lg font-medium text-gray-800 hover:text-black transition-colors">
        <ArrowLeft className="w-5 h-5 mr-3" />
        {title}
    </Link>
);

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

// --- Constants & Helpers ---
const MAX_TIME_SECONDS = 5 * 60;
const MAX_QUESTIONS = 5;

const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

// -----------------------------------------------------------
// 🎯 [ใหม่] Global Constants: ใช้ Style Map เดียวกับ QuestionBankPage
// -----------------------------------------------------------
const BASE_STYLE_MAP = {
    'technical': {
        label: 'เชิงเทคนิค', cardBg: 'bg-indigo-50', iconColor: 'text-indigo-600', borderColor: 'border-indigo-300', lightBg: 'bg-indigo-100', icon: Cpu
    },
    'behavioral': {
        label: 'เชิงพฤติกรรม', cardBg: 'bg-green-50', iconColor: 'text-green-600', borderColor: 'border-green-300', lightBg: 'bg-green-100', icon: Feather
    },
    'situational': {
        label: 'เชิงสถานการณ์', cardBg: 'bg-orange-50', iconColor: 'text-orange-600', borderColor: 'border-orange-300', lightBg: 'bg-orange-100', icon: Zap
    },
    'culturalfitmotivation': {
        label: 'วัฒนธรรม/แรงจูงใจ', cardBg: 'bg-pink-50', iconColor: 'text-pink-600', borderColor: 'border-pink-300', lightBg: 'bg-pink-100', icon: TrendingUp
    },
    'resumebackground': {
        label: 'ประวัติ/ประสบการณ์', cardBg: 'bg-blue-50', iconColor: 'text-blue-600', borderColor: 'border-blue-300', lightBg: 'bg-blue-100', icon: Info
    },
    'knowledge': { // ใช้ knowledge เป็น default fallback สำหรับหน้า Interview
        label: 'ความรู้และแนวคิด', cardBg: 'bg-gray-50', iconColor: 'text-blue-700', borderColor: 'border-blue-300', lightBg: 'bg-blue-100', icon: Lightbulb
    },
    'ทั่วไป': {
        label: 'ทั่วไป', cardBg: 'bg-gray-50', iconColor: 'text-gray-600', borderColor: 'border-gray-300', lightBg: 'bg-gray-100', icon: Lightbulb
    },
};

const STYLE_MAP = {
    ...BASE_STYLE_MAP,
    'cultural': { ...BASE_STYLE_MAP['culturalfitmotivation'] },
    'motivation': { ...BASE_STYLE_MAP['culturalfitmotivation'] },
    'resume': { ...BASE_STYLE_MAP['resumebackground'] },
    'background': { ...BASE_STYLE_MAP['resumebackground'] },
};

// 🎯 [แทนที่] getCategoryStyle ด้วย getQuestionTypeStyle ที่ใช้ Map ใหม่
const getQuestionTypeStyle = (type) => {
    // 1. Clean Key
    const typeKey = type ? type.toLowerCase().replace(/[^a-z]/g, '').trim() : 'knowledge';

    // 1. ค้นหาแบบตรงตัว
    if (STYLE_MAP[typeKey]) {
        return STYLE_MAP[typeKey];
    }

    // 2. ค้นหาแบบ 'includes' สำหรับชื่อ Type ที่ยาว
    const matchedKey = Object.keys(BASE_STYLE_MAP).find(key => typeKey.includes(key));

    if (matchedKey && STYLE_MAP[matchedKey]) {
        return STYLE_MAP[matchedKey];
    }

    // 3. Fallback เสมอ
    return STYLE_MAP['knowledge'];
};


const InterviewPage = () => {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const { jobTitle: stateJobTitle } = location.state || {};

    // --- State Management ---
    const [answer, setAnswer] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [jobTitle, setJobTitle] = useState(stateJobTitle || 'ตำแหน่งงานที่เลือก');
    const [currentQuestion, setCurrentQuestion] = useState({
        id: null,
        content: 'กำลังโหลดคำถาม...', number: 0, type: 'knowledge', // ใช้อ้างอิง Key ใน Style Map ใหม่
        exampleAnswer: null, 
    });
    const [showHelpers, setShowHelpers] = useState(false);
    const [timeRemaining, setTimeRemaining] = useState(MAX_TIME_SECONDS);
    const timerRef = useRef(null);
    const [activeTab, setActiveTab] = useState('examples');
    const [openAccordion, setOpenAccordion] = useState(null);

    const answerRef = useRef(answer);
    useEffect(() => {
        answerRef.current = answer;
    }, [answer]);

    const handleAccordionToggle = (accordionId) => {
        setOpenAccordion(openAccordion === accordionId ? null : accordionId);
    };

    // --- Data Fetching Effect (โหลดคำถามแรก) ---
    useEffect(() => {
        if (!sessionId) return;

        const fetchQuestion = async () => {
            setIsLoading(true);
            try {
                const response = await getFirstQuestion(sessionId);

                const questionData = {
                    id: response.questionId,
                    content: response.question,
                    number: response.questionNumber,
                    type: response.questionType || 'knowledge',
                    exampleAnswer: response.exampleAnswer || null,
                };

                setJobTitle(response.jobTitle || stateJobTitle || 'ตำแหน่งงานที่เลือก');
                setCurrentQuestion(questionData);
                setError(null);
                setTimeRemaining(MAX_TIME_SECONDS);

                // 🎯 ซ่อนตัวช่วยและยุบ Accordion เมื่อโหลดคำถามแรก
                setShowHelpers(false);
                setOpenAccordion(null);
                // -------------------------------------------------------------
            } catch (err) {
                setError(err.message || 'เกิดข้อผิดพลาดในการโหลดคำถามแรก');
            } finally {
                setIsLoading(false);
            }
        };
        fetchQuestion();
    }, [sessionId, stateJobTitle]);

    // --- Answer Submission Logic ---
    const handleSendAnswer = useCallback(async ({ isTimeUp = false } = {}) => {
        if (isLoading) return;

        // 🎯 การปรับปรุง: ถ้าเวลาหมด (isTimeUp = true) ให้ข้ามการตรวจสอบ answer.trim() 
        // แต่ใช้ answer.current เป็นคำตอบ (ซึ่งอาจเป็นสตริงว่าง)
        if (!isTimeUp && !answerRef.current.trim()) {
            return; // ป้องกันการส่งคำตอบเปล่าเมื่อยังไม่หมดเวลา
        }

        const questionIdToSend = currentQuestion.id;
        const questionNum = currentQuestion.number;

        // 🎯 การปรับปรุง: กำหนดให้คำตอบเป็นสตริงว่างถ้าไม่มีการพิมพ์อะไรเลย และเวลาหมด 
        // (ปกติ answerRef.current ก็จะเป็นสตริงว่างอยู่แล้วถ้าไม่มีการพิมพ์ แต่การตรวจสอบนี้เพื่อให้แน่ใจ)
        const answerToSend = answerRef.current || '';

        if (!questionIdToSend) {
            setError('ไม่สามารถส่งคำตอบได้: ข้อมูล ID คำถามหายไป');
            return;
        }

        // 1. ตรวจสอบว่าเป็นคำถามข้อสุดท้ายหรือไม่
        if (questionNum === MAX_QUESTIONS) {

            // นำทางไปยัง Analyzing Page ทันที
            navigate(`/interview/${sessionId}/analyzing`);

            // ส่งคำตอบสุดท้ายไปให้ Server ประมวลผลเบื้องหลัง
            // ใช้ answerToSend (ซึ่งอาจเป็น '' หากหมดเวลาและไม่ได้ตอบ)
            sendAnswer(sessionId, questionIdToSend, answerToSend)
                .catch(err => {
                    console.error("Error sending final answer (background):", err);
                });

            return;
        }

        // 2. Logic มาตรฐานสำหรับคำถามก่อนสุดท้าย
        setIsLoading(true);
        setAnswer('');
        setError(null);

        try {
            // ส่งคำตอบปัจจุบัน (ไม่ว่าจะตอบหรือไม่ ถ้าหมดเวลาก็ต้องส่ง)
            const response = await sendAnswer(sessionId, questionIdToSend, answerToSend);

            if (response.isCompleted) {
                navigate(`/interview/${sessionId}/analyzing`);
                return;
            }

            // 🎯 ซ่อนตัวช่วยและยุบ Accordion สำหรับคำถามถัดไป
            setShowHelpers(false);
            setOpenAccordion(null);
            // -------------------------------------------------------------

            // รีเซ็ตสถานะสำหรับคำถามถัดไป
            setTimeRemaining(MAX_TIME_SECONDS);

            const nextQuestionData = {
                id: response.questionId,
                content: response.nextQuestion,
                number: response.questionNumber,
                type: response.questionType || 'knowledge',
                exampleAnswer: response.exampleAnswer || null,
            };
            setCurrentQuestion(nextQuestionData);

        } catch (err) {
            // หากมี error ในการส่งคำตอบ ให้คืนค่าคำตอบที่ผู้ใช้พิมพ์ไว้ (ถ้ามี)
            setAnswer(answerToSend);
            setError(err.message || 'เกิดข้อผิดพลาดในการประมวลผลคำตอบ');
        } finally {
            setIsLoading(false);
        }
    }, [isLoading, currentQuestion.id, currentQuestion.number, sessionId, navigate]);


    // --- Timer Effects ---
    useEffect(() => {
        if (isLoading || timeRemaining <= 0) {
            clearInterval(timerRef.current);
            return;
        }
        timerRef.current = setInterval(() => {
            setTimeRemaining(prevTime => prevTime - 1);
        }, 1000);
        return () => clearInterval(timerRef.current);
    }, [isLoading]);

    // 🎯 การจัดการเมื่อเวลาหมด: เรียก handleSendAnswer โดยตั้งค่า isTimeUp เป็น true
    useEffect(() => {
        if (timeRemaining <= 0 && !isLoading) {
            // เมื่อเวลาหมด (timeRemaining <= 0) และระบบไม่ได้กำลังโหลดอยู่
            // ให้ส่งคำตอบปัจจุบันทันที แม้ว่าจะเป็นคำตอบว่าง
            handleSendAnswer({ isTimeUp: true });
        }
    }, [timeRemaining, isLoading, handleSendAnswer]);

    // --- Render Logic ---
    // 🎯 [ใหม่] เรียกใช้ Style Function ที่ปรับปรุงแล้ว
    const { label: categoryLabel, lightBg: categoryBg, iconColor: categoryIconColor, icon: CategoryIcon } = getQuestionTypeStyle(currentQuestion.type);
    const isLastQuestion = currentQuestion.number === MAX_QUESTIONS;

    return (
        <div className="min-h-screen bg-fuchsia-50 font-sans">
            <AppHeader type="interview" jobTitle={jobTitle} />
            {/* Header Bar ใน Card (แสดงตำแหน่งและเวลา) */}
            <div className="flex justify-between m-5 ">
                <div className="flex items-center text-xl font-medium text-gray-800">
                    <ArrowLeft className="w-6 h-6 mr-3 cursor-pointer" onClick={() => navigate('/category')} />
                    {jobTitle}
                </div>
                <div className={`text-lg font-mono font-bold ${timeRemaining <= 10 ? 'text-red-600 animate-pulse' : 'text-gray-700'}`}>
                    {formatTime(timeRemaining)}
                </div>
            </div>
            <main className="w-full max-w-3xl mx-auto p-6 flex flex-col gap-4 mt-8">

                <div className="bg-white p-8 rounded-2xl shadow-xl relative">


                    <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-3">
                            {/* 🎯 [ปรับปรุง] ใช้ Style และ Icon จาก Style Map ใหม่ */}
                            <span className={`inline-flex items-center px-4 py-2 rounded-lg text-base font-semibold border-none ${categoryBg} ${categoryIconColor}`}>
                                {CategoryIcon && <CategoryIcon className="w-5 h-5 mr-2" />}
                                {categoryLabel}
                            </span>
                            <button
                                onClick={() => setShowHelpers(!showHelpers)}
                                title="แสดง/ซ่อนตัวช่วย"
                                className={`p-2 border-2 rounded-lg transition-colors ${showHelpers ? 'border-purple-400 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}
                            >
                                <Lightbulb className={`w-6 h-6 transition-colors ${showHelpers ? 'text-yellow-500' : 'text-purple-500'}`} />
                            </button>
                        </div>
                        <span className="text-lg font-semibold text-slate-500 pt-2">
                            {currentQuestion.number}/{MAX_QUESTIONS}
                        </span>
                    </div>

                    <h2 className="text-2xl font-semibold text-gray-800 leading-relaxed">
                        {isLoading ? 'กำลังโหลดคำถาม...' : error ? `เกิดข้อผิดพลาด: ${error}` : currentQuestion.content}
                    </h2>

                    <div className="border-b-2 border-gray-200 my-6"></div>

                    <div className="relative flex flex-col">
                        <textarea
                            value={answer}
                            onChange={(e) => setAnswer(e.target.value)}
                            placeholder="พิมพ์คำตอบของคุณที่นี่..."
                            rows="5"
                            className="w-full p-4 bg-gray-50 border-2 border-gray-200 rounded-lg resize-none focus:outline-none focus:border-purple-300 focus:ring-1 focus:ring-purple-300 text-slate-700 text-lg placeholder-gray-400 transition-colors"
                            // 🎯 ปิดการใช้งานเมื่อโหลด หรือเมื่อเวลาหมด
                            disabled={isLoading || timeRemaining <= 0}
                        />
                        <div className="flex justify-end mt-4">
                            {isLastQuestion ? (
                                <button
                                    onClick={() => handleSendAnswer({ isTimeUp: false })}
                                    disabled={!answer.trim() || isLoading || timeRemaining <= 0}
                                    className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-semibold rounded-lg shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                                >
                                    ส่งคำตอบและดูผลลัพธ์
                                    <CheckCircle2 className="w-5 h-5 ml-2 -mr-1" />
                                </button>
                            ) : (
                                <button
                                    onClick={() => handleSendAnswer({ isTimeUp: false })}
                                    disabled={!answer.trim() || isLoading || timeRemaining <= 0}
                                    title="คำถามถัดไป"
                                    className="p-3 border-2 rounded-lg transition-colors disabled:border-gray-200 disabled:text-gray-300 disabled:cursor-not-allowed text-purple-600 border-purple-300 hover:border-purple-400 hover:bg-purple-50"
                                >
                                    <ArrowRight className="w-6 h-6" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* --- Collapsible Helper Section (No changes) --- */}
                {showHelpers && (
                    <div className="w-full bg-white p-6 rounded-2xl shadow-sm animate-fade-in">
                        <div className="flex items-center gap-3 border-b border-gray-200 pb-4">
                            <button onClick={() => setActiveTab('examples')} className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-colors ${activeTab === 'examples' ? 'bg-purple-100 text-purple-700' : 'text-gray-500 hover:bg-gray-100'}`}>
                                <CheckCircle2 className="w-5 h-5 mr-2" />
                                ตัวอย่างคำตอบ
                            </button>
                        </div>
                        <div className="mt-4">
                            {activeTab === 'examples' && currentQuestion.exampleAnswer && (
                                <div>
                                    {currentQuestion.exampleAnswer.short && (
                                        <AccordionItem title="ตัวอย่างคำตอบแบบกระชับและน่าประทับใจ" icon={<CheckCircle2 className="w-5 h-5 mr-3 text-green-500" />} isOpen={openAccordion === 'example-short'} onToggle={() => handleAccordionToggle('example-short')}>
                                            {currentQuestion.exampleAnswer.short}
                                        </AccordionItem>
                                    )}
                                    {currentQuestion.exampleAnswer.long && (
                                        <AccordionItem title="ตัวอย่างคำตอบแบบแสดงความสามารถ" icon={<CheckCircle2 className="w-5 h-5 mr-3 text-green-500" />} isOpen={openAccordion === 'example-long'} onToggle={() => handleAccordionToggle('example-long')}>
                                            {currentQuestion.exampleAnswer.long}
                                        </AccordionItem>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default InterviewPage;