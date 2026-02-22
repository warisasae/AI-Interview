import React, { useState } from 'react'; 
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User } from 'lucide-react';
import { apiCall } from '../services/apiService';
import { useAuth } from '../context/AuthContext';

// --- Component สำหรับฟอร์ม "สร้างบัญชี" (ไม่มีการแก้ไข) ---
const SignUpForm = ({ handleRegister, loading, error }) => {
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const onSubmit = (e) => {
        e.preventDefault();
        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
        if (!firstName) {
             return alert("กรุณากรอกชื่อจริง");
        }
        handleRegister({ name: fullName, email, password });
    };

    return (
        <div className="sign-up-container pointer-events-none absolute top-0 left-0 h-full w-1/2 flex items-center justify-center opacity-0 z-10 transition-all duration-700 ease-in-out">
            <form onSubmit={onSubmit} className="bg-white flex items-center justify-center flex-col px-12 h-full text-center w-full">
                <h1 className="text-3xl font-bold mb-4 text-gray-800">Create Account</h1>
                {error && <div className="w-full bg-red-100 text-red-700 p-2 rounded-lg mb-3 text-xs">{error}</div>}
                
                <div className="relative w-full mb-3">
                    <User className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input type="text" placeholder="First Name (ชื่อจริง)" value={firstName} onChange={(e) => setFirstName(e.target.value)} required className="w-full pl-12 pr-4 py-3 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-purple-400 outline-none" />
                </div>
                
                <div className="relative w-full mb-3">
                    <User className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input type="text" placeholder="Last Name (นามสกุล)" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-purple-400 outline-none" />
                </div>

                <div className="relative w-full mb-3">
                    <Mail className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full pl-12 pr-4 py-3 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"/>
                </div>
                <div className="relative w-full mb-3">
                    <Lock className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full pl-12 pr-4 py-3 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"/>
                </div>
                <button type="submit" disabled={loading} className="mt-4 w-48 bg-purple-600 text-white font-bold py-3 px-8 rounded-full hover:bg-purple-700 transition-all duration-300 uppercase shadow-lg disabled:bg-purple-400">
                    {loading ? 'Signing Up...' : 'Sign Up'}
                </button>
            </form>
        </div>
    );
};

// --- Component สำหรับฟอร์ม "เข้าสู่ระบบ" (ไม่มีการแก้ไข) ---
const SignInForm = ({ handleEmailLogin, handleGoogleLogin, loading, error }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const onSubmit = (e) => {
        e.preventDefault();
        handleEmailLogin({ email, password });
    };
    
    return (
        <div className="sign-in-container absolute top-0 left-0 h-full w-1/2 flex items-center justify-center z-20 transition-all duration-700 ease-in-out">
            <form onSubmit={onSubmit} className="bg-white flex items-center justify-center flex-col px-12 h-full text-center w-full">
                <h1 className="text-3xl font-bold mb-2 text-gray-800">Hello!</h1>
                <p className="text-gray-500 mb-6">Sign in to your account</p>
                {error && <div className="w-full bg-red-100 text-red-700 p-2 rounded-lg mb-3 text-xs">{error}</div>}
                <div className="relative w-full mb-3">
                    <Mail className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full pl-12 pr-4 py-3 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"/>
                </div>
                <div className="relative w-full mb-3">
                    <Lock className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full pl-12 pr-4 py-3 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"/>
                </div>
                <a href="/forgot-password" className="text-sm text-purple-600 hover:underline mb-4 self-end">
                    Forgot password?
                </a>
                <button type="submit" disabled={loading} className="w-48 bg-purple-600 text-white font-bold py-3 px-8 rounded-full hover:bg-purple-700 transition-all duration-300 uppercase shadow-lg disabled:bg-purple-400">
                    {loading ? 'Signing In...' : 'Sign In'}
                </button>
                <button onClick={handleGoogleLogin} type="button" className="mt-4 w-full bg-gray-100 text-gray-700 font-semibold py-3 px-6 rounded-full hover:bg-gray-200 active:bg-gray-300 active:scale-95 transition-all duration-150 shadow-sm flex items-center justify-center space-x-2">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path fill="#4285F4" d="M22.0001 12.1818C22.0001 11.4545 21.9365 11.2727 21.849 10.6364H11.9991V13.8182H18.5714C18.2764 15.3636 17.3918 16.4545 16.2001 17.2727L16.2755 17.925L18.4285 19.5455L18.6755 19.7432C20.1491 18.2727 22.0001 16.0909 22.0001 12.1818Z" />
                        <path fill="#34A853" d="M11.9991 22C14.7773 22 17.1818 21.0909 18.6755 19.7432L16.2001 17.2727C15.5455 17.8182 14.3636 18.2727 11.9991 18.2727C9.27273 18.2727 6.90909 16.3636 6.18182 13.8182H3.72727V16.2573C5.22727 19.4545 8.36364 22 11.9991 22Z" />
                        <path fill="#FBBC04" d="M6.18182 13.8182C5.90909 13.0909 5.72727 12.3636 5.72727 11.6364C5.72727 10.9091 5.90909 10.1818 6.18182 9.45455V7.01545H3.72727C2.72727 8.72727 2.18182 10.1818 2.18182 11.6364C2.18182 13.0909 2.72727 14.5455 3.72727 16.2573L6.18182 13.8182Z" />
                        <path fill="#EA4335" d="M11.9991 5.72727C13.4545 5.72727 14.5455 6.36364 15.3636 7.09091L18.5455 4.09091C17.1818 2.90909 14.7773 2 11.9991 2C8.36364 2 5.22727 4.54545 3.72727 7.01545L6.18182 9.45455C6.90909 6.90909 9.27273 5.72727 11.9991 5.72727Z" />
                    </svg>
                    <span>Continue with Google</span>
                </button>
            </form>
        </div>
    );
};


