import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiCall } from "../../services/apiService"; // 👈 ตรวจสอบ Path นี้ให้ถูกต้อง
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend,
} from "recharts"; // ⭐️ ใช้ Library ตัวใหม่
import { Users, Brain, BookOpen, Star, AlertCircle, PlusCircle } from "lucide-react";

// สีสำหรับกราฟวงกลม
const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];

const AdminDashboard = () => {
    const navigate = useNavigate();

    // 1. ⭐️ State สำหรับเก็บข้อมูลจาก Backend
    const [summaryData, setSummaryData] = useState(null);
    const [interviewChartData, setInterviewChartData] = useState([]);
    const [positionChartData, setPositionChartData] = useState([]);
    const [recentInterviews, setRecentInterviews] = useState([]);
    const [topQuestions, setTopQuestions] = useState([]);
    
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // 2. ⭐️ Fetch ข้อมูลทั้งหมดจาก Backend เมื่อหน้าโหลด
    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setLoading(true);
                setError(null);

                // 🚀 [Backend] ยิง API 5 เส้นพร้อมกัน
                const [
                    summaryRes,
                    interviewChartRes,
                    positionChartRes,
                    recentInterviewsRes,
                    topQuestionsRes
                ] = await Promise.all([
                    // ⭐️ แก้ไข: เพิ่ม /api/ นำหน้าทุกเส้นทาง
                    apiCall({ url: "/api/admin/dashboard/summary", method: "GET" }),
                    apiCall({ url: "/api/admin/dashboard/interview-chart", method: "GET" }),
                    apiCall({ url: "/api/admin/dashboard/position-chart", method: "GET" }),
                    apiCall({ url: "/api/admin/dashboard/recent-interviews", method: "GET" }),
                    apiCall({ url: "/api/admin/dashboard/top-questions", method: "GET" })
                ]);
                setSummaryData(summaryRes);
                setInterviewChartData(interviewChartRes);
                setPositionChartData(positionChartRes); // 👈 ลบ .data ออก
                setRecentInterviews(recentInterviewsRes); // 👈 ลบ .data ออก
                setTopQuestions(topQuestionsRes);

            } catch (err) {
                setError(err.message || "ไม่สามารถโหลดข้อมูล Dashboard ได้");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    // 3. ⭐️ แสดงผล Loading หรือ Error
    if (loading) {
        return <div className="text-center p-6">กำลังโหลดข้อมูล...</div>;
    }
    if (error) {
        return <div className="text-center p-6 text-red-500">{error}</div>;
    }

    // 4. ⭐️ แสดงผลหน้า Dashboard (แก้ไข Layout)
    return (
        // [แก้ไข] ใช้ React.Fragment (<>) แทน div ที่มี p-6 และ bg-gray-50
        // และลบ <h1>...</h1> ออก เพราะ AdminLayout จัดการให้แล้ว
        <>
            {/* 🔹 สรุปข้อมูลหลัก */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {/* [แก้ไข] เปลี่ยนจากการ map มาเป็นการแสดงผลจาก Object state */}
                <div className="bg-white shadow rounded-2xl p-5 flex items-center justify-between hover:shadow-lg transition">
                    <div>
                        <p className="text-gray-500 text-sm">ผู้ใช้ทั้งหมด</p>
                        <h2 className="text-2xl font-bold text-gray-800">{summaryData?.userCount || 0}</h2>
                    </div>
                    <Users className="text-blue-500" size={28} />
                </div>
                <div className="bg-white shadow rounded-2xl p-5 flex items-center justify-between hover:shadow-lg transition">
                    <div>
                        <p className="text-gray-500 text-sm">บทสัมภาษณ์ทั้งหมด</p>
                        <h2 className="text-2xl font-bold text-gray-800">{summaryData?.interviewCount || 0}</h2>
                    </div>
                    <Brain className="text-green-500" size={28} />
                </div>
                <div className="bg-white shadow rounded-2xl p-5 flex items-center justify-between hover:shadow-lg transition">
                    <div>
                        <p className="text-gray-500 text-sm">คำถามในระบบ</p>
                        <h2 className="text-2xl font-bold text-gray-800">{summaryData?.questionCount || 0}</h2>
                    </div>
                    <BookOpen className="text-yellow-500" size={28} />
                </div>
                <div className="bg-white shadow rounded-2xl p-5 flex items-center justify-between hover:shadow-lg transition">
                    <div>
                        <p className="text-gray-500 text-sm">คะแนนเฉลี่ย</p>
                        <h2 className="text-2xl font-bold text-gray-800">{summaryData?.averageScore || 0}%</h2>
                    </div>
                    <Star className="text-purple-500" size={28} />
                </div>
            </div>

            {/* 🔹 กราฟสถิติ */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* กราฟเส้น */}
<div className="bg-white shadow rounded-2xl p-5">
    <h2 className="font-semibold mb-3">จำนวนการสัมภาษณ์ต่อวัน</h2>
    <ResponsiveContainer width="100%" height={250}>
        {/* ⭐️ [แก้ไข] เพิ่มการตรวจสอบว่าเป็น Array ก่อนส่ง data ให้ LineChart ⭐️ */}
        {Array.isArray(interviewChartData) ? (
            <LineChart data={interviewChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} />
            </LineChart>
        ) : (
            <div className="text-center text-gray-500 py-20">No interview data available.</div>
        )}
    </ResponsiveContainer>
</div>

                {/* กราฟวงกลม */}
                <div className="bg-white shadow rounded-2xl p-5">
    <h2 className="font-semibold mb-3">สัดส่วนสายงานที่ถูกเลือก</h2>
    <ResponsiveContainer width="100%" height={250}>
        {/* ⭐️ [แก้ไข] เพิ่มการตรวจสอบว่าเป็น Array ก่อน render PieChart ⭐️ */}
        {Array.isArray(positionChartData) && positionChartData.length > 0 ? (
            <PieChart>
                <Pie data={positionChartData} dataKey="value" nameKey="name" outerRadius={80} label>
                    {positionChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip />
                <Legend />
            </PieChart>
        ) : (
             <div className="text-center text-gray-500 py-20">No position data available.</div>
        )}
    </ResponsiveContainer>
</div>
            </div>

            {/* 🔹 ตารางข้อมูล */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* ตารางบทสัมภาษณ์ล่าสุด */}
                <div className="bg-white shadow rounded-2xl p-5">
                    <h2 className="font-semibold mb-3">บทสัมภาษณ์ล่าสุด</h2>
                    <table className="w-full text-sm text-left">
                        <thead>
                            <tr className="border-b text-gray-600">
                                <th>ชื่อผู้ใช้</th>
                                <th>ตำแหน่ง</th>
                                <th>คะแนน</th>
                                <th>วันที่</th>
                            </tr>
                        </thead>
                        <tbody>
                            {/* ⭐️ [แก้ไข] เพิ่มการตรวจสอบว่าเป็น Array และมีข้อมูล ⭐️ */}
                            {Array.isArray(recentInterviews) && recentInterviews.length > 0 ? (
                                recentInterviews.map((row) => (
                                    <tr key={row.id} className="border-b hover:bg-gray-50">
                                        <td>{row.user}</td>
                                        <td>{row.position}</td>
                                        <td>{row.score}</td>
                                        <td>{row.date}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4" className="text-center text-gray-500 py-3">
                                        ยังไม่มีบทสัมภาษณ์ล่าสุด
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* ตารางคำถามยอดนิยม */}
                <div className="bg-white shadow rounded-2xl p-5">
                    <h2 className="font-semibold mb-3">คำถามยอดนิยม</h2>
                    <table className="w-full text-sm text-left">
                        <thead>
                            <tr className="border-b text-gray-600">
                                <th>คำถาม</th>
                                <th>จำนวนครั้งที่ใช้</th>
                            </tr>
                        </thead>
                        <tbody>
                            {/* ⭐️ [แก้ไข] เพิ่มการตรวจสอบว่าเป็น Array และมีข้อมูล ⭐️ */}
                            {Array.isArray(topQuestions) && topQuestions.length > 0 ? (
                                topQuestions.map((q) => (
                                    <tr key={q.id} className="border-b hover:bg-gray-50">
                                        <td>{q.question}</td>
                                        <td>{q.used}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="2" className="text-center text-gray-500 py-3">
                                        ยังไม่มีข้อมูลคำถามยอดนิยม
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};

export default AdminDashboard;