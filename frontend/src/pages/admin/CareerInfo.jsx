import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Play, BookOpen, Download } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend } from "recharts";
import { apiCall } from "../../services/apiService";
import { useNavigate } from 'react-router-dom';

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

export default function CareerInfo() {
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [selected, setSelected] = useState(null); // ตำแหน่งงานที่ถูกเลือก (Object)
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [error, setError] = useState(null);

    // --- Fetch Categories and Positions (แถบซ้าย) ---
    const fetchCategoryPositions = useCallback(async () => {
        setLoadingCategories(true);
        setError(null);
        try {
            const data = await apiCall({
                url: "/api/admin/career/categories", // Use correct URL with /api
                method: "GET",
            });

            // Use Functional Update (Correct way)
            setCategories(prevState => {
                const newState = Array.isArray(data) ? data : []; // Ensure it's an array
                return newState;
            });

        } catch (err) {
            console.error("ERROR in fetchCategoryPositions:", err);
            setError(err.message || "Failed to load position list.");
        } finally {
            setLoadingCategories(false);
        }
    }, []);

    // --- Fetch ข้อมูลรายละเอียดตำแหน่งงานที่ถูกเลือก ---
    const fetchPositionDetails = useCallback(async (positionId) => {
        if (!positionId) return;
        setLoadingDetails(true);
        setError(null);
        setSelected(null);
        try {
            const data = await apiCall({
                url: `/api/admin/career/position/${positionId}`, // Use correct URL with /api
                method: "GET",
            });
            setSelected(data);
        } catch (err) {
            console.error("Failed to fetch position details:", err);
            setError(err.message || "Failed to load position details.");
        } finally {
            setLoadingDetails(false);
        }
    }, []);

    // --- useEffect: โหลด Categories ตอนเริ่ม ---
    useEffect(() => {
        fetchCategoryPositions();
    }, [fetchCategoryPositions]);

    // --- useEffect: โหลด Detail แรกหลังจาก Categories โหลดเสร็จ ---
    useEffect(() => {
        // Only run if categories have loaded, there are categories, no details are selected yet, and details aren't currently loading
        if (!loadingCategories && Array.isArray(categories) && categories.length > 0 && !selected && !loadingDetails) {
            // Find the first category that actually has positions
            const firstCategoryWithPositions = categories.find(c => c.jobPositions && c.jobPositions.length > 0);
            if (firstCategoryWithPositions) {
                // Fetch details for the first position in that category
                fetchPositionDetails(firstCategoryWithPositions.jobPositions[0].id);
            }
        }
    }, [categories, loadingCategories, selected, fetchPositionDetails, loadingDetails]); // Dependencies ensure this runs when needed

    // --- Chart Data Preparation ---
    const skillBarData = useMemo(() => selected?.chartData?.skillBar || selected?.skills || [], [selected]);
    const performanceTrend = useMemo(() => selected?.chartData?.trend || [], [selected]);
    const topSkillsPie = useMemo(() => (selected?.skills || []).map((s, i) => ({ name: s.name, value: s.level * 10 })), [selected]);

    // --- Actions ---
    const handlePositionClick = (positionId) => {
        fetchPositionDetails(positionId);
    };

    const startInterview = () => {
        if (selected) {
            navigate(`/interview/start?positionId=${selected.id}`);
        }
    };

    const viewQuestions = () => {
        if (selected) {
            navigate(`/admin/questions?position=${selected.title}`);
        }
    };

    const downloadPDF = async () => {
        if (selected) {
            try {
                const response = await apiCall({
                    url: `/api/admin/career/export-pdf/${selected.id}`, // Use correct URL with /api
                    method: 'GET',
                    responseType: 'blob'
                });

                const blob = new Blob([response], { type: 'application/pdf' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `career_info_${selected.title.replace(/\s+/g, '_')}.pdf`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

            } catch (err) {
                 if (err.response && err.response.status === 501) {
                     alert("PDF generation is not implemented yet.");
                 } else {
                     alert("Failed to download PDF report: " + (err.message || "Unknown error"));
                 }
                console.error("PDF Download failed", err);
            }
        }
    };

    // --- Rendering Logic ---

    const hasAnyPosition = Array.isArray(categories) && categories.some(c => c.jobPositions && c.jobPositions.length > 0);

    if (loadingCategories) {
        return <div className="p-6 text-center text-gray-500">Loading categories...</div>;
    }

    if (error && !selected) { // Only show full page error if categories failed AND no details loaded yet
        return <div className="p-6 text-center text-red-500">{error}</div>;
    }

    // Show "No positions found" only if loading is finished and the check confirms no positions
    if (!loadingCategories && !hasAnyPosition) {
        return <div className="p-6 text-center text-gray-500">No positions found. Please add data in Job Position Management.</div>;
    }

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-800">Career Info</h1>
                    <p className="text-gray-500">ข้อมูลตำแหน่งงานเชิงลึกเพื่อเตรียมตัวก่อนการสัมภาษณ์จำลอง</p>
                </div>
                <div className="flex items-center gap-3">
                    {/* ⭐️ ผมลบปุ่ม Download PDF และ Start Interview ออกไป 
                         เพราะในโค้ดที่คุณส่งมาล่าสุด (บรรทัด 202-204) มันโล่งๆ 
                         ถ้าคุณต้องการใช้ปุ่มกลับคืนมา ก็ Copy จากโค้ดเก่ามาใส่แทนที่ <div className="flex items-center gap-3"></div> ได้เลย
                    */}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Left: list of positions */}
                <aside className="col-span-1">
  <div className="bg-white p-4 rounded-xl shadow mb-4 border border-gray-100">
    <p className="text-sm text-gray-500 mb-3">Job Categories</p>
    <div className="space-y-2">
      {Array.isArray(categories) && categories.map((c, i) => (
        <div key={c.id} className="border border-gray-100 rounded-lg overflow-hidden">
          {/* หัวข้อหมวดหมู่แบบกดขยาย */}
          <button
            className="w-full flex justify-between items-center p-3 bg-gray-50 hover:bg-indigo-50 transition text-left"
            onClick={() => setCategories(prev =>
              prev.map((cat, idx) =>
                idx === i ? { ...cat, open: !cat.open } : cat
              )
            )}
          >
            <span className="font-semibold text-indigo-700 text-sm">{c.name}</span>
            <svg
              className={`w-4 h-4 text-indigo-600 transform transition-transform ${
                c.open ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Dropdown แสดงตำแหน่งงาน */}
          {c.open && c.jobPositions && c.jobPositions.length > 0 && (
            <div className="bg-white border-t border-gray-100">
              {c.jobPositions.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handlePositionClick(p.id)}
                  disabled={loadingDetails}
                  className={`w-full text-left px-4 py-2 text-sm flex justify-between items-center hover:bg-gray-50 transition ${
                    selected?.id === p.id ? "bg-indigo-50 text-indigo-700" : "text-gray-700"
                  }`}
                >
                  <div>
                    <p className="font-medium">{p.title}</p>
                    <p className="text-xs text-gray-500">{p.questionCount || 0} Questions</p>
                  </div>
                  <div className="text-xs text-gray-400">›</div>
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  </div>
</aside>


                {/* Main card */}
                <main className="col-span-1 lg:col-span-3 space-y-6">
                    {/* Loading Spinner while loading details */}
                    {loadingDetails && (
                        <div className="bg-white p-6 rounded-2xl shadow text-center text-gray-500">
                            Loading position details...
                        </div>
                    )}
                    {/* Show error specific to details loading if it occurs */}
                    {error && !loadingDetails && (
                         <div className="bg-white p-6 rounded-2xl shadow text-center text-red-500">
                             {error}
                         </div>
                    )}

                    {/* Show details only when not loading and a position is selected */}
                    {!loadingDetails && selected && !error && (
                        <>
                            <div className="bg-white p-6 rounded-2xl shadow">
                                <div className="flex items-start justify-between gap-4">
                                   <div className="flex-1">
                                        <h2 className="text-2xl font-semibold">{selected.title}</h2>
                                        <p className="text-sm text-gray-500 mt-1">{selected.categoryName || 'N/A'} — Last updated: {new Date(selected.lastUpdated).toLocaleDateString()}</p>
                                        <p className="mt-4 text-gray-700">{selected.description || 'No description provided.'}</p>

                                        <div className="mt-4">
                                            <p className="text-sm text-gray-500">Recommended skills</p>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {(selected.recommended || []).map((s, index) => (
                                                    <span key={`${s}-${index}`} className="px-3 py-1 bg-gray-100 rounded-full text-sm">{s}</span>
                                                ))}
                                                {(selected.recommended?.length === 0) && <span className="text-sm text-gray-400 italic">None specified</span>}
                                            </div>
                                        </div>

                                        <div className="mt-4 grid grid-cols-2 gap-3">
                                            <div className="bg-gray-50 p-3 rounded-lg">
                                                <p className="text-sm text-gray-500">Career Path</p>
                                                <p className="font-medium">{(selected.careerPath?.length > 0) ? selected.careerPath.join(" → ") : <span className="text-gray-400 italic">Not specified</span>}</p>
                                            </div>
                                            <div className="bg-gray-50 p-3 rounded-lg">
                                                <p className="text-sm text-gray-500">Salary Range</p>
                                                <p className="font-medium">{selected.salaryRange || <span className="text-gray-400 italic">Not specified</span>}</p>
                                            </div>
                                        </div>
                                   </div>

                                   <div className="w-64 flex-shrink-0">
                                        <div className="bg-white p-4 rounded-lg shadow border">
                                            <p className="text-sm text-gray-500">Position Summary</p>
                                            <p className="text-3xl font-bold mt-2">{selected.questionCount || 0} Questions</p>
                                            <p className="text-sm text-gray-500 mt-1">Avg score: {selected.avgScore ? `${selected.avgScore}%` : 'N/A'}</p>
                                            <div className="mt-4 flex flex-col gap-2">
                                                <button onClick={viewQuestions} className="w-full text-sm px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 flex items-center justify-center gap-1">
                                                    <BookOpen size={14} /> View Questions
                                                </button>
                                            </div>
                                        </div>
                                   </div>
                                </div>
                            </div>

                            {/* Charts */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                               <div className="bg-white p-4 rounded-lg shadow">
                                    <p className="text-sm text-gray-500 mb-2">Skill Importance (1-5)</p>
                                    <div style={{ width: "100%", height: 240 }}>
                                       {skillBarData.length > 0 ? (
                                            <ResponsiveContainer>
                                                <BarChart data={skillBarData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                                                    <CartesianGrid strokeDasharray="3 3" />
                                                    <XAxis dataKey="name" />
                                                    <YAxis domain={[0,5]} allowDecimals={false} />
                                                    <Tooltip />
                                                    <Bar dataKey="level" fill="#3b82f6" />
                                                </BarChart>
                                            </ResponsiveContainer>
                                       ) : (
                                            <div className="flex items-center justify-center h-full text-gray-400 italic">No skill data available</div>
                                       )}
                                    </div>
                               </div>
                               <div className="bg-white p-4 rounded-lg shadow">
                                    <p className="text-sm text-gray-500 mb-2">Interview Performance (Avg Score %)</p>
                                    <div style={{ width: "100%", height: 240 }}>
                                       {performanceTrend.length > 0 ? (
                                            <ResponsiveContainer>
                                                <LineChart data={performanceTrend} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                                                    <CartesianGrid strokeDasharray="3 3" />
                                                    <XAxis dataKey="week" />
                                                    <YAxis domain={[0, 100]}/>
                                                    <Tooltip />
                                                    <Legend />
                                                    <Line type="monotone" dataKey="avg" stroke="#10b981" strokeWidth={2} name="Avg Score"/>
                                                </LineChart>
                                            </ResponsiveContainer>
                                       ) : (
                                            <div className="flex items-center justify-center h-full text-gray-400 italic">No performance data available</div>
                                       )}
                                    </div>
                               </div>
                            </div>

                            <div className="bg-white p-4 rounded-lg shadow">
                               <p className="text-sm text-gray-500 mb-2">Top Skills Distribution</p>
                                {/* ⭐️ 1. เพิ่ม height ตรงนี้ (เช่น 280 หรือ 300) ⭐️ */}
                               <div style={{ width: "100%", height: 300 }}> 
                                    {topSkillsPie.length > 0 ? (
                                        <ResponsiveContainer>
                                        {/* ⭐️ 2. (Optional) เพิ่ม margin ถ้า Legend บัง ⭐️ */}
                                            <PieChart margin={{ top: 5, right: 5, bottom: 30, left: 5 }}> {/* เพิ่ม bottom margin */}
                                            {/* ⭐️ 3. เพิ่ม outerRadius ตรงนี้ (เช่น 100 หรือ 110) ⭐️ */}
                                                <Pie 
                                                dataKey="value" 
                                                data={topSkillsPie} 
                                                nameKey="name" 
                                                outerRadius={110} // <-- เพิ่มขนาดวงกลม
                                                label // <-- ให้แสดง Label (ตัวเลข/ชื่อ)
                                            >
                                                    {topSkillsPie.map((entry, idx) => (
                                                        <Cell key={`c-${idx}`} fill={COLORS[idx % COLORS.length]} />
                                                    ))}
                                                </Pie>
                                                <Tooltip />
                                                <Legend /> 
                                            </PieChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="flex items-center justify-center h-full text-gray-400 italic">No skill data available</div>
                                    )}
                               </div>
                            </div>
                        </>
                    )}
                </main>
            </div>
        </div>
    );
}