import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  Search,
  Filter,
  Plus,
  Eye,
  Edit,
  Trash2,
  ChevronDown,
  ChevronUp,
  Link as LinkIcon,
} from "lucide-react";
// ⭐️ 1. เพิ่ม 'Brush' เข้าไปใน import
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, Brush 
} from "recharts";
import { apiCall } from "../../services/apiService"; 

// Hook สำหรับ Debounce (เหมือนเดิม)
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
export default function JobPositionManagement() {
  
  // State สำหรับข้อมูล
  const [items, setItems] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summaryData, setSummaryData] = useState({ 
    totalPositions: 0, 
    totalCategories: 0, 
    positionsWithQuestions: 0,
    barData: [] 
  }); 
  const [filterOptions, setFilterOptions] = useState({ categories: [], creators: [] }); 

  // State สำหรับการกรอง
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [createdByFilter, setCreatedByFilter] = useState("All");
  const [sortBy, setSortBy] = useState("position_asc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 6;

  // Debounce search
  const debouncedSearch = useDebounce(search, 300);

  // Fetch ข้อมูลตำแหน่งงานหลัก
  const fetchPositions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (categoryFilter !== "All") params.set('category', categoryFilter);
      if (createdByFilter !== "All") params.set('creator', createdByFilter);
      params.set('sort', sortBy);
      params.set('page', page);
      params.set('limit', pageSize);

      const data = await apiCall({
        url: `/api/admin/positions?${params.toString()}`, 
        method: "GET",
      });
    
      setItems(data.positions || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message || "Failed to fetch positions");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, createdByFilter, sortBy, page, pageSize]);

  // Fetch ข้อมูลสรุป + Filter Options
  const fetchInitialData = useCallback(async () => {
    try {
      const data = await apiCall({
        url: "/api/admin/positions/meta", 
        method: "GET",
      });
    
      setSummaryData({
        totalPositions: data.totalPositions || 0,
        totalCategories: data.totalCategories || 0,
        positionsWithQuestions: data.positionsWithQuestions || 0,
        barData: data.questionDistribution || []
      });
      setFilterOptions({
        categories: data.availableCategories || [],
        creators: data.availableCreators || []
      });
    } catch (err) {
      console.error("Failed to fetch meta data:", err);
    }
  }, []);

