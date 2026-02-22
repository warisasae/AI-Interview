import React, { useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ListTodo, MessageCircle, Zap, Rocket, ClipboardCheck } from "lucide-react";
import AppHeader from "../components/AppHeader";
import { useAuth } from "../context/AuthContext";
import AOS from "aos";
import "aos/dist/aos.css"; // ✨ อย่าลืมติดตั้ง AOS: npm install aos

const UsageStepCard = ({ icon: Icon, title, description, aosDelay }) => (
  <div
    className="flex items-start gap-4 p-6 bg-purple-100/50 rounded-2xl shadow hover:shadow-lg transition-all duration-300"
    data-aos="fade-up"
    data-aos-delay={aosDelay}
  >
    <div className="flex-shrink-0 p-4 bg-purple-200 rounded-full w-fit flex items-center justify-center">
      <Icon className="w-6 h-6 text-purple-700" />
    </div>
    <div className="text-left">
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
      <p className="text-sm text-gray-700 mt-1 leading-relaxed">{description}</p>
    </div>
  </div>
);

const StartLandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    AOS.init({ duration: 800, once: true }); // fade-up duration: 0.8s, animation occurs once
  }, []);

  const handleStartClick = () => {
    if (isAuthenticated) {
      navigate("/category");
    } else {
      sessionStorage.setItem("redirectAfterLogin", "/category");
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen bg-purple-50">
      <AppHeader type="landing" />

      {/* Hero Section */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 md:pt-20 text-center">
        <h1 className="text-5xl md:text-6xl font-serif text-purple-800 italic mb-4">Interviewly</h1>
        <p className="max-w-3xl mx-auto text-lg text-gray-700 leading-relaxed mb-10">
          ฝึกตอบคำถามสัมภาษณ์เสมือนจริงตามสายงานและตำแหน่งที่คุณเลือก
          พร้อมระบบวิเคราะห์คำตอบจาก AI ที่จะช่วยพัฒนาทักษะและให้คำแนะนำอย่างมืออาชีพ
        </p>
        <button
          onClick={handleStartClick}
          className="group inline-flex items-center justify-center gap-3 px-10 py-4 bg-purple-600 text-white text-xl font-bold rounded-full shadow-lg transition-all duration-300 hover:bg-purple-700 hover:shadow-xl transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-purple-300"
        >
          <Rocket className="w-5 h-5 transition-transform duration-300 group-hover:rotate-[-10deg]" />
          เริ่มต้นสัมภาษณ์
        </button>
      </main>

      {/* Usage Steps Section */}
      <section className="py-16 md:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-12">วิธีการใช้งาน</h2>
          <div className="grid grid-cols-1 gap-6">
            <UsageStepCard
              icon={ListTodo}
              title="อ่านคำถามอย่างตั้งใจ"
              description="ระบบจะสุ่มคำถามที่เกี่ยวข้องกับตำแหน่งที่คุณเลือกขึ้นมา"
              aosDelay={0}
            />
            <UsageStepCard
              icon={MessageCircle}
              title="พิมพ์คำตอบของคุณในช่องด้านล่าง"
              description="คุณสามารถเขียนคำตอบตามสไตล์ของคุณ ไม่จำกัดจำนวนคำ"
              aosDelay={100}
            />
            <UsageStepCard
              icon={Zap}
              title="ระบบจับเวลาอัตโนมัติ"
              description="เพื่อจำลองสถานการณ์จริง คุณจะเห็นเวลานับถอยหลัง หากต้องการเวลาเพิ่ม อาจกด 'หยุดเวลา' หรือ 'ข้ามคำถาม' ได้"
              aosDelay={200}
            />
            <UsageStepCard
              icon={ClipboardCheck}
              title="กด 'ส่งคำตอบ' เพื่อยืนยันคำตอบ"
              description="หลังจากตอบแต่ละข้อ ให้กดส่ง ระบบจะประมวลผล และเปลี่ยนไปยังคำถามถัดไป"
              aosDelay={300}
            />
            <UsageStepCard
              icon={ListTodo}
              title="ตอบให้ครบตามจำนวนที่กำหนด"
              description="คุณสามารถดูจำนวนคำถามที่เหลืออยู่ด้านบน เช่น 'ข้อที่ 2/5'"
              aosDelay={400}
            />
          </div>
        </div>
      </section>

      {/* Footer with Wave Separator */}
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

export default StartLandingPage;
