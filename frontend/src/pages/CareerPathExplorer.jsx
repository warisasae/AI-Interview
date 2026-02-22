import React, { useState, useEffect, useCallback } from 'react';
import AppHeader from '../components/AppHeader';
import { 
    Search, Briefcase, ArrowLeft, ArrowRight,
    Code, Palette, TrendingUp, DollarSign, Briefcase as BriefcaseIcon,
    AlertTriangle, DatabaseZap,
    Leaf, GraduationCap, HardHat, Stethoscope, Truck, Newspaper, ConciergeBell
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

// -------------------------------------------------------------
// API CALL IMPLEMENTATION
// -------------------------------------------------------------
const API_BASE_URL = 'http://localhost:5000/api';

const apiCall = async ({ url, method = 'GET', data = null }) => {
    const fullUrl = `${API_BASE_URL}${url}`;
    const headers = { 'Content-Type': 'application/json' };
    const config = { method, headers, body: data ? JSON.stringify(data) : undefined };

    try {
        console.log(`API Call: ${method} ${fullUrl}`);
        const response = await fetch(fullUrl, config);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'API responded with non-JSON error' }));
            throw new Error(`Request failed with status ${response.status}: ${errorData.message || response.statusText}`);
        }
        return response.json();
    } catch (error) {
        console.error("API Call Error:", error);
        throw error;
    }
};

// -------------------------------------------------------------
// SKELETON COMPONENTS
// -------------------------------------------------------------
const SkeletonGradient = "animate-[pulse_1.5s_infinite] bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 bg-[length:200%_100%]";

const CategoryListSkeleton = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-3xl shadow-md p-6 flex flex-col items-center text-center">
                <div className={`w-16 h-16 rounded-full mb-4 ${SkeletonGradient}`}></div>
                <div className={`h-6 w-3/4 rounded-md mb-2 ${SkeletonGradient}`}></div>
                <div className={`h-4 w-full rounded-md ${SkeletonGradient}`}></div>
                <div className={`h-4 w-1/2 rounded-md mt-1 ${SkeletonGradient}`}></div>
            </div>
        ))}
    </div>
);

const PositionListSkeleton = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-3xl shadow-md p-6 flex flex-col justify-between">
                <div>
                    <div className="flex items-center mb-4">
                        <div className={`w-12 h-12 rounded-xl mr-3 ${SkeletonGradient}`}></div>
                        <div className={`h-6 w-1/2 rounded-md ${SkeletonGradient}`}></div>
                    </div>
                    <div className={`h-4 w-full rounded-md mb-1 ${SkeletonGradient}`}></div>
                    <div className={`h-4 w-full rounded-md mb-1 ${SkeletonGradient}`}></div>
                    <div className={`h-4 w-3/4 rounded-md mb-4 ${SkeletonGradient}`}></div>
                    <div className="flex gap-2">
                        <div className={`h-5 w-16 rounded-full ${SkeletonGradient}`}></div>
                        <div className={`h-5 w-20 rounded-full ${SkeletonGradient}`}></div>
                    </div>
                    <div className={`h-10 w-28 rounded-xl mt-6 ${SkeletonGradient}`}></div>
                </div>
            </div>
        ))}
    </div>
);

// -------------------------------------------------------------
// HELPER COMPONENTS & CONSTANTS
// -------------------------------------------------------------
const IconMap = { Code, Palette, TrendingUp, DollarSign, BriefcaseIcon, Leaf, GraduationCap, HardHat, Stethoscope, Truck, Newspaper, ConciergeBell };

const DetailBox = ({ title, value, icon: Icon }) => (
    <div className="p-4 flex items-center bg-purple-50 border border-purple-100 rounded-xl shadow-sm hover:shadow-md transition">
        <Icon size={20} className="text-purple-600 mr-3 flex-shrink-0 drop-shadow" />
        <div>
            <p className="text-xs font-medium text-purple-700">{title}</p>
            <p className="text-base font-semibold text-gray-900">{value}</p>
        </div>
    </div>
);

const ErrorState = ({ message }) => (
    <div className="text-center py-10 text-red-700 border border-red-200 bg-red-50 rounded-xl p-6 shadow-lg flex flex-col items-center">
        <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
        <p className="text-xl font-semibold">เกิดข้อผิดพลาด</p>
        <p className="text-sm text-red-600">{message}</p>
    </div>
);

