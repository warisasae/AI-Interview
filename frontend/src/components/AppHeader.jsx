import React, { Fragment } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, User, ListChecks, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Menu, Transition } from '@headlessui/react';

const AppHeader = ({ type }) => {
    const navigate = useNavigate();
    const { isAuthenticated, user, logout } = useAuth();

    const handleLogout = () => logout();

    const handleNavClick = (item) => {
        if (item.protected && !isAuthenticated) {
            navigate('/login');
        } else {
            navigate(item.path);
        }
    };

    const navItems = [
        { label: 'หน้าแรก', path: '/home', protected: false },
        { label: 'เริ่มต้นสัมภาษณ์', path: '/start-landing', protected: true },
        { label: 'สายงาน', path: '/career', protected: true },
        { label: 'ข้อเสนอแนะ', path: '/feedback', protected: false },
    ];

    const logoStyle =
        "text-4xl font-serif italic text-white cursor-pointer transition-all duration-300 hover:opacity-90 hover:scale-[1.03]";

    const renderAuthSection = () => {
        if (!isAuthenticated || !user) {
            return (
                <button
                    onClick={() => navigate('/login')}
                    className="px-6 py-2 rounded-full font-semibold text-sm
                               bg-white/10 backdrop-blur-md text-white border border-white/20
                               hover:scale-105 hover:bg-white/20 transition-all duration-300 shadow-lg"
                >
                    เข้าสู่ระบบ
                </button>
            );
        }

        const avatarUrl = user?.profilePictureUrl || 'https://i.pravatar.cc/150'; // fallback รูปตัวอย่าง

        return (
            <Menu as="div" className="relative">
                <Menu.Button
                    className="flex items-center gap-2 p-1 rounded-full
                               hover:bg-white/10 transition-all duration-200 backdrop-blur-md"
                >
                    {avatarUrl ? (
                        <img
                            src={avatarUrl}
                            alt={user?.name}
                            className="w-9 h-9 rounded-full object-cover border border-white/30 shadow"
                            referrerPolicy="no-referrer"
                        />
                    ) : (
                        <div className="w-9 h-9 rounded-full bg-purple-500 
                                        text-white flex items-center justify-center border border-white/30 shadow">
                            <User className="w-5 h-5" />
                        </div>
                    )}
                    <span className="hidden md:block text-white font-medium pr-2 truncate max-w-[150px]">
                        {user?.name || user?.email}
                    </span>
                </Menu.Button>

                <Transition
                    as={Fragment}
                    enter="transition ease-out duration-150"
                    enterFrom="transform opacity-0 scale-95"
                    enterTo="transform opacity-100 scale-100"
                    leave="transition ease-in duration-100"
                    leaveFrom="transform opacity-100 scale-100"
                    leaveTo="transform opacity-0 scale-95"
                >
                    <Menu.Items
                        className="absolute right-0 mt-3 w-60 origin-top-right
                                   bg-white/90 backdrop-blur-xl border border-gray-200/30
                                   rounded-xl shadow-2xl py-2 z-50"
                    >
                        <div className="px-4 py-2 border-b border-gray-200/30">
                            <p className="text-xs text-gray-600">Signed in as</p>
                            <p className="text-sm font-semibold text-gray-900 truncate">
                                {user?.name || user?.email}
                            </p>
                        </div>

                        <div className="py-1">
                            {user?.role === 'admin' && (
                                <Menu.Item>
                                    {({ active }) => (
                                        <Link
                                            to="/admin"
                                            className={`flex items-center px-4 py-2 text-sm font-medium
                                            ${active ? 'bg-purple-100 text-purple-700' : 'text-gray-800'}`}
                                        >
                                            <ShieldCheck className="w-4 h-4 mr-3" />
                                            ระบบจัดการ (Admin)
                                        </Link>
                                    )}
                                </Menu.Item>
                            )}

                            <Menu.Item>
                                {({ active }) => (
                                    <Link
                                        to="/history"
                                        className={`flex items-center px-4 py-2 text-sm
                                            ${active ? 'bg-gray-100 text-gray-800' : 'text-gray-700'}`}
                                    >
                                        <ListChecks className="w-4 h-4 mr-3" />
                                        ดูประวัติการสัมภาษณ์
                                    </Link>
                                )}
                            </Menu.Item>

                            <Menu.Item>
                                {({ active }) => (
                                    <button
                                        onClick={handleLogout}
                                        className={`w-full flex items-center px-4 py-2 text-sm font-medium
                                            ${active ? 'bg-red-100 text-red-700' : 'text-red-600'}`}
                                    >
                                        <LogOut className="w-4 h-4 mr-3" />
                                        ออกจากระบบ
                                    </button>
                                )}
                            </Menu.Item>
                        </div>
                    </Menu.Items>
                </Transition>
            </Menu>
        );
    };

    const headerStyle =
        "sticky top-0 z-50 bg-gradient-to-r from-purple-700 to-indigo-700 shadow-lg text-white backdrop-blur-xl";

    if (type === 'home') {
        return (
            <header className={headerStyle}>
                <div className="w-full px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center space-x-8">
                        <span className={logoStyle} onClick={() => navigate('/home')}>
                            Interviewly
                        </span>

                        <nav className="hidden md:flex space-x-6">
                            {navItems.map((item) => (
                                <button
                                    key={item.label}
                                    onClick={() => handleNavClick(item)}
                                    className="relative text-white/90 hover:text-white font-medium transition
                                               after:absolute after:left-0 after:-bottom-1 after:w-0 after:h-[2px]
                                               after:bg-white after:transition-all after:duration-300
                                               hover:after:w-full"
                                >
                                    {item.label}
                                </button>
                            ))}
                        </nav>
                    </div>

                    <div>{renderAuthSection()}</div>
                </div>
            </header>
        );
    }

    return (
        <header className={headerStyle}>
            <div className="relative w-full px-6 py-4 flex justify-between items-center">
                <div className="w-32"></div>

                <span
                    className={`${logoStyle} absolute left-1/2 -translate-x-1/2`}
                    onClick={() => navigate('/home')}
                >
                    Interviewly
                </span>

                <div className="flex items-center justify-end">
                    {renderAuthSection()}
                </div>
            </div>
        </header>
    );
};

export default AppHeader;
