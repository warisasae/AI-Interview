import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import AppHeader from "../components/AppHeader";
import { fetchCategories } from "../services/dataService";
import { Search, ChevronRight, ChevronLeft, ArrowLeft } from "lucide-react";
import AOS from "aos";
import "aos/dist/aos.css";

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  const getPageNumbers = () => {
    const pages = [];
    const maxPagesToShow = 5;
    const half = Math.floor(maxPagesToShow / 2);
    let start = Math.max(1, currentPage - half);
    let end = Math.min(totalPages, currentPage + half);
    if (currentPage - half < 1) end = Math.min(totalPages, maxPagesToShow);
    if (currentPage + half > totalPages) start = Math.max(1, totalPages - maxPagesToShow + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  };
  if (totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-center space-x-2 mt-10">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="p-2 rounded-full transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-purple-100 text-purple-600"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      {getPageNumbers().map((page) => (
        <button
          key={page}
          onClick={() => onPageChange(page)}
          className={`w-10 h-10 rounded-full font-semibold text-sm transition-all duration-200 ${
            currentPage === page
              ? "bg-purple-600 text-white shadow-md"
              : "text-gray-600 hover:bg-purple-100 hover:text-purple-600"
          }`}
        >
          {page}
        </button>
      ))}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="p-2 rounded-full transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-purple-100 text-purple-600"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </nav>
  );
};

const CategorySkeleton = () => (
  <div className="w-full flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-[84px] animate-pulse"></div>
);

const JobCategoryPage = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    AOS.init({ duration: 800, once: true });
  }, []);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await fetchCategories();
        if (Array.isArray(data) && data.length > 0) setCategories(data);
        else setError("ไม่พบรายการสายงานในระบบ กรุณาติดต่อแอดมิน");
        setIsLoading(false);
      } catch (err) {
        console.error("Error loading categories:", err);
        setError(`ไม่สามารถโหลดสายงานได้: ${err.message}`);
        setIsLoading(false);
      }
    };
    loadCategories();
  }, []);

  const filteredCategories = useMemo(
    () =>
      categories.filter((category) =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [categories, searchTerm]
  );

  const totalPages = Math.ceil(filteredCategories.length / itemsPerPage);
  const currentCategories = useMemo(() => {
    const end = currentPage * itemsPerPage;
    const start = end - itemsPerPage;
    return filteredCategories.slice(start, end);
  }, [filteredCategories, currentPage, itemsPerPage]);

  const handleSelectCategory = (category) => {
    navigate("/select-position", {
      state: { categoryId: category.id, categoryName: category.name },
    });
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  return (
    <div className="min-h-screen bg-purple-50">
      <AppHeader type="simple" />

      <div className="p-6 max-w-3xl mx-auto">
        {/* ปุ่มย้อนกลับ ให้อยู่เหนือ heading */}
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

        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-purple-800">คุณอยากฝึกงาน / ทำงานด้านไหน</h2>
        </div>

        {/* Search Bar */}
        <div className="mb-8 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
          <input
            type="text"
            placeholder="ค้นหาสายงาน (เช่น Developer, Marketing...)"
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full py-3 pl-12 pr-4 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white text-md shadow-sm transition-all"
          />
        </div>

        {/* แสดงผล */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <CategorySkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="border-l-4 border-red-500 bg-red-50 p-4 rounded-md shadow">
            <h3 className="font-semibold text-red-700">เกิดข้อผิดพลาด</h3>
            <p className="text-red-600">{error}</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="text-center text-gray-500 py-10">
            <p className="text-lg font-semibold">ไม่พบสายงานที่ตรงกัน</p>
            <p>ลองค้นหาด้วยคำอื่น</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentCategories.map((category, idx) => (
                <button
                  key={category.id}
                  onClick={() => handleSelectCategory(category)}
                  className="w-full flex justify-between items-center bg-white p-6 rounded-xl shadow-sm hover:shadow-md hover:bg-purple-50 transition-all duration-300 border border-gray-200 group"
                  data-aos="fade-up"
                  data-aos-delay={idx * 100}
                >
                  <span className="text-xl font-medium text-purple-800">{category.name}</span>
                  <ChevronRight className="w-7 h-7 text-purple-400 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              ))}
            </div>

            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} />
          </>
        )}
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

export default JobCategoryPage;
