import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiCall } from '../services/apiService';
import { Lock } from 'lucide-react';

const ResetPasswordPage = () => {
    const { token } = useParams();
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setError('รหัสผ่านไม่ตรงกัน');
            return;
        }
        setLoading(true);
        setMessage('');
        setError('');
        try {
            const response = await apiCall({
                url: `/api/auth/reset-password/${token}`,
                method: 'POST',
                data: { password }
            });
            setMessage(response.message + " คุณจะถูกนำไปยังหน้าล็อกอินใน 3 วินาที");
            setTimeout(() => navigate('/login'), 3000);
        } catch (err) {
            setError(err.message || 'An error occurred.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="p-8 bg-white shadow-xl rounded-lg w-full max-w-md">
                <h1 className="text-2xl font-bold text-center mb-6">ตั้งรหัสผ่านใหม่</h1>
                <form onSubmit={handleSubmit}>
                    <div className="relative w-full mb-4">
                        <Lock className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input type="password" placeholder="รหัสผ่านใหม่" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full pl-10 pr-4 py-3 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"/>
                    </div>
                    <div className="relative w-full mb-4">
                        <Lock className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input type="password" placeholder="ยืนยันรหัสผ่านใหม่" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="w-full pl-10 pr-4 py-3 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"/>
                    </div>
                    {message && <p className="text-green-600 text-center my-4">{message}</p>}
                    {error && <p className="text-red-600 text-center my-4">{error}</p>}
                    <button type="submit" disabled={loading} className="w-full bg-purple-600 text-white font-bold py-3 rounded-lg hover:bg-purple-700 disabled:bg-purple-400">
                        {loading ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่านใหม่'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ResetPasswordPage;