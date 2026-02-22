import React, { useState, useEffect, useCallback } from 'react';
import { PieChart, Pie, Cell, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip,Legend, ResponsiveContainer } from 'recharts';
import { Search, Trash2, Eye, CheckCircle, XCircle, Download } from 'lucide-react';
import { apiCall } from '../../services/apiService';

// สีสำหรับ Pie Chart
const COLORS = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0'];

const FeedbackManagement = () => {
    // --- 1. ⭐️ State สำหรับข้อมูล ---
    const [feedbacks, setFeedbacks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [summary, setSummary] = useState({ 
        total: 0, 
        pending: 0, 
        resolved: 0, 
        bugs: 0, 
        suggestions: 0,
        typeDistribution: [],
        trendData: []
    });

    // --- 2. ⭐️ State สำหรับ Filter ---
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedType, setSelectedType] = useState('All');
    const [selectedStatus, setSelectedStatus] = useState('All');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const pageSize = 10; 

    // --- 3. ⭐️ Modal States ---
    const [modalOpen, setModalOpen] = useState(false);
    const [currentFeedback, setCurrentFeedback] = useState(null);

    // --- 4. ⭐️ Fetch Data Functions ---
    const fetchFeedback = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            if (searchTerm) params.set('search', searchTerm);
            
            // 🔑 [FIX/Clean-up] เปลี่ยนชื่อพารามิเตอร์ให้ตรงกับที่ Backend (feedbackController.js) รับ:
            if (selectedType !== 'All') params.set('typeFilter', selectedType); // Backend รับ typeFilter
            if (selectedStatus !== 'All') params.set('statusFilter', selectedStatus); // Backend รับ statusFilter
            
            params.set('page', page);
            params.set('pageSize', pageSize); // Backend รับ pageSize (ไม่ได้ใช้ 'limit')

            const data = await apiCall({
                url: `/api/admin/feedback?${params.toString()}`,
                method: 'GET',
            });
            
            setFeedbacks(data.feedbacks || []);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            setError(err.message || 'Failed to fetch feedback records');
        } finally {
            setLoading(false);
        }
    }, [searchTerm, selectedType, selectedStatus, page, pageSize]); // Dependency ครบถ้วน

    const fetchSummary = useCallback(async () => {
        try {
            const data = await apiCall({
                url: '/api/admin/feedback/summary',
                method: 'GET',
            });
            
            setSummary(data);
        } catch (err) {
            console.error('Failed to fetch summary:', err);
        }
    }, []);

    // --- 5. ⭐️ useEffects ---
    useEffect(() => {
        fetchSummary();
    }, [fetchSummary]);

    // 🔑 [แก้ไข] useEffect หลัก: ให้ Trigger เมื่อตัวแปร filter เปลี่ยน (ไม่ต้องห่อ fetchFeedback)
    useEffect(() => {
        // 🚨 [แก้ไข] เรียกใช้ fetchFeedback() โดยตรง และให้ dependency array จัดการ
        fetchFeedback(); 
    }, [fetchFeedback]); // 💡 fetchFeedback ถูกสร้างใหม่เมื่อ dependency ภายในเปลี่ยน

    // --- 6. ⭐️ Handlers (เชื่อม API และ Filter Logic) ---
    
    // 🔑 [NEW] Handler สำหรับการกด Search หรือ Enter
    const handleSearch = () => {
        // 💡 เมื่อมีการค้นหา ให้รีเซ็ตหน้าและเรียก fetchFeedback
        setPage(1); 
        // fetchFeedback จะถูกเรียกผ่าน useEffect เพราะ searchTerm เป็น dependency ของ fetchFeedback
    };

    // 🔑 [NEW] Handler สำหรับการเปลี่ยน Filter (Type/Status)
    const handleFilterChange = (setter, value) => {
        setter(value);
        setPage(1); // 💡 กลับไปหน้าแรกเสมอเมื่อเปลี่ยน filter
        // fetchFeedback จะถูกเรียกผ่าน useEffect โดยอัตโนมัติ
    };


    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this feedback?')) return;
        try {
            await apiCall({
                url: `/api/admin/feedback/${id}`,
                method: 'DELETE',
            });
            await fetchFeedback();
            await fetchSummary();
        } catch (err) {
            alert(`Error deleting feedback: ${err.message}`);
        }
    };
    
    const openModal = fb => { setCurrentFeedback(fb); setModalOpen(true); };
    const closeModal = () => { setCurrentFeedback(null); setModalOpen(false); };
    
    const updateStatus = async (status) => {
        if (!currentFeedback) return;
        try {
            await apiCall({
                url: `/api/admin/feedback/${currentFeedback.id}`,
                method: 'PUT',
                data: { status, handledBy: 'Admin' }
            });
            await fetchFeedback();
            await fetchSummary();
            closeModal();
        } catch (err) {
            alert(`Error updating status: ${err.message}`);
        }
    };
    
    const exportCSV = async () => {
        try {
            const params = new URLSearchParams();
            if (searchTerm) params.set('search', searchTerm);
            if (selectedType !== 'All') params.set('type', selectedType);
            if (selectedStatus !== 'All') params.set('status', selectedStatus);

            const csvData = await apiCall({
                url: `/api/admin/feedback/export?${params.toString()}`,
                method: "GET",
            });

            const blob = new Blob([csvData], { type: "text/csv" }); 
            const url = URL.createObjectURL(blob); 
            const a = document.createElement("a"); 
            a.href = url; 
            a.download = "feedback_export.csv"; 
            a.click(); 
            URL.revokeObjectURL(url);
        } catch (err) {
            alert(`Error exporting CSV: ${err.message}`);
        }
    };


    // --- 7. ⭐️ JSX (ส่วนที่แสดงผล) ---
    const feedbackTypeData = summary.typeDistribution.length > 0 ? summary.typeDistribution : [{ name: 'No Data', value: 1 }];

    return (
        <div className="p-6 bg-gray-50 min-h-screen font-sans">
             <div className="mb-6">
                 <h1 className="text-2xl font-semibold text-gray-800">Feedback Management</h1>
                 <p className="text-gray-500">จัดการและติดตามข้อเสนอแนะและรายงานปัญหาจากผู้ใช้งาน</p>
             </div>
            
            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-6">
                <div className="bg-white p-4 rounded-xl shadow-md text-center text-gray-700">💬 Total: <p className="font-bold text-xl">{summary.total}</p></div>
                <div className="bg-white p-4 rounded-xl shadow-md text-center text-green-700">🟢 Pending: <p className="font-bold text-xl">{summary.pending}</p></div>
                <div className="bg-white p-4 rounded-xl shadow-md text-center text-indigo-700">✅ Resolved: <p className="font-bold text-xl">{summary.resolved}</p></div>
                <div className="bg-white p-4 rounded-xl shadow-md text-center text-red-700">🚨 Bugs: <p className="font-bold text-xl">{summary.bugs}</p></div>
                <div className="bg-white p-4 rounded-xl shadow-md text-center text-yellow-700">💡 Suggestions: <p className="font-bold text-xl">{summary.suggestions}</p></div>
            </div>

            {/* Search & Filter */}
            <div className="flex flex-wrap items-center mb-4 space-x-2 bg-white p-3 rounded-xl shadow-md">
                <div className="flex items-center w-full sm:w-1/3 bg-gray-50 p-2 rounded">
                    <Search size={16} className="text-gray-500 mr-2" />
                    <input 
                        type="text" 
                        placeholder="Search User, Email, or Message..." 
                        value={searchTerm} 
                        onChange={e => setSearchTerm(e.target.value)} 
                        onKeyPress={e => {
                            if (e.key === 'Enter') handleSearch();
                        }}
                        className="w-full outline-none bg-gray-50" 
                    />
                     {/* 🔑 [แก้ไข] ปุ่ม Search ชัดเจน */}
                    <button 
                        onClick={handleSearch} 
                        className="ml-2 px-3 py-1 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 font-medium text-sm"
                    >
                        Search
                    </button>
                </div>
                
                {/* 🔑 [แก้ไข] เรียก handleFilterChange เมื่อมีการเปลี่ยนแปลง */}
                <select 
                    className="p-2 rounded shadow border border-gray-300" 
                    value={selectedType} 
                    onChange={e => handleFilterChange(setSelectedType, e.target.value)}
                >
                    <option value="All">All Types</option>
                    <option value="Bug">Bug Report</option>
                    <option value="Suggestion">Suggestion</option>
                    <option value="Other">Other Feedback</option>
                </select>

                <select 
                    className="p-2 rounded shadow border border-gray-300" 
                    value={selectedStatus} 
                    onChange={e => handleFilterChange(setSelectedStatus, e.target.value)}
                >
                    <option value="All">All Status</option>
                    <option value="Pending">Pending</option>
                    <option value="Reviewed">Reviewed</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                </select>
                {/* 🔑 [NEW] ปุ่ม Export CSV */}
                <button 
                    onClick={exportCSV} 
                    className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center space-x-1"
                >
                    <Download size={16} /><span>Export CSV</span>
                </button>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6 mb-6">
                {/* Weekly Feedback Trend Chart */}
                <div className="bg-white p-4 rounded-xl shadow col-span-1 lg:col-span-2">
                    <h3 className="mb-2 font-semibold text-gray-700">Weekly Feedback Trend</h3>
                    <div style={{width:'100%', height:250}}>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={summary.trendData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="date" /> {/* 🔑 แก้ไข: ใช้ date แทน week */}
                                <YAxis allowDecimals={false} />
                                <Tooltip />
                                <Legend />
                                <Line type="monotone" dataKey="count" name="Count" stroke="#36A2EB" strokeWidth={2} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                
                {/* Feedback Type Distribution Chart */}
                <div className="bg-white p-4 rounded-xl shadow text-center">
                    <h3 className="mb-2 font-semibold text-gray-700">Feedback Type Distribution</h3>
                    <div style={{width:'100%', height:250, margin: '0 auto'}}> 
                        <ResponsiveContainer width="100%" height="100%">
                             <PieChart>
                                 <Pie 
                                     data={feedbackTypeData} 
                                     dataKey="value" 
                                     nameKey="name" 
                                     cx="50%" 
                                     cy="50%" 
                                     outerRadius={80} 
                                     label
                                 >
                                    {feedbackTypeData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                 </Pie>
                                 <Tooltip />
                                 <Legend />
                             </PieChart>
                        </ResponsiveContainer>
                   </div>
                </div>
            </div>

            {/* Feedback Table */}
            <div className="bg-white shadow-xl rounded-xl overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                   <thead className="bg-indigo-100 text-gray-700 uppercase">
    <tr>
        {/* 1. USER NAME: จัดซ้าย (text-left) */}
        <th className="px-4 py-3 text-left">User Name</th> 
        {/* 2. RATING: จัดกึ่งกลาง (text-center) */}
        <th className="px-4 py-3 text-center">Rating</th> 
        {/* 3. TYPE: จัดซ้าย (text-left) */}
        <th className="px-4 py-3 text-left">Type</th> 
        {/* 4. STATUS: จัดกึ่งกลาง (text-center) */}
        <th className="px-4 py-3 text-center">Status</th> 
        {/* 5. DATE: จัดซ้าย (text-left) */}
        <th className="px-4 py-3 text-left">Date</th> 
        {/* 6. ACTIONS: จัดกึ่งกลาง (text-center) */}
        <th className="px-4 py-3 text-center">Actions</th> 
    </tr>
</thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading && <tr><td colSpan="6" className="text-center py-4 text-gray-500">Loading...</td></tr>}
                        {!loading && error && <tr><td colSpan="6" className="text-center py-4 text-red-500">{error}</td></tr>}
                        {!loading && feedbacks.length === 0 && !error && <tr><td colSpan="6" className="text-center py-4 text-gray-500">No feedback records found.</td></tr>}

                        {!loading && !error && feedbacks.map(fb => (
    <tr key={fb.id} className="hover:bg-gray-50">
        {/* 1. USER NAME: จัดซ้าย (Left-align) */}
        <td className="px-4 py-2 text-left">{fb.userName || fb.user}</td> 
        
        {/* 2. RATING: จัดกึ่งกลาง (Center-align) */}
        <td className="px-4 py-2 text-center">
            {fb.rating > 0 ? '⭐'.repeat(fb.rating) : '-'}
        </td>
        
        {/* 3. TYPE: จัดซ้าย (Left-align) หรือตามค่าเริ่มต้น */}
        <td className="px-4 py-2 text-left">{fb.type}</td>
        
        {/* 4. STATUS: จัดซ้ายหรือกึ่งกลาง (เพื่อให้ span จัดกึ่งกลาง) */}
        <td className="px-4 py-2 text-center"> 
            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${fb.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : fb.status === 'Resolved' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
                {fb.status}
            </span>
        </td>
        
        {/* 5. DATE: จัดซ้าย (Left-align) หรือตามความเหมาะสม */}
        <td className="px-4 py-2 text-left">{new Date(fb.date).toLocaleDateString()}</td>
        
        {/* 6. ACTIONS: จัดกึ่งกลางตามที่ header ระบุ (flex justify-center ถูกต้องแล้ว) */}
        <td className="px-4 py-2 flex justify-center space-x-2">
            <button onClick={() => openModal(fb)} className="text-blue-500 hover:text-blue-700 p-1"><Eye size={16} /></button>
            <button onClick={() => handleDelete(fb.id)} className="text-red-500 hover:text-red-700 p-1"><Trash2 size={16} /></button>
        </td>
    </tr>
))}
                    </tbody>
                </table>
            </div>

            {/* Modal */}
            {modalOpen && currentFeedback && (
                <div className="fixed inset-0  flex items-center justify-center z-50 p-4">
                    <div className="bg-white p-6 rounded-xl shadow w-full max-w-lg">
                        <h2 className="text-xl font-bold mb-4 text-gray-800">Feedback Details (ID: {currentFeedback.id})</h2>
                        <div className='space-y-2 text-gray-700'>
                            <p><strong>User:</strong> {currentFeedback.userName || currentFeedback.user}</p>
                            <p><strong>Email:</strong> {currentFeedback.email}</p>
                            <p><strong>Type:</strong> {currentFeedback.type} on Page: {currentFeedback.page || 'N/A'}</p>
                            <p><strong>Rating:</strong> {currentFeedback.rating > 0 ? '⭐'.repeat(currentFeedback.rating) : 'N/A'}</p>
                            <p><strong>Status:</strong> <span className={`font-semibold ${currentFeedback.status === 'Pending' ? 'text-yellow-700' : currentFeedback.status === 'Resolved' ? 'text-green-700' : 'text-blue-700'}`}>{currentFeedback.status}</span></p>
                            <p className='pt-2'><strong>Message:</strong></p>
                            <div className='bg-gray-100 p-3 rounded-lg border border-gray-200 whitespace-pre-wrap'>{currentFeedback.fullMessage || currentFeedback.message}</div>
                            <p className='pt-2'><strong>Handled By:</strong> {currentFeedback.handledBy || '—'}</p>
                        </div>

                        <div className="mt-4 flex space-x-2 justify-end">
                            <button onClick={() => updateStatus('Reviewed')} className="bg-blue-500 text-white px-3 py-2 rounded-lg flex items-center space-x-1 hover:bg-blue-600"><CheckCircle size={16} /><span>Reviewed</span></button>
                            <button onClick={() => updateStatus('Resolved')} className="bg-green-500 text-white px-3 py-2 rounded-lg flex items-center space-x-1 hover:bg-green-600"><CheckCircle size={16} /><span>Resolved</span></button>
                            <button onClick={() => updateStatus('Rejected')} className="bg-red-500 text-white px-3 py-2 rounded-lg flex items-center space-x-1 hover:bg-red-600"><XCircle size={16} /><span>Rejected</span></button>
                            <button onClick={closeModal} className="bg-gray-300 px-3 py-2 rounded-lg hover:bg-gray-400">Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FeedbackManagement;