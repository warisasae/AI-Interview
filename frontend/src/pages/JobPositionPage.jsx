import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { fetchJobPositions } from '../services/dataService';
import AppHeader from '../components/AppHeader';
import { Search, ChevronRight, ArrowLeft } from 'lucide-react';
import AOS from 'aos';
import 'aos/dist/aos.css';

// Skeleton สำหรับ loading
const PositionSkeleton = () => (
  <div className="w-full flex justify-between items-center bg-white p-5 rounded-xl shadow-sm border border-gray-200 h-[76px] animate-pulse"></div>
);

const JobPositionPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { categoryId, categoryName } = location.state || {};
  
  const [positions, setPositions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Init AOS for fade-up animation
  useEffect(() => { AOS.init({ duration: 800, once: true }); }, []);

  useEffect(() => {
    if (!categoryId) {
      setError('⚠️ ไม่พบสายงานที่เลือก กรุณากลับไปเลือกใหม่');
      setIsLoading(false);
      return;
    }
    const loadPositions = async () => {
      try {
        const data = await fetchJobPositions(categoryId);
        setPositions(data);
      } catch (err) {
        console.error(err);
        setError(`ไม่สามารถโหลดตำแหน่งงานได้: ${err.message}`);
      } finally { setIsLoading(false); }
    };
    loadPositions();
  }, [categoryId]);

  const filteredPositions = useMemo(
    () => positions.filter(pos => pos.title.toLowerCase().includes(searchTerm.toLowerCase())),
    [positions, searchTerm]
  );

  const handleSelectPosition = (position) => {
    navigate('/start-interview', { state: { positionId: position.id, jobTitle: position.title, categoryName } });
  };

  return (
    <div className="min-h-screen bg-purple-50">
      <AppHeader type="simple" />

      <div className="p-6 max-w-2xl mx-auto">
        {/* ปุ่มย้อนกลับ */}
        <div className="mb-4 flex items-center">
          <button
            onClick={() => navigate(-1)}
            className="group flex items-center text-purple-600 hover:text-purple-800 transition-colors"
            title="ย้อนกลับ"
          >
            <ArrowLeft className="w-5 h-5 mr-1 transition-transform group-hover:-translate-x-1" />
            <span className="font-medium">ย้อนกลับ</span>
          </button>
        </div>

        {/* หัวข้อ */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-purple-800">คุณอยากฝึกงาน / ทำงานตำแหน่งไหน</h2>
        </div>

        {/* Search Bar */}
        <div className="mb-8 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
          <input
            type="text"
            placeholder="ค้นหาตำแหน่งงาน (เช่น Frontend, AE...)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full py-3 pl-12 pr-4 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white text-md shadow-sm transition-all"
          />
        </div>

        {/* List / Skeleton / Error */}
        <div className="space-y-3">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => <PositionSkeleton key={i} />)
          ) : error ? (
            <div className="border-l-4 border-red-500 bg-red-50 p-4 rounded-md shadow">
              <h3 className="font-semibold text-red-700">เกิดข้อผิดพลาด</h3>
              <p className="text-red-600">{error}</p>
            </div>
          ) : filteredPositions.length > 0 ? (
            filteredPositions.map((position, idx) => (
              <button
                key={position.id}
                onClick={() => handleSelectPosition(position)}
                className="w-full flex justify-between items-center bg-white p-5 rounded-xl shadow-sm hover:shadow-md hover:bg-purple-50 transition duration-300 border border-gray-200 group text-left"
                data-aos="fade-up"
                data-aos-delay={idx * 100}
              >
                <span className="text-lg font-medium text-purple-800">{position.title}</span>
                <ChevronRight className="w-6 h-6 text-purple-400 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            ))
          ) : (
            <p className="text-center text-gray-500 pt-10">
              {positions.length === 0 ? 'ไม่พบตำแหน่งงานสำหรับสายงานนี้' : 'ไม่พบตำแหน่งงานที่ตรงกับการค้นหา'}
            </p>
          )}
        </div>
      </div>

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

export default JobPositionPage;
