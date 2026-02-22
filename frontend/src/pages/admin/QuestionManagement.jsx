import { Search, Filter, Edit, Trash2, Eye, Plus } from 'lucide-react';
import React, { useState, useEffect, useCallback } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { apiCall } from "../../services/apiService";
import { useAuth } from "../../context/AuthContext"; // ⭐️ Import useAuth

// Hook for Debounce
function useDebounce(value, delay) {
    const [debouncedValue, setDebouncedValue] = useState(value);
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);
        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);
    return debouncedValue;
}

// Colors for Pie Chart
const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function QuestionManagement() {

    const { user } = useAuth(); // ⭐️ Get logged-in user

    // --- State for Data ---
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [summaryData, setSummaryData] = useState({ total: 0, pieData: [] });
    const [filterOptions, setFilterOptions] = useState({ categories: [], positions: [], creators: [] });

    // --- State for Filtering ---
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [positionFilter, setPositionFilter] = useState("All");
    const [createdByFilter, setCreatedByFilter] = useState("All");
    const [sortBy, setSortBy] = useState("created_desc");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const pageSize = 8;

    const debouncedSearch = useDebounce(search, 300);

    // --- Fetch Main Question Data ---
    const fetchQuestions = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            if (debouncedSearch) params.set('search', debouncedSearch);
            if (categoryFilter !== "All") params.set('type', categoryFilter);
            if (positionFilter !== "All") params.set('positionId', positionFilter);

           

            params.set('sort', sortBy);
            params.set('page', page);
            params.set('limit', pageSize);

            const data = await apiCall({
                url: `/api/admin/questions?${params.toString()}`,
                method: "GET",
            });
            setQuestions(data.questions || []);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            setError(err.message || "Failed to fetch questions");
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch, categoryFilter, positionFilter, createdByFilter, sortBy, page, pageSize, user]);

    // --- Fetch Summary Data + Filter Options ---
    const fetchInitialData = useCallback(async () => {
        try {
            const data = await apiCall({
                url: "/api/admin/questions/meta",
                method: "GET",
            });

            setSummaryData({
                total: data.totalQuestions || 0,
                pieData: data.categoryDistribution || []
            });
            setFilterOptions({
                categories: data.availableCategories || [],
                positions: data.availablePositions || [],
                creators: data.availableCreators || []
            });
        } catch (err) {
            console.error("Failed to fetch meta data:", err);
        }
    }, []);

    // --- useEffects ---
    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    useEffect(() => {
        fetchQuestions();
    }, [fetchQuestions]);

    // --- State for Modals ---
    const [showEditModal, setShowEditModal] = useState(false);
    const [editing, setEditing] = useState(null); // Holds the question object being edited
    const [showViewModal, setShowViewModal] = useState(false);
    const [viewing, setViewing] = useState(null);
    const [showConfirmDelete, setShowConfirmDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);

    // --- CRUD Handlers ---
    const openAdd = () => {
        setEditing(null);
        setShowEditModal(true);
    };

    const openEdit = (q) => {
        setEditing(q);
        setShowEditModal(true);
    };

    const openView = (q) => {
        setViewing(q);
        setShowViewModal(true);
    };
    const confirmDelete = (q) => {
        setToDelete(q);
        setShowConfirmDelete(true);
    };

    const doDelete = async () => {
        if (!toDelete) return;
        try {
            await apiCall({
                url: `/api/admin/questions/${toDelete.id}`,
                method: "DELETE",
            });
            await fetchQuestions();
            await fetchInitialData();
            setShowConfirmDelete(false);
            setToDelete(null);
        } catch (err) {
            console.error("Failed to delete question:", err);
            alert(`Error: ${err.message || "Could not delete question."}`);
            setShowConfirmDelete(false);
        }
    };


    const handleSave = async (e) => {
        e.preventDefault();
        const f = e.target;

        const payload = {
            content: f.content.value.trim(),
            type: f.type.value,
            positionId: f.position.value,
            exampleAnswerShort: f.exampleAnswerShort.value.trim(),
            exampleAnswerLong: f.exampleAnswerLong.value.trim(),
        };

        try {
            if (editing) {
                // PUT request (Update)
                await apiCall({
                    url: `/api/admin/questions/${editing.id}`,
                    method: "PUT",
                    data: payload,
                });
            } else {
                // POST request (Create)
                const createPayload = {
                    ...payload,
                };
                await apiCall({
                    url: "/api/admin/questions",
                    method: "POST",
                    data: createPayload,
                });
            }
            await fetchQuestions();
            await fetchInitialData();
            setShowEditModal(false);
            setEditing(null);
        } catch (err) {
            console.error("Failed to save question:", err);
            alert(`Failed to save question: ${err.message || "Could not save question."}`);
        }
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">

            {/* Header (เหมือนเดิม) */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-800">Question Management</h1>
                    <p className="text-gray-500">จัดการคำถามสัมภาษณ์ทั้งหมดในระบบ</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={openAdd} className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700">
                        <Plus size={16} /> Add Question
                    </button>
                </div>
            </div>

            {/* ⭐️ 1. แก้ไข Layout: แยก Total Card ออกมา */}
            <div className="mb-4">
                <div className="bg-white p-4 rounded-lg shadow w-full "> {/* ให้กว้าง 1/3 บนจอใหญ่ */}
                    <p className="text-sm text-gray-500">Total Questions</p>
                    <p className="text-2xl font-bold">{summaryData.total}</p>
                </div>
            </div>

            {/* ⭐️ 1. แก้ไข Layout: ย้าย Chart ลงมาอยู่ใต้ Total Card */}
            <div className="mb-4">
                <div className="bg-white p-4 rounded-lg shadow">
                    <p className="text-sm font-medium text-gray-600 mb-2">Questions by Category</p>
                    {/* ⭐️ 2. ขยายกรอบ: เพิ่ม height */}
                    <div style={{ width: "100%", height: 280 }}> {/* เพิ่มความสูงตรงนี้ */}
                        <ResponsiveContainer>
                            {/* อาจจะปรับ margin ของ PieChart เพิ่มเติมได้ */}
                            <PieChart margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                                {/* ⭐️ 2. ขยายกรอบ: ลด outerRadius เล็กน้อยเผื่อ Label */}
                                <Pie
                                    dataKey="value"
                                    data={summaryData.pieData}
                                    nameKey="name"
                                    // cx="50%" cy="50%" // (Default คือตรงกลางอยู่แล้ว)
                                    outerRadius={90} // ลองลดขนาดวงกลมลงเล็กน้อย
                                    label // เปิดการแสดง label (ตัวเลข)
                                >
                                    {summaryData.pieData.map((entry, idx) => (
                                        <Cell key={`c-${idx}`} fill={COLORS[idx % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Controls (เหมือนเดิม) */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3 mb-4">
                {/* Search */}
                <div className="relative w-full lg:w-1/3">
                    <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                    <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="ค้นหาคำถาม..." className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-indigo-400" />
                </div>
                {/* Filters & Sort */}
                <div className="flex flex-wrap gap-2 items-center">
                    <div className="flex items-center gap-2">
                        <Filter size={16} className="text-gray-500" />
                        <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }} className="border border-gray-300 rounded-lg px-3 py-2">
                            <option value="All">All Categories</option>
                            {filterOptions.categories.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    <div>
                        <select value={positionFilter} onChange={(e) => { setPositionFilter(e.target.value); setPage(1); }} className="border border-gray-300 rounded-lg px-3 py-2">
                            <option value="All">All Positions</option>
                            {filterOptions.positions.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                        </select>
                    </div>
                    <div>
                        <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }} className="border border-gray-300 rounded-lg px-3 py-2">
                            <option value="created_desc">Newest first</option>
                            <option value="created_asc">Oldest first</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Table (เหมือนเดิม) */}
            <div className="overflow-x-auto bg-white rounded-lg shadow">
                <table className="min-w-full text-sm text-left text-gray-700">
                    <thead className="bg-indigo-100 text-gray-700 uppercase text-sm">
                        <tr>
                            <th className="px-4 py-3">ID</th>
                            <th className="px-4 py-3">Question</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Position</th>
                            <th className="px-4 py-3">Created At</th>
                            <th className="px-4 py-3 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {/* ... Loading / Error / Data Rows (เหมือนเดิม) ... */}
                        {!loading && !error && questions.map((q) => (
                            <tr key={q.id} className="border-b hover:bg-gray-50 transition">
                                <td className="px-4 py-3 font-medium">{q.id}</td>
                                <td className="px-4 py-3">{q.content}</td>
                                <td className="px-4 py-3">{q.type}</td>
                                <td className="px-4 py-3">{q.JobPosition?.title || 'N/A'}</td>
                                <td className="px-4 py-3">{new Date(q.createdAt).toLocaleDateString()}</td>
                                <td className="px-4 py-3 text-center flex justify-center gap-2">
                                    <button onClick={() => openView(q)} className="p-2 rounded-lg hover:bg-blue-100 text-blue-600"><Eye size={16} /></button>
                                    <button onClick={() => openEdit(q)} className="p-2 rounded-lg hover:bg-yellow-100 text-yellow-600"><Edit size={16} /></button>
                                    <button onClick={() => confirmDelete(q)} className="p-2 rounded-lg hover:bg-red-100 text-red-600"><Trash2 size={16} /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {!loading && !error && totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                    <p className="text-sm text-gray-600">Page {page} of {totalPages}</p>
                    <div className="flex items-center gap-2">
                        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 bg-white border rounded-lg disabled:opacity-50">Prev</button>
                        {/* Simple Page Number Input (Optional) */}
                        {/* <input type="number" value={page} onChange={(e) => setPage(Math.max(1, Math.min(totalPages, parseInt(e.target.value) || 1)))} className="w-12 text-center border rounded-lg py-1" /> */}
                        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 bg-white border rounded-lg disabled:opacity-50">Next</button>
                    </div>
                </div>
            )}


             {/* ⭐️ Add/Edit Modal (Updated) ⭐️ */}
             {showEditModal && (
                <div className="fixed inset-0 flex justify-center items-center z-50 p-4">
                    <div className="bg-white rounded-lg p-6 w-full max-w-3xl shadow-lg max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-semibold mb-4">{editing ? "Edit Question" : "Add Question"}</h2>
                        <form onSubmit={handleSave} className="space-y-4">
                            {/* Question Text */}
                            <div>
                                <label className="block text-sm font-medium mb-1">Question Text</label>
                                <textarea name="content" defaultValue={editing?.content || ""} required className="w-full border border-gray-300 rounded-lg px-3 py-2" rows={3} />
                            </div>

                            {/* Category and Position */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Category</label>
                                    <select name="type" defaultValue={editing?.type || filterOptions.categories[0]} className="w-full border border-gray-300 rounded-lg px-3 py-2">
                                        {filterOptions.categories.map((c) => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Position</label>
                                    <select name="position" defaultValue={editing?.positionId || filterOptions.positions[0]?.id} className="w-full border border-gray-300 rounded-lg px-3 py-2">
                                        {filterOptions.positions.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                                    </select>
                                </div>
                            </div>

                            {/* Sample Answer Short */}
                            <div>
                                <label className="block text-sm font-medium mb-1">Sample Answer (optional)</label>
                                <textarea name="exampleAnswerShort" defaultValue={editing?.exampleAnswerShort || ""} className="w-full border border-gray-300 rounded-lg px-3 py-2" rows={3} />
                            </div>

                            {/* Sample Answer Long */}
                            <div>
                                <label className="block text-sm font-medium mb-1">Sample Answer Long (STAR - optional)</label>
                                <textarea name="exampleAnswerLong" defaultValue={editing?.exampleAnswerLong || ""} className="w-full border border-gray-300 rounded-lg px-3 py-2" rows={5} />
                            </div>

                            {/* Buttons */}
                            <div className="flex justify-end gap-2 pt-4 border-t">
                                <button type="button" onClick={() => { setShowEditModal(false); setEditing(null); }} className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
{showViewModal && viewing && (
    <div className="fixed inset-0 flex justify-center items-center z-50 p-4">
        <div className="bg-white rounded-lg p-6 w-full max-w-3xl shadow-lg max-h-[90vh] overflow-y-auto">
            
            {/* Header and Close Button */}
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h2 className="text-xl font-semibold">Question Details (ID: {viewing.id})</h2>
                    <p className="text-sm text-gray-500">
                        Created by { (viewing.Creator?.firstName || viewing.Creator?.lastName) ? `${viewing.Creator.firstName || ''} ${viewing.Creator.lastName || ''}`.trim() : 'N/A' }
                        on {new Date(viewing.createdAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </p>
                </div>
                <button 
                    onClick={() => { setShowViewModal(false); setViewing(null); }} 
                    className="px-3 py-1 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                    Close
                </button>
            </div>

            <div className="space-y-6"> {/* Main Content Area */}
                
                {/* 1. Question Content */}
                <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Question</p>
                    <p className="font-semibold text-gray-800 bg-gray-50 p-3 rounded border whitespace-pre-wrap">
                        {viewing.content}
                    </p>
                </div>

                {/* 2. Category / Position */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-3 rounded border">
                        <p className="text-sm font-medium text-gray-500 mb-1">Category</p>
                        <p className="font-semibold text-gray-800">{viewing.type}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded border">
                        <p className="text-sm font-medium text-gray-500 mb-1">Position</p>
                        <p className ="font-semibold text-gray-800">{viewing.JobPosition?.title || 'N/A'}</p>
                    </div>
                </div>

        

                {/* 4. Sample Answers Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Short Answer */}
                    <div>
                        <p className="text-sm font-medium text-gray-500 mb-1">Sample Answer (Short)</p>
                        <div className="bg-gray-50 border p-3 rounded-lg whitespace-pre-wrap min-h-[80px]">
                            {viewing.exampleAnswerShort || <span className="text-gray-400">— N/A —</span>}
                        </div>
                    </div>
                    {/* Long Answer */}
                    <div>
                        <p className="text-sm font-medium text-gray-500 mb-1">Sample Answer (Long/STAR)</p>
                        <div className="bg-gray-50 border p-3 rounded-lg whitespace-pre-wrap min-h-[80px]">
                            {viewing.exampleAnswerLong || <span className="text-gray-400">— N/A —</span>}
                        </div>
                    </div>
                </div>

            </div> {/* End of space-y-6 */}
        </div>
    </div>
)}

            {/* Confirm Delete Modal */}
           {showConfirmDelete && toDelete && (
    <div className="fixed inset-0  flex justify-center items-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-lg">
            <h2 className="text-lg font-semibold mb-4 text-gray-800">Confirm Delete</h2>
            <p className="text-gray-600 mb-6">
                Are you sure you want to delete this question?
            </p>
            <div className="flex justify-end gap-3">
                <button
                    onClick={() => setShowConfirmDelete(false)}
                    className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
                >
                    Cancel
                </button>
                <button
                    onClick={doDelete}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                    Delete
                </button>
            </div>
        </div>
    </div>
)}
        </div>
    );
}