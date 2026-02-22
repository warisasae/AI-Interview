import React, { useEffect } from 'react'; 
import { useNavigate, Link } from 'react-router-dom';
import { Briefcase, BarChart2, Zap, ArrowRight, MousePointerClick, MessageCircle, ClipboardCheck } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import AOS from 'aos';
import 'aos/dist/aos.css';

// Mock Chat Interface ปรับสวยขึ้น
const MockChatInterface = () => {
    const ChatBubble = ({ text, type }) => (
        <div className={`flex ${type === 'user' ? 'justify-end' : 'justify-start'} mb-3`}>
            <div 
                className={`max-w-xs px-4 py-3 rounded-2xl shadow ${type === 'user' 
                    ? 'bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-br-lg'
                    : 'bg-gray-100 text-gray-800 rounded-bl-lg'}`}
            >
                {text}
            </div>
        </div>
    );

    return (
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
            {/* Chat Header */}
            <div className="bg-gray-50 p-3 border-b border-gray-200">
                <p className="text-sm font-semibold text-gray-700">AI Interviewer</p>
            </div>
            {/* Chat Body */}
            <div className="p-4 h-64 flex flex-col">
                <ChatBubble type="bot" text="สวัสดีครับ! วันนี้เรามาเริ่มกันที่คำถาม 'ช่วยแนะนำตัวเองหน่อยครับ'" />
                <ChatBubble type="user" text="สวัสดีครับ ผมชื่อ..." />
                <ChatBubble type="bot" text="ขอบคุณครับ คำถามต่อไป..." />
                {/* Typing indicator */}
                <div className="flex justify-start mt-auto">
                    <div className="bg-gray-200 rounded-2xl rounded-bl-lg px-4 py-3">
                        <div className="flex space-x-1 items-center h-5">
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const HomePage = () => {
    const navigate = useNavigate();

    useEffect(() => {
        AOS.init({ duration: 800, once: true });
    }, []);

    const FeatureCard = ({ icon: Icon, title, description }) => (
        <div
            data-aos="fade-up"
            className="flex items-start gap-4 p-6 bg-white rounded-2xl shadow-lg transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 cursor-pointer"
        >
            <div className="flex-shrink-0 p-4 rounded-lg bg-gradient-to-br from-purple-100 via-purple-200 to-purple-100">
                <Icon size={32} className="text-purple-600" />
            </div>
            <div>
                <h3 className="text-lg font-bold text-gray-900">{title}</h3>
                <p className="text-gray-600 mt-1 text-sm leading-relaxed">{description}</p>
            </div>
        </div>
    );

    const StepCard = ({ icon: Icon, title, description }) => (
        <div
            data-aos="fade-up"
            className="flex flex-col items-center text-center p-6 bg-white rounded-2xl shadow-md hover:shadow-lg transition-all duration-300"
        >
            <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-100 to-purple-200 text-purple-700 rounded-full mb-4 shadow-lg">
                <Icon className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-gray-800">{title}</h3>
            <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
        </div>
    );

    return (
        <div className="min-h-screen bg-gradient-to-b from-purple-50 via-purple-100 to-purple-50 font-inter antialiased">
            <AppHeader type="home" />

            {/* Hero Section */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-24">
                <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-12">
                    <div className="md:w-1/2 text-center md:text-left">
                        <h1 className="text-4xl md:text-5xl font-bold mb-6 text-purple-800 leading-tight">
                            ฝึกสัมภาษณ์งานกับ AI,<br />
                            มั่นใจก่อนลงสนามจริง
                        </h1>
                        <p className="text-lg md:text-xl text-gray-700 leading-relaxed mb-10">
                            เปลี่ยนความกังวลเป็นการเตรียมพร้อม แพลตฟอร์มของเราช่วยให้คุณ
                            ซ้อมตอบคำถามสัมภาษณ์ตามตำแหน่งงานจริง รับฟีดแบ็กทันที 
                            และพัฒนาความมั่นใจของคุณ
                        </p>
                        <button
                            onClick={() => navigate('/start-landing')}
                            className="group flex items-center justify-center gap-2 mx-auto md:mx-0
                                       px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-500 text-white text-lg font-semibold 
                                       rounded-full shadow-lg transition-all duration-300 
                                       hover:shadow-2xl transform hover:-translate-y-0.5
                                       focus:outline-none focus-visible:ring-4 focus-visible:ring-purple-300"
                        >
                            เริ่มต้นใช้งานเลย
                            <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
                        </button>
                    </div>
                    <div className="md:w-1/2 flex justify-center">
                        <MockChatInterface />
                    </div>
                </div>
            </main>

            {/* How It Works */}
            <section className="py-20">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold text-center mb-16 text-gray-800">
                        เริ่มต้นง่ายๆ ใน 3 ขั้นตอน
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                        <StepCard 
                            icon={MousePointerClick} 
                            title="1. เลือกสายงาน"
                            description="เลือกตำแหน่งและสายงานที่คุณสนใจ เพื่อรับชุดคำถามที่ตรงจุด"
                        />
                        <StepCard 
                            icon={MessageCircle} 
                            title="2. เริ่มสัมภาษณ์"
                            description="พูดคุยโต้ตอบกับ AI ของเราเหมือนการสัมภาษณ์จริง"
                        />
                        <StepCard 
                            icon={ClipboardCheck} 
                            title="3. รับฟีดแบ็ก"
                            description="รับคำแนะนำเพื่อไปปรับปรุง และดูประวัติการสัมภาษณ์ย้อนหลัง"
                        />
                    </div>
                </div>
            </section>

            {/* Feature Section */}
            <section className="py-20 md:py-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold text-center mb-12 text-gray-800">
                        ฟีเจอร์เด่นของเรา
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <FeatureCard 
                            icon={Briefcase} 
                            title="คำถามเจาะลึกตามสายงาน"
                            description="มีตำแหน่งหลากหลาย แยกตามสายงานและประเภทตำแหน่ง เช่น Developer, Marketing, Data Analyst"
                        />
                        <FeatureCard 
                            icon={Zap} 
                            title="วิเคราะห์คำตอบด้วย AI"
                            description="ประเมินการตอบคำถามของคุณแบบเรียลไทม์ พร้อมคำแนะนำที่ช่วยให้คุณพัฒนาได้อย่างตรงจุด"
                        />
                        <FeatureCard 
                            icon={BarChart2} 
                            title="ติดตามผลและพัฒนา"
                            description="ดูสถิติย้อนหลังและฟีดแบ็กที่ผ่านมา เพื่อวางแผนการฝึกฝนและดูการเติบโตของคุณ"
                        />
                    </div>
                </div>
            </section>

    {/* Footer */}
<footer className="bg-purple-800 text-white">
  <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col md:flex-row justify-between items-center">
    <p className="text-sm mb-2 md:mb-0">
      © 2025 Interviewly. All rights reserved.
    </p>
    <div className="flex space-x-4">
      <Link to="/home" className="text-sm hover:text-purple-300 transition-colors">หน้าแรก</Link>
      <Link to="/career" className="text-sm hover:text-purple-300 transition-colors">สายงาน</Link>
      <Link to="/feedback" className="text-sm hover:text-purple-300 transition-colors">ข้อเสนอแนะ</Link>
    </div>
  </div>
</footer>


        </div>
    );
};

export default HomePage;