const EmptyState = ({ message }) => (
    <div className="text-center py-10 text-gray-500 border border-gray-200 bg-white rounded-xl p-6 shadow-lg flex flex-col items-center">
        <DatabaseZap className="w-12 h-12 text-gray-400 mb-4" />
        <p className="text-xl font-semibold">ไม่พบข้อมูล</p>
        <p className="text-sm text-gray-500">{message}</p>
    </div>
);

// -------------------------------------------------------------
// VIEWS
// -------------------------------------------------------------
const JobDetailView = ({ positionId, onBack }) => {
    const [position, setPosition] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchDetail = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await apiCall({ url: `/positions/${positionId}`, method: 'GET' });
            setPosition(data);
        } catch (err) {
            setError(err.message || 'ไม่สามารถโหลดข้อมูลตำแหน่งได้');
        } finally {
            setLoading(false);
        }
    }, [positionId]);

    useEffect(() => { fetchDetail(); }, [fetchDetail]);

    if (loading) return (
        <div className="max-w-4xl mx-auto p-6 bg-white shadow-xl rounded-2xl mt-8 animate-pulse-gradient">
            <div className="h-6 w-48 bg-gray-200 rounded-md mb-6"></div>
            <div className="h-10 w-3/4 bg-gray-200 rounded-md mb-2"></div>
            <div className="h-6 w-1/4 bg-gray-200 rounded-md mb-4"></div>
        </div>
    );
    if (error) return <div className="max-w-4xl mx-auto mt-8"><ErrorState message={error} /></div>;
    if (!position) return <div className="max-w-4xl mx-auto mt-8"><EmptyState message="ไม่พบรายละเอียดตำแหน่งงานนี้" /></div>;

    return (
        <div className="max-w-4xl mx-auto p-6 md:p-8 bg-gradient-to-br from-purple-50 via-pink-50 to-yellow-50 shadow-xl rounded-2xl mt-8 border border-gray-100">
            <button onClick={onBack} className="group flex items-center text-purple-600 hover:text-purple-800 transition mb-6 font-semibold">
                <ArrowLeft size={18} className="mr-1.5 transition-transform group-hover:-translate-x-1" />
                กลับไปรายการตำแหน่งงาน
            </button>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">{position.title}</h1>
            <p className="text-xl text-purple-700 font-medium mb-6">{position.category?.name || 'N/A'}</p>

            <hr className="mb-6"/>
            <h2 className="text-2xl font-bold text-gray-800 mb-3">คำอธิบายงาน</h2>
            <p className="text-gray-700 mb-8 whitespace-pre-line leading-relaxed">{position.description}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <DetailBox title="ช่วงเงินเดือน" value={position.salaryRange || 'ไม่มีข้อมูล'} icon={DollarSign} />
                <DetailBox title="ผู้สร้างข้อมูล" value={`${position.Creator?.firstName || ''} ${position.Creator?.lastName || ''}`.trim() || 'Admin'} icon={Briefcase} />
                <DetailBox title="เส้นทางอาชีพ" value={position.careerPath ? position.careerPath.join(' → ') : 'ไม่มีข้อมูล'} icon={TrendingUp} />
                <DetailBox title="วันที่สร้าง" value={new Date(position.createdAt).toLocaleDateString()} icon={Code} />
            </div>

            <h2 className="text-2xl font-bold text-gray-800 mb-4">ทักษะที่จำเป็น</h2>
            <div className="flex flex-wrap gap-2">
                {Array.isArray(position.recommendedSkills) && position.recommendedSkills.map((skill) => (
                    <span key={skill} className="px-3 py-1 text-sm font-semibold rounded-full bg-purple-100 text-purple-700 hover:scale-105 transition">
                        {skill}
                    </span>
                ))}
            </div>
        </div>
    );
};
const JobPositionListView = ({ selectedCategory, onBack, onSelectJob }) => {
    const [careers, setCareers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');

    const fetchCareers = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const params = new URLSearchParams();
            if (search) params.set('search', search);
            params.set('category', selectedCategory.name);

            const data = await apiCall({ url: `/positions/careers?${params.toString()}`, method: 'GET' });
            setCareers(data || []);
        } catch (err) {
            setError(err.message || 'ไม่สามารถโหลดข้อมูลตำแหน่งงาน');
        } finally { setLoading(false); }
    }, [search, selectedCategory.name]);

    useEffect(() => { fetchCareers(); }, [fetchCareers]);

    return (
        <div className="min-h-screen bg-gradient-to-b from-purple-50 via-pink-50 to-yellow-50 p-6">
            <div className="max-w-7xl mx-auto">
                <button 
                    onClick={onBack} 
                    className="group flex items-center text-purple-600 hover:text-purple-800 transition mb-6 font-semibold"
                >
                    <ArrowLeft size={18} className="mr-1.5 transition-transform group-hover:-translate-x-1" />
                    กลับไปเลือกหมวดหมู่
                </button>

                <h1 className="text-4xl font-bold text-purple-800 mb-2">ตำแหน่งงานใน {selectedCategory.name}</h1>
                <p className="text-purple-600 mb-8 text-lg">{selectedCategory.description}</p>

                {/* SEARCH BAR */}
                <div className="mb-8 relative max-w-md mx-auto">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={`ค้นหาตำแหน่งงาน...`}
                        className="w-full py-3 pl-12 pr-4 rounded-full border border-purple-300 focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white text-md shadow-md placeholder-gray-400"
                    />
                </div>

                {loading && <PositionListSkeleton />}
                {!loading && error && <ErrorState message={error} />}
                {!loading && !error && careers.length === 0 && <EmptyState message={`ไม่พบตำแหน่งงานในหมวด ${selectedCategory.name}`} />}

                {/* JOB CARDS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {careers.map((career) => (
                        <div
                            key={career.id}
                            onClick={() => onSelectJob(career.id)}
                            className="relative cursor-pointer rounded-3xl p-6 flex flex-col justify-between overflow-hidden shadow-lg transition-all duration-300 hover:shadow-2xl hover:-translate-y-1.5 hover:scale-105 bg-gradient-to-br from-white to-purple-50"
                        >
                            {/* Gradient top border */}
                            <div 
                                className="absolute top-0 left-0 w-full h-1 rounded-t-3xl"
                                style={{ background: `linear-gradient(to right, ${career.color}, ${career.color}aa)` }}
                            />

                            <div>
                                <div className="flex items-center mb-4">
                                    <div className="p-3 rounded-xl mr-3" style={{ backgroundColor: `${career.color}33` }}>
                                        <Briefcase size={24} style={{ color: career.color }} />
                                    </div>
                                    <h2 className="text-xl font-bold text-gray-900">{career.name}</h2>
                                </div>
                                <p className="text-gray-600 text-sm mb-4 line-clamp-3">{career.description}</p>

                                <div className="mb-3">
                                    <p className="text-sm font-medium text-gray-700 mb-2">ทักษะที่แนะนำ:</p>
                                    <div className="flex flex-wrap gap-2">
                                        {Array.isArray(career.skills) && career.skills.slice(0, 3).map((skill, idx) => (
                                            <span 
                                                key={skill} 
                                                className={`px-3 py-1 text-xs font-semibold rounded-full transition-all duration-200`}
                                                style={{ 
                                                    backgroundColor: `${career.color}33`,
                                                    color: career.color,
                                                    border: `1px solid ${career.color}55`
                                                }}
                                            >
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="mt-2 text-xs text-gray-500">
                                        {Array.isArray(career.skills) && career.skills.length > 3 ? `+${career.skills.length - 3} ทักษะเพิ่มเติม` : ''}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-gray-100">
                                <span className="inline-flex items-center text-sm font-semibold transition-all" style={{ color: career.color }}>
                                    ดูรายละเอียด
                                    <ArrowRight className="ml-1 w-4 h-4 transition-transform group-hover:translate-x-1"/>
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const CategoryListView = ({ onSelectCategory }) => {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchCategories = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const data = await apiCall({ url: `/categories`, method: 'GET' });
            const categoryMap = {
                "Agriculture & Food": { icon: 'Leaf', color: "#22c55e", description: "งานด้านการเกษตร, อาหาร, และเทคโนโลยีชีวภาพ" },
                "Business & Management": { icon: 'TrendingUp', color: "#10b981", description: "การตลาด, การจัดการผลิตภัณฑ์, และกลยุทธ์ทางธุรกิจ" },
                "Creative & Design": { icon: 'Palette', color: "#f97316", description: "การออกแบบ UX/UI, กราฟิก, และสร้างสรรค์เนื้อหา" },
                "Education & Academia": { icon: 'GraduationCap', color: "#a855f7", description: "การศึกษา, การสอน, และวิจัย" },
                "Engineering & Industry": { icon: 'HardHat', color: "#ef4444", description: "วิศวกรรม, การผลิต, และอุตสาหกรรม" },
                "Healthcare": { icon: 'Stethoscope', color: "#0ea5e9", description: "การแพทย์, การพยาบาล, และสุขภาพ" },
                "Logistics & Supply Chain": { icon: 'Truck', color: "#f59e0b", description: "ขนส่ง, โลจิสติกส์, และ supply chain" },
                "Media & Communications": { icon: 'Newspaper', color: "#6366f1", description: "สื่อ, การสื่อสาร, ประชาสัมพันธ์" },
                "Service & Hospitality": { icon: 'ConciergeBell', color: "#ec4899", description: "บริการ, โรงแรม, การท่องเที่ยว" },
                "Technology & IT": { icon: 'Code', color: "#3b82f6", description: "พัฒนาซอฟต์แวร์, ระบบคลาวด์, โครงสร้างดิจิทัล" },
                "Finance & Accounting": { icon: 'DollarSign', color: "#8b5cf6", description: "บัญชี, การเงิน, วิเคราะห์ความเสี่ยง" },
            };

            const mapped = (data || []).map(cat => ({
                ...cat,
                iconName: categoryMap[cat.name]?.icon || 'BriefcaseIcon',
                color: categoryMap[cat.name]?.color || '#6b7280',
                description: cat.description || categoryMap[cat.name]?.description || 'ไม่มีคำอธิบาย',
            }));

            setCategories(mapped);
        } catch (err) {
            setError(err.message || 'ไม่สามารถโหลดหมวดหมู่ได้');
        } finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchCategories(); }, [fetchCategories]);

    return (
        <div className="min-h-screen bg-gradient-to-b from-purple-50 via-pink-50 to-yellow-50 p-6">

            <div className="max-w-7xl mx-auto">
                <h1 className="text-4xl font-bold text-purple-800 mb-2">หมวดหมู่อาชีพ</h1>
                <p className="text-purple-600 mb-8 text-lg">เลือกหมวดหมู่อาชีพเพื่อดูตำแหน่งงานที่เกี่ยวข้อง</p>

                {loading && <CategoryListSkeleton />}
                {!loading && error && <ErrorState message={error} />}
                {!loading && !error && categories.length === 0 && <EmptyState message="ไม่พบหมวดหมู่" />}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {categories.map((cat) => {
                        const IconComp = IconMap[cat.iconName] || BriefcaseIcon;
                        return (
                            <div
                                key={cat.id}
                                onClick={() => onSelectCategory(cat)}
                                className="bg-white border border-gray-200 rounded-3xl shadow-md p-6 flex flex-col items-center text-center cursor-pointer transition-transform duration-300 hover:shadow-xl hover:-translate-y-2"
                            >
                                <div className="p-5 rounded-full mb-4" style={{ backgroundColor: `${cat.color}33` }}>
                                    <IconComp size={32} style={{ color: cat.color }} />
                                </div>
                                <h2 className="text-xl font-bold text-gray-900 mb-2">{cat.name}</h2>
                                <p className="text-gray-600 text-sm">{cat.description}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

// -------------------------------------------------------------
// MAIN COMPONENT
// -------------------------------------------------------------
const CareerPathExplorer = () => {
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedJob, setSelectedJob] = useState(null);

    return (
        <div className="font-sans text-gray-900">
            <AppHeader />
            {!selectedCategory && <CategoryListView onSelectCategory={(cat) => { setSelectedCategory(cat); window.scrollTo(0,0); }} />}
            {selectedCategory && !selectedJob && (
                <JobPositionListView
                    selectedCategory={selectedCategory}
                    onBack={() => setSelectedCategory(null)}
                    onSelectJob={(id) => { setSelectedJob(id); window.scrollTo(0,0); }}
                />
            )}
            {selectedJob && (
                <JobDetailView
                    positionId={selectedJob}
                    onBack={() => setSelectedJob(null)}
                />
            )}
        </div>
    );
};

export default CareerPathExplorer;
