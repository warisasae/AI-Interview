import React, { useState, useMemo, useEffect, useCallback } from "react";
import {Search,Filter,Eye,Edit,Trash2,Plus,Download,ChevronDown,ChevronUp,} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { apiCall } from "../../services/apiService"; // 👈 1. Import apiCall

// ⭐️ 2. (แนะนำ) Hook สำหรับ Debounce การค้นหา
// (เพื่อไม่ให้ยิง API ทุกครั้งที่พิมพ์)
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

export default function UserManagement() {
  
  // --- 3. ⭐️ (แก้ไข) State สำหรับข้อมูล ---
  const [users, setUsers] = useState([]); // 👈 (ลบ usersSeed ออก)
  const [summary, setSummary] = useState({ 
    total: 0, 
    active: 0, 
    newThisWeek: 0, 
    suspended: 0 
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- 4. ⭐️ State สำหรับการกรอง (เหมือนเดิม) ---
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("registered_desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 6; // 👈 (คุณสามารถส่งค่านี้ไป Backend ได้)

  // ⭐️ ใช้ Debounce กับ searchTerm
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // --- 5. ⭐️ (ลบ) ลบ useMemo, filtered, sorted, paginated ---
  // (Backend จะจัดการสิ่งเหล่านี้ทั้งหมด)

  // --- 6. ⭐️ (ใหม่) ฟังก์ชันสำหรับ Fetch ข้อมูลผู้ใช้หลัก ---
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedSearchTerm) params.set('search', debouncedSearchTerm);
      // Role filter logic...
      if (roleFilter.toLowerCase() !== "all" && roleFilter.toLowerCase() !== "admin") params.set('role', 'user'); 
      else if (roleFilter.toLowerCase() === "admin") params.set('role', 'admin');
      
      // ⭐️⭐️ [แก้ไข] ลบเครื่องหมาย comment ออก ⭐️⭐️
      if (statusFilter !== "All") params.set('status', statusFilter); 

      params.set('sort', sortBy);
      params.set('page', page);
      params.set('limit', pageSize);

      const data = await apiCall({
        url: `/api/admin/users?${params.toString()}`, // Now URL will include &status=...
        method: "GET",
      });
      
      setUsers(data.users || []);
      setTotalPages(data.totalPages || 1);

    } catch (err) {
      setError(err.message || "Failed to fetch users");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearchTerm, roleFilter, statusFilter, sortBy, page, pageSize]); // Dependencies are correct

  // --- 7. ⭐️ (ใหม่) ฟังก์ชันสำหรับ Fetch ข้อมูลสรุป (Summary Cards) ---
  const fetchSummary = useCallback(async () => {
    try {
      // 🚀 [Backend] Endpoint 2: GET /api/admin/users/summary
      const data = await apiCall({
        url: "/api/admin/users/summary",
        method: "GET",
      });
      setSummary(data);
    } catch (err) {
      console.error("Failed to fetch summary:", err);
    }
  }, []);

  // --- 8. ⭐️ (ใหม่) useEffects สำหรับเรียกใช้ API ---
  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);


  // --- 9. ⭐️ (แก้ไข) State สำหรับ Modal (เหมือนเดิม) ---
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewingUser, setViewingUser] = useState(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [toDeleteUser, setToDeleteUser] = useState(null);
  
  // ⭐️ (ใหม่) State สำหรับ FirstName และ LastName ใน Modal
  const [modalFirstName, setModalFirstName] = useState("");
  const [modalLastName, setModalLastName] = useState("");
  // ⭐️ (ใหม่) State สำหรับ Password ใน Modal (เฉพาะตอน Add/Reset)
  const [modalPassword, setModalPassword] = useState("");


  const openAdd = () => {
    setEditingUser(null);
    setModalFirstName("");
    setModalLastName("");
    setModalPassword(""); // Reset password field for Add
    setShowEditModal(true);
  };

  // --- 10. ⭐️ (แก้ไข) ฟังก์ชัน Save (POST / PUT) ---
  const handleSave = async (e) => {
    e.preventDefault();
    // 💡 ดึงค่าจาก State แทนการใช้ e.target.value เพื่อจัดการง่ายกว่า
    const payload = {
        firstName: modalFirstName.trim(),
        lastName: modalLastName.trim(),
        email: e.target.email.value.trim(),
        role: e.target.role.value,
        // 💡 [Backend] ถ้ายังไม่มี Status field ให้ลบ Status ออกจาก Payload
       status: e.target.status.value,
    };

    // ใส่ Password เฉพาะเมื่อมีการกรอก (กรณี Add หรือ Reset)
    if (modalPassword) {
        payload.password = modalPassword;
    }

    try {
        if (editingUser) {
            // PUT: /admin/users/5
            await apiCall({
                url: `/api/admin/users/${editingUser.id}`, 
                method: 'PUT',
                data: payload,
            });
        } else {
            // POST: /admin/users (ต้องมั่นใจว่ามี password สำหรับ user ใหม่)
            if (!modalPassword) {
                alert("Please set a password for the new user.");
                return;
            }
            await apiCall({
                url: '/api/admin/users', 
                method: 'POST',
                data: payload,
            });
        }
      
      // ⭐️ (สำคัญ) เมื่อสำเร็จ ให้โหลดข้อมูลใหม่
      await fetchUsers();
      await fetchSummary();
      
      setShowEditModal(false);
      setEditingUser(null);

    } catch (err) {
      console.error("Failed to save user:", err);
      // 💡 แสดง error จาก backend ให้ผู้ใช้เห็น
      alert(`Error: ${err.message || "Could not save user."}`);
    }
  };

  const handleEdit = (u) => {
    // 💡 เมื่อ Edit ต้องแยก 'name' กลับเป็น firstName, lastName
    const [first, ...last] = u.name.split(' ');
    setModalFirstName(first || '');
    setModalLastName(last.join(' ') || '');
    setModalPassword(""); // Clear password field by default on edit
    setEditingUser(u);
    setShowEditModal(true);
  };

  // --- 11. ⭐️ (แก้ไข) ฟังก์ชัน View (GET by ID) ---
  const handleView = async (u) => {
    // 1. แสดงข้อมูลพื้นฐานทันที
    setViewingUser(u); 
    setShowViewModal(true);
    
    try {
      // 2. 🚀 [Backend] Endpoint 5: GET /api/admin/users/:id
      const detailedUser = await apiCall({
        url: `/api/admin/users/${u.id}`, // ✅ แก้ path
        method: "GET"
      });
      setViewingUser(detailedUser);
    } catch (err) {
      console.error("Failed to fetch user details:", err);
      // 💡 ถ้าดึงข้อมูลละเอียดไม่ได้ ให้แสดงข้อมูลพื้นฐานที่โหลดมาแล้ว
      alert(`Error fetching details: ${err.message || "Could not fetch user details."}`);
    }
  };

  // --- 12. ⭐️ (แก้ไข) ฟังก์ชัน Delete (DELETE) ---
  const confirmDelete = (u) => {
    setToDeleteUser(u);
    setShowConfirmDelete(true);
  };

  const doDelete = async () => {
    if (!toDeleteUser) return;
    try {
      // 🚀 [Backend] Endpoint 6: DELETE /api/admin/users/:id
      await apiCall({
        url: `/api/admin/users/${toDeleteUser.id}`, // ✅ แก้ path
        method: 'DELETE',
      });
      
      // ⭐️ (สำคัญ) เมื่อสำเร็จ ให้โหลดข้อมูลใหม่
      await fetchUsers();
      await fetchSummary();

      setShowConfirmDelete(false);
      setToDeleteUser(null);

    } catch (err) {
      console.error("Failed to delete user:", err);
      alert(`Error: ${err.message || "Could not delete user."}`);
      setShowConfirmDelete(false);
    }
  };

  // --- 13. ⭐️ (แก้ไข) ฟังก์ชัน Export CSV ---
  const exportCSV = async () => {
    try {
      // 🚀 [Backend] Endpoint 7: GET /api/admin/users/export
      const params = new URLSearchParams();
      if (debouncedSearchTerm) params.set('search', debouncedSearchTerm);
      if (roleFilter !== "All") params.set('role', roleFilter);
      // 💡 [Backend] ถ้ายังไม่มี Status field ให้ลบบรรทัดนี้:
      // if (statusFilter !== "All") params.set('status', statusFilter); 
      params.set('sort', sortBy);
      
      // 💡 Backend Endpoint นี้ควร Stream ข้อมูล CSV กลับมา
      const csvData = await apiCall({
        url: `/api/admin/users/export?${params.toString()}`, // ✅ แก้ path
        method: "GET",
        responseType: 'text' // 💡 อาจต้องกำหนด responseType ขึ้นอยู่กับ apiCall
      });

      // (ส่วนที่เหลือเหมือนเดิม)
      const blob = new Blob([csvData], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "users_export.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to export CSV:", err);
      alert(`Error: ${err.message || "Could not export data."}`);
    }
  };

  // --- 14. ⭐️ (แก้ไข) JSX (ส่วนที่แสดงผล) ---
  return (
    <div className="p-6 bg-gray-50 min-h-screen"> 
      
      {/* header (เหมือนเดิม) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">User Management</h1>
          <p className="text-gray-500">ดูและจัดการผู้ใช้งานทั้งหมดในระบบ</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2">
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
          >
            <Plus size={16} /> Add User
          </button>
        </div>
      </div>

      {/* ⭐️ Summary cards (แก้ไข) ⭐️ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
        <div className="bg-white p-3 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Users</p>
          <p className="text-xl font-bold">{summary.total}</p>
        </div>
        <div className="bg-white p-3 rounded-lg shadow">
          <p className="text-sm text-gray-500">Active Users</p>
          <p className="text-xl font-bold">{summary.active}</p>
        </div>
        <div className="bg-white p-3 rounded-lg shadow">
          <p className="text-sm text-gray-500">New This Week</p>
          <p className="text-xl font-bold">{summary.newThisWeek}</p>
        </div>
        <div className="bg-white p-3 rounded-lg shadow">
          <p className="text-sm text-gray-500">Suspended</p>
          <p className="text-xl font-bold">{summary.suspended}</p>
        </div>
      </div>

      {/* Controls: Search / Filters / Sort (เหมือนเดิม) */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3 mb-4">
        {/* Search */}
        <div className="relative w-full lg:w-1/3">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1); // ⭐️ [เพิ่ม] Reset หน้าเป็น 1
            }}
            placeholder="ค้นหาชื่อหรืออีเมล..."
            className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:ring-2 focus:ring-indigo-400"
          />
        </div>
        {/* Filters & Sort */}
        <div className="flex gap-2 items-center">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-500" />
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1); // ⭐️ [เพิ่ม] Reset หน้าเป็น 1
              }}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="All">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="User">User</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1); // ⭐️ [เพิ่ม] Reset หน้าเป็น 1
              }}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1); // ⭐️ [เพิ่ม] Reset หน้าเป็น 1
              }}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="registered_desc">Newest registered</option>
              <option value="registered_asc">Oldest registered</option>
              <option value="score_desc">Avg score (high → low)</option>
              <option value="score_asc">Avg score (low → high)</option>
              <option value="interviews_desc">Most interviews</option>
            </select>
          </div>
        </div>
      </div>

      {/* ⭐️ Table (เหมือนเดิม แต่ใช้ State ใหม่) ⭐️ */}
      <div className="overflow-x-auto bg-white rounded-lg shadow">
        <table className="min-w-full text-sm text-left text-gray-700">
          <thead className="bg-indigo-100 text-gray-700 uppercase text-sm">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Registered</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Interviews</th>
              <th className="px-4 py-3">Avg Score</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {/* ⭐️ (ใหม่) แสดง Loading / Error / No Data ⭐️ */}
            {loading && (
              <tr>
                <td colSpan="8" className="text-center p-6 text-gray-500">
                  Loading...
                </td>
              </tr>
            )}
            {!loading && error && (
              <tr>
                <td colSpan="8" className="text-center p-6 text-red-500">
                  {error}
                </td>
              </tr>
            )}
            {!loading && !error && users.length === 0 && (
              <tr>
                <td colSpan="8" className="text-center p-6 text-gray-500">
                  No users found matching your criteria.
                </td>
              </tr>
            )}
            
            {/* ⭐️ (แก้ไข) Map 'users' (ไม่ใช่ paginated) ⭐️ */}
            {!loading && !error && users.map((u) => (
              <tr key={u.id} className="border-b hover:bg-gray-50 transition">
                <td className="px-4 py-3 font-medium">{u.name}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">{u.role}</td>
                {/* 💡 u.registered ควรเป็น string format ที่ Backend ส่งมา */}
                <td className="px-4 py-3">{u.registered}</td>
                <td className="px-4 py-3">{u.status}</td>
                <td className="px-4 py-3">{u.interviewsCount ?? 0}</td>
                <td className="px-4 py-3">{u.avgScore ?? "—"}</td>
                <td className="px-4 py-3 text-center flex justify-center gap-2">
                  <button
                    onClick={() => handleView(u)}
                    className="p-2 rounded-lg hover:bg-blue-100 text-blue-600"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={() => handleEdit(u)}
                    className="p-2 rounded-lg hover:bg-yellow-100 text-yellow-600"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => confirmDelete(u)}
                    className="p-2 rounded-lg hover:bg-red-100 text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ⭐️ Pagination (แก้ไข) ⭐️ */}
      {/* (แสดงเฉพาะเมื่อไม่ loading และมีข้อมูล) */}
      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-gray-600">Page {page} of {totalPages}</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1} // 👈 (ใหม่)
              className="px-3 py-1 bg-white border rounded-lg disabled:opacity-50"
            >
              Prev
            </button>
            <div className="inline-flex items-center border rounded-lg overflow-hidden">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1} // 👈 (ใหม่)
                className="px-3 py-1 disabled:opacity-50"
              >
                <ChevronDown size={14} />
              </button>
              <div className="px-3 py-1 bg-gray-50">{page}</div>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages} // 👈 (ใหม่)
                className="px-3 py-1 disabled:opacity-50"
              >
                <ChevronUp size={14} />
              </button>
            </div>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages} // 👈 (ใหม่)
              className="px-3 py-1 bg-white border rounded-lg disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* ⭐️ Edit/Add Modal (แก้ไข) ⭐️ */}
      {showEditModal && (
        <div className="fixed inset-0 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg">
            <h2 className="text-xl font-semibold mb-4">{editingUser ? "Edit User" : "Add New User"}</h2>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="flex gap-3">
                <div className="w-1/2">
                  <label className="block text-sm font-medium mb-1">First Name</label>
                  <input 
                    name="firstName" 
                    value={modalFirstName} 
                    onChange={(e) => setModalFirstName(e.target.value)}
                    required 
                    className="w-full border border-gray-300 rounded-lg px-3 py-2" 
                  />
                </div>
                <div className="w-1/2">
                  <label className="block text-sm font-medium mb-1">Last Name (Optional)</label>
                  <input 
                    name="lastName" 
                    value={modalLastName} 
                    onChange={(e) => setModalLastName(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2" 
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input name="email" type="email" defaultValue={editingUser?.email || ""} required className="w-full border border-gray-300 rounded-lg px-3 py-2" />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">{editingUser ? "New Password (Leave blank to keep old)" : "Password"}</label>
                <input 
                    name="password" 
                    type="password" 
                    value={modalPassword}
                    onChange={(e) => setModalPassword(e.target.value)}
                    required={!editingUser} // 💡 Required เฉพาะตอน Add
                    className="w-full border border-gray-300 rounded-lg px-3 py-2" 
                />
              </div>

              <div className="flex gap-2">
                <div className="w-1/2">
                  <label className="block text-sm font-medium mb-1">Role</label>
                  <select name="role" defaultValue={editingUser?.role || "user"} className="w-full border border-gray-300 rounded-lg px-3 py-2">
                    <option value="admin">Admin</option>
                    <option value="user">User</option>
                  </select>
                </div>
                <div className="w-1/2">
                  <label className="block text-sm font-medium mb-1">Status</label>
                  <select name="status" defaultValue={editingUser?.status || "Active"} className="w-full border border-gray-300 rounded-lg px-3 py-2">
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => { setShowEditModal(false); setEditingUser(null); }} className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ⭐️ View Modal (แก้ไข) ⭐️ */}
      {showViewModal && viewingUser && (
        <div className="fixed inset-0 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl shadow-lg">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-semibold">User Details</h2>
                <p className="text-sm text-gray-500">{viewingUser.name} — {viewingUser.email}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setShowViewModal(false); setViewingUser(null); }} className="px-3 py-1 bg-gray-100 rounded-lg">Close</button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
              <div className="col-span-2 bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-500">Profile</p>
                <p className="font-medium">{viewingUser.name}</p>
                <p className="text-sm text-gray-500">{viewingUser.email}</p>
                <p className="text-sm text-gray-500">Role: {viewingUser.role}</p>
                <p className="text-sm text-gray-500">Status: {viewingUser.status}</p>
                {/* 💡 u.registered/lastLogin ควรเป็น string format ที่ Backend ส่งมา */}
                <p className="text-sm text-gray-500">Registered: {viewingUser.registered}</p>
                <p className="text-sm text-gray-500">Last Login: {viewingUser.lastLogin ?? "—"}</p>
              </div>

              <div className="bg-white p-3 rounded-lg">
                <p className="text-sm text-gray-500">Interview Summary</p>
                <p className="text-2xl font-bold">{viewingUser.interviewsCount ?? viewingUser.interviews?.length ?? 0}</p>
                <p className="text-sm text-gray-500">Avg Score: {viewingUser.avgScore ?? "—"}</p>
              </div>
            </div>

            {/* small line chart of interview scores */}
            <div className="bg-white p-3 rounded-lg">
              <h3 className="font-semibold mb-2">Interview history</h3>
              {viewingUser.interviews && viewingUser.interviews.length > 0 ? (
                <div style={{ width: "100%", height: 200 }}>
                  <ResponsiveContainer>
                    <LineChart data={viewingUser.interviews.map(it => ({ date: it.date.split('T')[0], score: it.score }))}> {/* ✅ ใช้ it.date ตรงๆ ถ้า Backend format แล้ว */}
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  {/* ⭐️ (ใหม่) แสดง Loading หรือ No Data */}
                  {!viewingUser.interviews ? "Loading history..." : "No interviews yet"}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal (เหมือนเดิม) */}
      {showConfirmDelete && toDeleteUser && (
        <div className="fixed inset-0  flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-lg">
            <h3 className="text-lg font-semibold mb-2">Confirm delete</h3>
            <p className="text-sm text-gray-600 mb-4">Are you sure you want to delete <span className="font-medium">{toDeleteUser.name}</span>? This action cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowConfirmDelete(false)} className="px-3 py-2 bg-gray-200 rounded-lg">Cancel</button>
              <button onClick={doDelete} className="px-3 py-2 bg-red-600 text-white rounded-lg">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}