import React, { useState } from 'react';
import { apiCall } from '../services/apiService';
import { Mail } from 'lucide-react';

const ForgotPasswordPage = () => {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        setError('');
        try {
            const response = await apiCall({
                url: '/api/auth/forgot-password',
                method: 'POST',
                data: { email }
            });
            setMessage(response.message);
        } catch (err) {
            setError(err.message || 'An error occurred.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="p-8 bg-white shadow-xl rounded-lg w-full max-w-md">
                <h1 className="text-2xl font-bold text-center mb-4">ลืมรหัสผ่าน</h1>
                <p className="text-center text-gray-600 mb-6">กรอกอีเมลของคุณเพื่อรับลิงก์สำหรับตั้งรหัสผ่านใหม่</p>
                <form onSubmit={handleSubmit}>
                    <div className="relative w-full mb-4">
                        <Mail className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full pl-10 pr-4 py-3 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"/>
                    </div>
                    {message && <p className="text-green-600 text-center my-4">{message}</p>}
                    {error && <p className="text-red-600 text-center my-4">{error}</p>}
                    <button type="submit" disabled={loading} className="w-full bg-purple-600 text-white font-bold py-3 rounded-lg hover:bg-purple-700 disabled:bg-purple-400">
                        {loading ? 'กำลังส่ง...' : 'ส่งคำขอ'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ForgotPasswordPage;