// useEffects
  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    fetchPositions();
  }, [fetchPositions]);

  // ⭐️ (BONUS) เพิ่ม useEffect นี้เพื่อแก้ปัญหาการค้นหา (จากครั้งก่อน)
  // เมื่อผู้ใช้พิมพ์ค้นหาเสร็จ (debouncedSearch เปลี่ยน) ให้ Reset กลับไปหน้า 1
  useEffect(() => {
    setPage(1); 
  }, [debouncedSearch]);


  // State สำหรับ Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false); 
  const [assignTarget, setAssignTarget] = useState(null);      

  // CRUD Handlers
  const openAdd = () => { setEditing(null); setShowEditModal(true); };
  const openEdit = (it) => { setEditing(it); setShowEditModal(true); };
  const openView = (it) => { setViewing(it); setShowViewModal(true); };
  const confirmDelete = (it) => { setToDelete(it); setShowConfirmDelete(true); };

  const doDelete = async () => {
    if (!toDelete) return;
    try {
      await apiCall({
        url: `/api/admin/positions/${toDelete.id}`, 
        method: "DELETE",
      });
      await fetchPositions();
      await fetchInitialData();
      setShowConfirmDelete(false);
      setToDelete(null);
    } catch (err) {
      console.error("Failed to delete position:", err);
      alert(`Error: ${err.message || "Could not delete position."}`);
      setShowConfirmDelete(false);
    }
  };

  // ⭐️ 2. แก้ไข HandleSave (รับค่าใหม่)
  const handleSave = async (e) => {
    e.preventDefault();
    const f = e.target;
    
    // ✅ 2. แก้ไข HandleSave Skills (แปลง String กลับเป็น Array of Objects)
    const skillsString = f.skills.value.trim();
    // แปลง "React, JS" -> [{name: "React", level: 1}, {name: "JS", level: 1}]
    const skillsPayload = skillsString.split(',')
        .map(name => name.trim())
        .filter(name => name.length > 0)
        .map(name => ({ name: name, level: 1 })); // ใช้ level 1 เป็นค่าเริ่มต้น

    // ⭐️ ADD: แปลง Recommended Skills (String -> Array of strings)
    const recommendedSkillsString = f.recommendedSkills.value.trim();
    const recommendedSkillsPayload = recommendedSkillsString.split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    // ⭐️ ADD: แปลง Career Path (String -> Array of strings)
    const careerPathString = f.careerPath.value.trim();
    const careerPathPayload = careerPathString.split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const payload = {
      category: f.category.value.trim(),
      title: f.title.value.trim(), 
      description: f.description.value.trim(),
      skills: skillsPayload, // 👈 ใช้ตัวแปรที่แปลงแล้ว
      
      // ⭐️ ADD: เพิ่ม 3 field ใหม่ใน payload
      salaryRange: f.salaryRange.value.trim(),
      recommendedSkills: recommendedSkillsPayload,
      careerPath: careerPathPayload,
    };

    try {
      if (editing) {
        await apiCall({
          url: `/api/admin/positions/${editing.id}`, 
          method: "PUT",
          data: payload,
        });
      } else {
        await apiCall({
          url: "/api/admin/positions", 
          method: "POST",
          data: payload,
        });
      }
      await fetchPositions();
      await fetchInitialData();
      setShowEditModal(false);
      setEditing(null);
    } catch (err) {
      console.error("Failed to save position:", err);
      alert(`Error: ${err.message || "Could not save position."}`);
    }
  };

  // Assign Questions Handlers
  const openAssign = (it) => { setAssignTarget(it); setShowAssignModal(true); };
  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    const f = e.target;
    const questionIds = f.qids.value.split(",").map(id => parseInt(id.trim())).filter(Number.isInteger);

    if (questionIds.length === 0) {
        alert("Please enter valid, comma-separated question IDs.");
        return;
    }
    
    try {
        await apiCall({
            url: `/api/admin/positions/${assignTarget.id}/assign-questions`, 
            method: "POST",
            data: { questionIds }
        });
        alert(`Successfully assigned questions to ${assignTarget.position}.`);
        await fetchPositions(); 
        await fetchInitialData();
        setShowAssignModal(false); 
        setAssignTarget(null);
    } catch (err) {
        console.error("Failed to assign questions:", err);
        alert(`Error: ${err.message || "Could not assign questions."}`);
    }
  };

  // ✅ 2. แก้ไข HandleSave Skills (แปลง Array of Objects เป็น String สำหรับ defaultValue)
  const editingSkillsString = useMemo(() => {
    if (!editing || !Array.isArray(editing.skills)) return '';
    // แปลง [{name: "React", level: 5}, ...] -> "React, TypeScript, ..."
    return editing.skills.map(s => s.name).join(', '); 
  }, [editing]);

  // ⭐️ 1. เพิ่ม useMemo สำหรับ Field ใหม่ (Array -> String)
  const editingRecommendedSkillsString = useMemo(() => {
    if (!editing || !Array.isArray(editing.recommendedSkills)) return '';
    // e.g., ["Google Analytics", "SEO"] -> "Google Analytics, SEO"
    return editing.recommendedSkills.join(', ');
  }, [editing]);

  const editingCareerPathString = useMemo(() => {
    if (!editing || !Array.isArray(editing.careerPath)) return '';
    // e.g., ["Specialist", "Manager"] -> "Specialist, Manager"
    return editing.careerPath.join(', ');
  }, [editing]);


  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      
      {/* header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Job & Position Management</h1>
          <p className="text-gray-500">จัดการสายงานและตำแหน่งที่ระบบจะใช้ในการสุ่มคำถาม</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={openAdd} className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"><Plus size={16} /> Add Position</button>
        </div>
      </div>

      {/* ⭐️ 2. แก้ไข Layout: แยก Cards ออกมา */}
      {/* summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div className="bg-white p-3 rounded-lg shadow"><p className="text-sm text-gray-500">Total Positions</p><p className="text-xl font-bold">{summaryData.totalPositions}</p></div>
        <div className="bg-white p-3 rounded-lg shadow"><p className="text-sm text-gray-500">Total Categories</p><p className="text-xl font-bold">{summaryData.totalCategories}</p></div>
        <div className="bg-white p-3 rounded-lg shadow"><p className="text-sm text-gray-500">Positions with Questions</p><p className="text-xl font-bold">{summaryData.positionsWithQuestions}</p></div>
      </div>

      {/* ⭐️ 2. แก้ไข Layout: ย้าย Chart ลงมา + ⭐️ 3. เพิ่ม Brush */}
      {/* chart */}
      <div className="bg-white p-4 rounded-lg shadow mb-4">
        <p className="text-sm font-medium text-gray-600 mb-2">Questions by Position</p>
        {/* ⭐️ 3. เพิ่มความสูง (height) เพื่อให้ Brush ใช้งานได้ */}
        <div style={{ width: '100%', height: 250 }}> 
          <ResponsiveContainer>
  <BarChart data={summaryData.barData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
    <CartesianGrid strokeDasharray="3 3" />
    
    {/* ⭐️ 1. ซ่อนป้ายชื่อแกน X หลัก (เพราะมันจะบัง Brush) */}
    <XAxis dataKey="name" hide /> 
    
    <YAxis />
    <Tooltip />
    <Legend />
    
    {/* ⭐️ 2. Brush จะทำหน้าที่แสดงชื่อแทน */}
    <Brush dataKey="name" height={30} stroke="#3b82f6" />
    
    <Bar dataKey="questions" fill="#3b82f6" />
  </BarChart>
</ResponsiveContainer>
        </div>
      </div>

      {/* controls */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3 mb-4">
        {/* Search */}
        <div className="relative w-full lg:w-1/3">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="ค้นหาตำแหน่ง ชื่อสายงาน หรือทักษะ..." className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-indigo-400" />
        </div>
        {/* Filters & Sort */}
        <div className="flex gap-2 items-center">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-500" />
            {/* ⭐️ (BONUS) เพิ่ม setPage(1) เพื่อแก้ปัญหา Filter (จากครั้งก่อน) */}
            <select value={categoryFilter} onChange={(e)=>{ setCategoryFilter(e.target.value); setPage(1); }} className="border border-gray-300 rounded-lg px-3 py-2">
              <option value="All">All Categories</option>
              {filterOptions.categories.map(c=> <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            {/* ⭐️ (BONUS) เพิ่ม setPage(1) เพื่อแก้ปัญหา Filter (จากครั้งก่อน) */}
            <select value={createdByFilter} onChange={(e)=>{ setCreatedByFilter(e.target.value); setPage(1); }} className="border border-gray-300 rounded-lg px-3 py-2">
              <option value="All">All Creators</option>
              {filterOptions.creators.map(c=> <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            {/* ⭐️ (BONUS) เพิ่ม setPage(1) เพื่อแก้ปัญหา Filter (จากครั้งก่อน) */}
            <select value={sortBy} onChange={(e)=>{ setSortBy(e.target.value); setPage(1); }} className="border border-gray-300 rounded-lg px-3 py-2">
              <option value="position_asc">Position (A → Z)</option>
              <option value="position_desc">Position (Z → A)</option>
              <option value="questions_desc">Most questions</option>
              <option value="questions_asc">Least questions</option>
              <option value="created_desc">Newest</option>
              <option value="created_asc">Oldest</option>
            </select>
          </div>
        </div>
      </div>

     <div className="overflow-x-auto bg-white rounded-lg shadow">
        <table className="min-w-full text-sm text-left text-gray-700">
          <thead className="bg-indigo-100 text-gray-700 uppercase text-sm">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Position</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Skills</th>
              <th className="px-4 py-3">Questions</th>
              <th className="px-4 py-3">Created At</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
              {/* Loading / Error / No Data */}
            {loading && (
              <tr><td colSpan="8" className="text-center p-6 text-gray-500">Loading...</td></tr>
            )}
            {!loading && error && (
              <tr><td colSpan="8" className="text-center p-6 text-red-500">{error}</td></tr>
            )}
            {!loading && !error && items.length === 0 && (
              <tr><td colSpan="8" className="text-center p-6 text-gray-500">No positions found matching your criteria.</td></tr>
            )}
              {/* Map 'items' */}
            {!loading && !error && items.map(it=> (
              <tr key={it.id} className="border-b hover:bg-gray-50 transition">
                <td className="px-4 py-3 font-medium">{it.id}</td>
                <td className="px-4 py-3">{it.categoryName || it.category}</td> 
                <td className="px-4 py-3 font-medium">{it.title}</td>
                <td className="px-4 py-3 truncate max-w-xs">{it.description}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1 max-w-xs">
                    {Array.isArray(it.skills) && it.skills.length > 0 ? (
                      it.skills.slice(0, 3).map(skill => (
                        <span key={skill.name} className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs">
                          {skill.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-400 italic">No skills</span>
                    )}
                    {Array.isArray(it.skills) && it.skills.length > 3 && (
                      <span className="text-xs text-gray-500">(+{it.skills.length - 3})</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">{it.questionCount || 0}</td>
                <td className="px-4 py-3">{new Date(it.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-center flex justify-center gap-2">
                  <button onClick={() => openView(it)} className="p-2 rounded-lg hover:bg-blue-100 text-blue-600"><Eye size={16} /></button>
                  <button onClick={() => openEdit(it)} className="p-2 rounded-lg hover:bg-yellow-100 text-yellow-600"><Edit size={16} /></button>
                  <button onClick={() => confirmDelete(it)} className="p-2 rounded-lg hover:bg-red-100 text-red-600"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* pagination */}
      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-gray-600">Page {page} of {totalPages}</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page === 1} className="px-3 py-1 bg-white border rounded-lg disabled:opacity-50">Prev</button>
            <div className="inline-flex items-center border rounded-lg overflow-hidden">
              <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page === 1} className="px-3 py-1 disabled:opacity-50"><ChevronDown size={14} /></button>
              <div className="px-3 py-1 bg-gray-50">{page}</div>
              <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page === totalPages} className="px-3 py-1 disabled:opacity-50"><ChevronUp size={14} /></button>
            </div>
            <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page === totalPages} className="px-3 py-1 bg-white border rounded-lg disabled:opacity-50">Next</button>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 flex justify-center items-center z-50"> 
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl shadow-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold mb-4">{editing? 'Edit Position' : 'Add Position'}</h2>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <select name="category" defaultValue={editing?.categoryName || filterOptions.categories[0]} required className="w-full border border-gray-300 rounded-lg px-3 py-2">
                    {filterOptions.categories.map(c=> <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Position</label>
                  <input name="title" defaultValue={editing?.title || ''} required className="w-full border border-gray-300 rounded-lg px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea name="description" defaultValue={editing?.description || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2" rows={3} />
              </div>
              <div>
                  <label className="block text-sm font-medium mb-1">Skills (comma separated)</label>
                  <input name="skills" defaultValue={editingSkillsString} className="w-full border border-gray-300 rounded-lg px-3 py-2" placeholder="e.g. React, Node.js, SQL" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Salary Range</label>
                <input 
                  name="salaryRange" 
                  defaultValue={editing?.salaryRange || ''} 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2" 
                  placeholder="e.g. 45,000 - 70,000 THB"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Recommended Skills (comma separated)</label>
                <input 
                  name="recommendedSkills" 
                  defaultValue={editingRecommendedSkillsString} 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2" 
                  placeholder="e.g. Google Analytics, SEO, Content Marketing"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Career Path (comma separated)</label>
                <textarea 
                  name="careerPath" 
                  defaultValue={editingCareerPathString} 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2" 
                  rows={2}
                  placeholder="e.g. Specialist, Manager, Senior Manager"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={()=>{setShowEditModal(false); setEditing(null);}} className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && viewing && (
        <div className="fixed inset-0 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-semibold">Position Details</h2>
                <p className="text-sm text-gray-500">{viewing.id} — Created by {viewing.creatorName || viewing.createdBy} on {new Date(viewing.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <button onClick={()=>{setShowViewModal(false); setViewing(null);}} className="px-3 py-1 bg-gray-100 rounded-lg">Close</button>
              </div>
            </div>
            <div className="mb-4">
              <p className="text-sm text-gray-500">Position</p>
              <p className="font-medium text-lg">{viewing.title}</p>
              <p className="text-sm text-gray-500 mt-2">{viewing.description}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-500 mb-2">Skills</p>
                <div className="flex flex-wrap gap-1">
                  {Array.isArray(viewing.skills) && viewing.skills.length > 0 ? (
                    viewing.skills.map(skill => (
                      <span key={skill.name} className="px-2 py-1 bg-gray-200 text-gray-800 rounded-lg text-sm">
                        {skill.name} {skill.level ? `(Lvl ${skill.level})` : ''}
                      </span>
                    ))
                  ) : (
                    <span className="text-gray-400 italic">No skills</span>
                  )}
                </div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-500">Questions Count</p>
                <p className="font-medium">{viewing.questionCount || 0}</p>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Confirm Delete */}
      {showConfirmDelete && toDelete && (
        <div className="fixed inset-0 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-lg">
            <h3 className="text-lg font-semibold mb-2">Confirm delete</h3>
            <p className="text-sm text-gray-600 mb-4">Are you sure you want to delete the position <span className="font-medium">{toDelete.title}</span>?</p>
            <div className="flex justify-end gap-2">
              <button onClick={()=>setShowConfirmDelete(false)} className="px-3 py-2 bg-gray-200 rounded-lg">Cancel</button>
              <button onClick={doDelete} className="px-3 py-2 bg-red-600 text-white rounded-lg">Delete</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}