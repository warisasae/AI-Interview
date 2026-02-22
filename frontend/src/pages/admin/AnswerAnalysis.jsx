import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Search, Filter, Eye, Edit, Trash2, Download, ChevronDown, ChevronUp, FileText, List } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar, Cell, PieChart, Pie, Legend, CartesianGrid, Brush } from "recharts";
import { apiCall } from "../../services/apiService"; 
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

export default function AdminAnswerAnalysis() {
  
  // --- (States: สำหรับข้อมูลและ UI) ---
  const [records, setRecords] = useState([]); // ❗️ ข้อมูลตาราง (ที่แบ่งหน้าแล้ว)
  const [loading, setLoading] = useState(true); // ❗️ กำลังโหลดตาราง
  const [loadingSummary, setLoadingSummary] = useState(true); // ❗️ กำลังโหลด Charts
  const [error, setError] = useState(null);

  // ❗️ ข้อมูล Charts/Stats
  const [summary, setSummary] = useState({ total: 0, avgScore: 0, topScore: 0, pending: 0, avgByPosition: [], trendData: [], skillDist: [] });
  // ❗️ ตัวเลือก Dropdown (ตำแหน่งงาน)
  const [filterOptions, setFilterOptions] = useState({ positions: [] });

  // --- (States: สำหรับ Filters, Sort, Page) ---
  const [search, setSearch] = useState("");
  const [questionType, setQuestionType] = useState("all"); // all / single / group
  const [positionFilter, setPositionFilter] = useState("All");
  const [minScore, setMinScore] = useState(0);
  const [sortBy, setSortBy] = useState("date_desc");
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const [totalPages, setTotalPages] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  // --- (States: สำหรับ Modals) ---
  const [showView, setShowView] = useState(false);
  const [viewing, setViewing] = useState(null); // ❗️ ข้อมูลสำหรับ Modal (ที่ดึงจาก API)
const [loadingModal, setLoadingModal] = useState(false);
const [loadingEditModal, setLoadingEditModal] = useState(false); // ⭐️ เพิ่มบรรทัดนี้
const [activeSubIndex, setActiveSubIndex] = useState(0); 
  const [showEdit, setShowEdit] = useState(false);
  const [editing, setEditing] = useState(null); // ❗️ ข้อมูลดิบ (จากตาราง) สำหรับ Edit
  const [showDelete, setShowDelete] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [showDownload, setShowDownload] = useState(false); // (Modal placeholder)

  // --- (Data Fetching: 1. ดึงข้อมูล Summary/Charts) ---
  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      // ❗️ เรียก API (GET /api/admin/analysis/summary)
      const res = await apiCall.get('/api/admin/analysis/summary');
      setSummary(res);
      setFilterOptions({ positions: res.availablePositions || [] });
    } catch (err) {
      console.error("Failed to load summary", err);
      setError(err.message || "Failed to load summary data");
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  // --- (Data Fetching: 2. ดึงข้อมูลตาราง (Records)) ---
  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // ❗️ ส่ง Filters ทั้งหมดไปเป็น Query Params
      const params = {
        page,
        pageSize,
        sortBy,
        questionType,
        positionFilter,
        minScore,
        search: debouncedSearch,
      };
      // ❗️ เรียก API (GET /api/admin/analysis)
      const res = await apiCall.get('/api/admin/analysis', { params });
      
      setRecords(res.records); 
      setTotalPages(res.totalPages);
      
    } catch (err) {
      console.error("Failed to load records", err);
      setError(err.message || "Failed to load records");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, sortBy, questionType, positionFilter, minScore, debouncedSearch]);

  // --- (Data Fetching: 3. เรียกใช้งาน) ---
  
  // ❗️ เรียก Summary 1 ครั้งตอนเปิดหน้า
  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  // ❗️ เรียก Records ทุกครั้งที่ Filter, Page, หรือ Search (debounce) เปลี่ยน
  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  // ❗️ (ลบ useMemo (filtered, sorted, paginated) ของเก่าออก)
  
  // --- (Handlers: 1. จัดการ Modal) ---
  
  const handleView = async (r) => {
    setShowView(true);
    setLoadingModal(true);
    setViewing(null); // เคลียร์ข้อมูลเก่า
    setActiveSubIndex(0);
    try {
      // ❗️ เรียก API (GET /api/admin/analysis/:id)
      const res = await apiCall.get(`/api/admin/analysis/${r.id}`);
      setViewing(res);// ❗️ ใส่ข้อมูลละเอียดที่ได้จาก API
    } catch (err) {
      console.error("Failed to fetch details", err);
      setShowView(false); // ปิด Modal ถ้า Error
    } finally {
      setLoadingModal(false);
    }
  };

  const handleEdit = async (r) => { 
    // 1. ถ้าเป็น Group, ไม่ต้องทำอะไร (เหมือนเดิม)
    if (r.type === 'group') {
        setEditing(r); // (แค่ตั้งค่า r เพื่อให้ Modal แสดงข้อความ Error)
        setShowEdit(true);
        return;
    }

    // 2. ถ้าเป็น Single, ให้ดึงข้อมูลก่อน
    setShowEdit(true);
    setLoadingEditModal(true);
    setEditing(null); // เคลียร์ข้อมูลเก่า
    try {
        // ❗️ เรียก API (GET /api/admin/analysis/:id)
        const res = await apiCall.get(`/api/admin/analysis/${r.id}`);
         setEditing(res);
    } catch (err) {
        console.error("Failed to fetch details for editing", err);
        setShowEdit(false); // ปิด Modal ถ้า Error
    } finally {
        setLoadingEditModal(false);
    }
};
  
  const handleDelete = (r) => { 
    setToDelete(r); 
    setShowDelete(true); 
  };

  // --- (Handlers: 2. จัดการ Actions (Delete, Edit, Export)) ---
  
  const doDelete = async () => {
    if (!toDelete) return;
    try {
      // ❗️ เรียก API (DELETE /api/admin/analysis/:id)
      await apiCall.delete(`/api/admin/analysis/${toDelete.id}`);
      setShowDelete(false);
      setToDelete(null);
      // ❗️ ดึงข้อมูลใหม่
      fetchRecords(); 
      fetchSummary(); 
    } catch (err) {
      alert("Failed to delete record: " + err.message);
      console.error("Delete failed", err);
    }
  };


  // ❗️ (ลบ const groupAvgData = useMemo(...) ออก)

  return (
    <div className="p-6 bg-gray-50 min-h-screen">

      {/* header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Answer Analysis</h1>
          <p className="text-gray-500">รองรับทั้งคำถามเดี่ยวและชุดคำถาม (Group of 5)</p>
        </div>

      </div>

      {/* summary cards */}
      {/* ❗️ (ถ้า loadingSummary ให้ซ่อนไว้) */}
      {!loadingSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
          <div className="bg-white p-3 rounded-lg shadow"><p className="text-sm text-gray-500">Total Interviews</p><p className="text-xl font-bold">{summary.total}</p></div>
          <div className="bg-white p-3 rounded-lg shadow"><p className="text-sm text-gray-500">Average Score</p><p className="text-xl font-bold">{summary.avgScore}</p></div>
          <div className="bg-white p-3 rounded-lg shadow"><p className="text-sm text-gray-500">Top Score</p><p className="text-xl font-bold">{summary.topScore}</p></div>
        </div>
      )}

      {/* charts */}
      {/* ❗️ (ถ้า loadingSummary ให้ซ่อนไว้) */}
      {!loadingSummary && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          {/* Chart 1: Avg Score by Position */}
          <div className="bg-white p-3 rounded-lg shadow col-span-1">
            <p className="text-sm text-gray-500 mb-2">Avg Score by Position</p>
            <div style={{width:'100%', height:220}}>
              <ResponsiveContainer>
                <BarChart data={summary.avgByPosition} margin={{left:0,right:0}}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="position" />
                  <YAxis />
                  <Tooltip />
                  {/* ⭐️ เพิ่มตัวเลื่อนที่นี่ ⭐️ */}
                  <Brush dataKey="position" height={20} stroke="#3b82f6" />
                  <Bar dataKey="avg" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          {/* Chart 2: Interview Trend */}
          <div className="bg-white p-3 rounded-lg shadow col-span-1">
            <p className="text-sm text-gray-500 mb-2">Interview Trend</p>
            <div style={{width:'100%', height:220}}>
              <ResponsiveContainer>
                <LineChart data={summary.trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  {/* ⭐️ เพิ่มตัวเลื่อนที่นี่ ⭐️ */}
                  <Brush dataKey="date" height={20} stroke="#10b981" />
                  <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          {/* Chart 3: Skill Distribution */}
        </div>
      )}

      {/* controls */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3 mb-4">
        {/* Search */}
        <div className="relative w-full lg:w-1/3">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="ค้นหาชื่อผู้ใช้ คำถาม หรือทักษะ..." className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-indigo-400" />
        </div>

        <div className="flex gap-2 items-center">
          {/* Filter: Type */}
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-500" />
            <select value={questionType} onChange={(e)=>{ setQuestionType(e.target.value); setPage(1); }} className="border border-gray-300 rounded-lg px-3 py-2">
              <option value="all">All Types</option>
              <option value="single">Single Question</option>
              <option value="group">Group of 5</option>
            </select>
          </div>
          {/* Filter: Position */}
          <div className="flex items-center gap-2">
            <select value={positionFilter} onChange={(e)=>{ setPositionFilter(e.target.value); setPage(1); }} className="border border-gray-300 rounded-lg px-3 py-2">
              <option value="All">All Positions</option>
              {filterOptions.positions.map(p=> <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          {/* Filter: Min Score */}
          <div>
            <input type="number" min={0} max={300} value={minScore} onChange={(e)=>{setMinScore(Number(e.target.value)); setPage(1);}} className="border border-gray-300 rounded-lg px-3 py-2 w-28" placeholder="Min score" />
          </div>
          {/* Sort */}
          <div>
            <select value={sortBy} onChange={(e)=>{setSortBy(e.target.value); setPage(1);}} className="border border-gray-300 rounded-lg px-3 py-2">
              <option value="date_desc">Newest</option>
              <option value="date_asc">Oldest</option>
              <option value="score_desc">Highest score</option>
              <option value="score_asc">Lowest score</option>
            </select>
          </div>
        </div>
      </div>

      {/* table */}
      <div className="overflow-x-auto bg-white rounded-lg shadow">
        <table className="min-w-full text-sm text-left text-gray-700">
          <thead className="bg-indigo-100 text-gray-700 uppercase text-sm">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Position</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Question / Group</th>
              <th className="px-4 py-3">Total Score</th>
              <th className="px-4 py-3">Skills</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
  {loading && (
    <tr><td colSpan="8" className="text-center p-6 text-gray-500">Loading...</td></tr>
  )}
  {!loading && error && (
    <tr><td colSpan="8" className="text-center p-6 text-red-500">{error}</td></tr>
  )}
  {!loading && !error && records.length === 0 && (
    <tr><td colSpan="8" className="text-center p-6 text-gray-500">No records found matching your criteria.</td></tr>
  )}
  {!loading && !error && records.map(r => (
    <tr key={r.id} className="border-b hover:bg-gray-50 transition">
      <td className="px-4 py-3 font-medium">{r.userName || r.user}</td>
      <td className="px-4 py-3">{r.positionName || r.position}</td>
      <td className="px-4 py-3">{new Date(r.date).toLocaleDateString()}</td>
      <td className="px-4 py-3">{r.type === 'single' ? 'Single' : 'Group (5)'}</td>
      <td className="px-4 py-3 w-1/4">{r.type === 'single' ? r.question : r.groupName}</td>
      <td className="px-4 py-3">{r.total}</td>
      <td className="px-4 py-3">{(r.skills||[]).join(', ')}</td>
      <td className="px-4 py-3 text-center flex justify-center gap-2">
        <button onClick={()=>handleView(r)} className="p-2 rounded-lg hover:bg-blue-100 text-blue-600"><Eye size={16} /></button>
        <button onClick={()=>handleDelete(r)} className="p-2 rounded-lg hover:bg-red-100 text-red-600"><Trash2 size={16} /></button>
      </td>
      {/* ❗️❗️ สังเกต: ไม่มี { " " } ลอยๆ อยู่ตรงนี้แล้ว ❗️❗️ */}
    </tr>
  ))}
</tbody>
        </table>
      </div>

      {/* pagination */}
      <div className="flex items-center justify-between mt-4">
        <p className="text-sm text-gray-600">Page {page} of {totalPages}</p>
        <div className="flex items-center gap-2">
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page === 1} className="px-3 py-1 bg-white border rounded-lg disabled:opacity-50">Prev</button>
          <div className="inline-flex items-center border rounded-lg overflow-hidden">
            <span className="px-3 py-1 bg-gray-50">{page}</span>
          </div>
          <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page === totalPages} className="px-3 py-1 bg-white border rounded-lg disabled:opacity-50">Next</button>
        </div>
      </div>

      {/* View Modal (supports group with tabs) */}
      {showView && (
        <div className="fixed inset-0  flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-3xl shadow-lg">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-semibold">Analysis Detail</h2>
                {/* ❗️ แสดงข้อมูลจาก state 'viewing' (ถ้ามี) */}
                {viewing && (
                  <p className="text-sm text-gray-500">{viewing.userName} — {viewing.positionName} — {new Date(viewing.date).toLocaleDateString()}</p>
                )}
              </div>
              <div>
                <button onClick={()=>{setShowView(false); setViewing(null);}} className="px-3 py-1 bg-gray-100 rounded-lg">Close</button>
              </div>
            </div>
            {loadingModal && (
              <div className="text-center p-12 text-gray-500">Loading details...</div>
            )}
            {!loadingModal && viewing && (
              <>
                {viewing.type === 'group' ? (
                  <div>
                    <div className="mb-3 flex gap-2 flex-wrap">
                      {(viewing.subQuestions || []).map((sq, idx) => (
                        <button key={sq.qid} onClick={()=>setActiveSubIndex(idx)} className={`px-3 py-1 rounded-lg ${activeSubIndex===idx? 'bg-indigo-600 text-white':'bg-gray-100 text-gray-700'}`}>Q{idx+1}</button>
                      ))}
                    </div>
                    {viewing.subQuestions && viewing.subQuestions[activeSubIndex] && (
                      <div>
                        <p className="text-sm text-gray-500">Question</p>
                        <p className="font-medium">{viewing.subQuestions[activeSubIndex].question}</p>

                        <div className="mt-3">
                          <p className="text-sm text-gray-500">Answer</p>
                          <div className="bg-gray-50 p-3 rounded-lg">{viewing.subQuestions[activeSubIndex].answer}</div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                          <div className="bg-white p-3 rounded-lg shadow">
                            <p className="text-sm text-gray-500">Technical (1-5)</p>
                            <p className="text-2xl font-bold">{viewing.subQuestions[activeSubIndex].scores?.technical}</p>
                          </div>
                          <div className="bg-white p-3 rounded-lg shadow">
                            <p className="text-sm text-gray-500">Communication (1-5)</p>
                            <p className="text-2xl font-bold">{viewing.subQuestions[activeSubIndex].scores?.communication}</p>
                          </div>
                          <div className="bg-white p-3 rounded-lg shadow">
                            <p className="text-sm text-gray-500">Confidence (1-5)</p>
                            <p className="text-2xl font-bold">{viewing.subQuestions[activeSubIndex].scores?.confidence}</p>
                          </div>
                        </div>

                        <div className="mt-4">
                          <p className="text-sm text-gray-500">Insights</p>
                          <div className="bg-white border p-3 rounded-lg">{viewing.subQuestions[activeSubIndex].insights}</div>
                        </div>

                        {/* ❗️ ใช้ groupAvgData จาก API (Backend) */}
                        <div className="mt-6 bg-white p-3 rounded-lg shadow">
                          <p className="text-sm text-gray-500 mb-2">Group: Score per question (1-15)</p>
                          <div style={{width:'100%', height:200}}>
                            <ResponsiveContainer>
                              <BarChart data={viewing.groupAvgData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="questionIndex" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="avgScore" fill="#3b82f6" />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                      </div>
                    )}

                  </div>
                ) : (
                  <div>
                    <div className="mb-4">
                      <p className="text-sm text-gray-500">Question</p>
                      <p className="font-medium">{viewing.question}</p>
                    </div>

                    <div className="mb-4">
                      <p className="text-sm text-gray-500">Answer</p>
                      <div className="bg-gray-50 p-3 rounded-lg">{viewing.answer}</div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="bg-white p-3 rounded-lg shadow">
                        <p className="text-sm text-gray-500">Technical (1-5)</p>
                        <p className="text-2xl font-bold">{viewing.scores?.technical}</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg shadow">
                        <p className="text-sm text-gray-500">Communication (1-5)</p>
                        <p className="text-2xl font-bold">{viewing.scores?.communication}</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg shadow">
                        <p className="text-sm text-gray-500">Confidence (1-5)</p>
                        <p className="text-2xl font-bold">{viewing.scores?.confidence}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm text-gray-500">Insights</p>
                      <div className="bg-white border p-3 rounded-lg">{viewing.insights}</div>
                    </div>
                  </div>
                )}
              </>
            )}
            
          </div>
        </div>
      )}
      {showEdit && (
        <div className="fixed inset-0  flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl shadow-lg">
            <h2 className="text-xl font-semibold mb-4">Edit Analysis</h2>
            
            {/* ⭐️ 1. แสดง Loading Spinner ขณะดึงข้อมูล */}
            {loadingEditModal && (
              <div className="text-center p-12 text-gray-500">
                Loading data for editing...
              </div>
            )}
            {!loadingEditModal && editing && (
              <>
                {/* (คำเตือนถ้าพยายามแก้ Group) */}
                {editing.type === 'group' && (
                  <p className="text-red-500">Editing group analysis is not supported. Only single questions can be edited.</p>
                )}

                {/* (Form onSubmit จะเรียก API) */}
                <form onSubmit={async (e)=>{ 
                 e.preventDefault(); 
                  
                  if(editing.type==='single'){ 
                    const f = e.target;
                    const payload = { 
                      answer: f.answer.value, 
                      scores:{ // ❗️ คะแนน 1-5
                        technical: Number(f.technical.value), 
                        communication: Number(f.communication.value), 
                        confidence: Number(f.confidence.value) 
                      }, 
                      insights: f.insights.value 
                    };
                    
                    try {
                      // ❗️ เรียก API (PUT /api/admin/analysis/:id)
                      await apiCall.put(`/api/admin/analysis/${editing.id}`, payload);
                      setShowEdit(false); 
                      setEditing(null);
                      fetchRecords(); // ❗️ ดึงข้อมูลใหม่
                      fetchSummary(); // ❗️ ดึง Summary ใหม่
                    } catch (err) {
                       alert("Failed to update: " + err.message);
                    }
                    
                } else {
                    // ถ้าเป็น group ให้ปิดไปเฉยๆ
                    setShowEdit(false); 
                    setEditing(null);
                  }
                }} className="space-y-3">
                  <fieldset disabled={editing.type === 'group'}>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Answer</label>
                      {/* ⭐️ ใช้ defaultValue จาก state 'editing' ที่ดึงมาจาก API */}
                      <textarea name="answer" defaultValue={editing.answer || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2" rows={4} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">Technical (1-5)</label>
                        <input name="technical" type="number" min={0} max={5} defaultValue={editing.scores?.technical || 0} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">Communication (1-5)</label>
                        <input name="communication" type="number" min={0} max={5} defaultValue={editing.scores?.communication || 0} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
                      </div>
                  _    <div>
                        <label className="block text-sm text-gray-600 mb-1">Confidence (1-5)</label>
                        <input name="confidence" type="number" min={0} max={5} defaultValue={editing.scores?.confidence || 0} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm text-gray-600 mb-1">AI Insights</label>
                      <textarea name="insights" defaultValue={editing.insights || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2" rows={3} />
                    </div>
                  </fieldset>

                  <div className="flex justify-end gap-2 pt-3">
                    <button type="button" onClick={()=>{setShowEdit(false); setEditing(null);}} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                    <button type="submit" disabled={editing.type === 'group'} className="px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">Save</button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
      {showDelete && toDelete && (
        <div className="fixed inset-0  flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-lg">
            <h3 className="text-lg font-semibold mb-2">Confirm delete</h3>
            <p className="text-sm text-gray-600 mb-4">Delete analysis for <span className="font-medium">{toDelete.userName || toDelete.user}</span> ?</p>
            <div className="flex justify-end gap-2">
              <button onClick={()=>setShowDelete(false)} className="px-3 py-2 bg-gray-200 rounded-lg">Cancel</button>
              {/* ❗️ เรียก doDelete (ซึ่งจะเรียก API) */}
              <button onClick={doDelete} className="px-3 py-2 bg-red-600 text-white rounded-lg">Delete</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}