const LoginPage = () => {
    const [isRightPanelActive, setIsRightPanelActive] = useState(false);
    
    const [loginError, setLoginError] = useState(null);
    const [registerError, setRegisterError] = useState(null);
    const [loginLoading, setLoginLoading] = useState(false);
    const [registerLoading, setRegisterLoading] = useState(false);

    const navigate = useNavigate();
    const { login } = useAuth(); // 👈 ดึงฟังก์ชัน login มาจาก Context

    const handleRegister = async ({ name, email, password }) => {
        setRegisterError(null);
        setRegisterLoading(true);
        try {
            await apiCall({
                url: '/api/auth/register',
                method: 'POST',
                data: { name, email, password }
            });
            alert("Registration successful! Please sign in.");
            setIsRightPanelActive(false);
            setRegisterError(null);
        } catch (err) {
            setRegisterError(err.message || "Registration failed. Please try again.");
        } finally {
            setRegisterLoading(false);
        }
    };

    const handleEmailLogin = async ({ email, password }) => {
        setLoginError(null);
        setLoginLoading(true);
        try {
            const response = await apiCall({
                url: '/api/auth/login',
                method: 'POST',
                data: { email, password }
            });
            
            // ⭐️ [แก้ไข] ⭐️
            // ตรวจสอบ response ก่อนส่งไปให้ Context
            if (response.token && response.user) {
     login(response);
                const redirectPath = sessionStorage.getItem('redirectAfterLogin');
                sessionStorage.removeItem('redirectAfterLogin');
                navigate(redirectPath || '/home', { replace: true });

            } else {
                throw new Error(response.message || "Invalid response from server");
            }
        } catch (err) {
            setLoginError(err.message || "Invalid email or password");
        } finally {
            setLoginLoading(false);
        }
    };
    
    const handleGoogleLogin = () => {
        window.location.href = 'http://localhost:5000/api/auth/google';
    };

    // --- ส่วน JSX ที่เหลือเหมือนเดิมทั้งหมด ---
    return (
        <>
            <style>{`
                .container.right-panel-active .sign-in-container {
                    transform: translateX(100%);
                    opacity: 0;
                    pointer-events: none;
                }
                .container.right-panel-active .sign-up-container {
                    transform: translateX(100%);
                    opacity: 1;
                    z-index: 5;
                    pointer-events: auto;
                    animation: show 0.6s;
                }
                @keyframes show {
                    0%, 49.99% { opacity: 0; z-index: 1; }
                    50%, 100% { opacity: 1; z-index: 5; }
                }
                .container.right-panel-active .overlay-container {
                    transform: translateX(-100%);
                }
                .container.right-panel-active .overlay {
                    transform: translateX(50%);
                }
                .container.right-panel-active .overlay-left {
                    transform: translateX(0);
                }
                .container.right-panel-active .overlay-right {
                    transform: translateX(20%);
                }
                .overlay-left {
                    transform: translateX(-20%);
                }
                .overlay-right {
                    transform: translateX(0);
                }
            `}</style>
            <div className="flex items-center justify-center min-h-screen bg-purple-50 font-sans">
                <div className={`container relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl min-h-[520px] overflow-hidden ${isRightPanelActive ? 'right-panel-active' : ''}`}>
                    
                    <SignUpForm handleRegister={handleRegister} loading={registerLoading} error={registerError} />
                    <SignInForm handleEmailLogin={handleEmailLogin} handleGoogleLogin={handleGoogleLogin} loading={loginLoading} error={loginError} />

                    <div className="overlay-container absolute top-0 left-1/2 w-1/2 h-full overflow-hidden transition-transform duration-700 ease-in-out z-50">
                        <div className="overlay bg-purple-600 bg-gradient-to-r from-purple-600 to-indigo-600 relative -left-full h-full w-[200%] transform transition-transform duration-700 ease-in-out">
                            
                            <div className="overlay-panel overlay-left absolute flex items-center justify-center flex-col px-10 text-center top-0 h-full w-1/2 transform transition-transform duration-700 ease-in-out">
                                <h1 className="text-3xl font-bold text-white mb-4">Welcome Back!</h1>
                                <p className="text-base font-light text-white px-2">To keep connected with us please login with your personal info</p>
                                <button onClick={() => setIsRightPanelActive(false)} className="mt-8 w-48 bg-transparent text-white font-bold py-3 px-8 rounded-full border border-white hover:bg-white hover:text-purple-600 transition-all duration-300 uppercase">
                                    Sign In
                                </button>
                            </div>

                            <div className="overlay-panel overlay-right absolute flex items-center justify-center flex-col px-10 text-center top-0 right-0 h-full w-1/2 transform transition-transform duration-700 ease-in-out">
                                <h1 className="text-3xl font-bold text-white mb-4">Welcome to Interviewly</h1>
                                <p className="text-base font-light text-white px-2">This platform is designed to help enhance your skills and confidence before your real job interview.</p>
                                <button onClick={() => setIsRightPanelActive(true)} className="mt-8 w-48 bg-transparent text-white font-bold py-3 px-8 rounded-full border border-white hover:bg-white hover:text-purple-600 transition-all duration-300 uppercase">
                                    Sign Up
                                </button>
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default LoginPage;
