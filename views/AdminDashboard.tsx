import React, { useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebaseService';
import ServicesTab from './tabs/ServicesTab';
import AppointmentsTab from './tabs/AppointmentsTab';
import ClientsTab from './tabs/ClientsTab'; // Import component mới

const ServiceIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547a8 8 0 00-2.287 5.713a1 1 0 001 1h18a1 1 0 001-1a8 8 0 00-2.287-5.713zM12 3a3 3 0 013 3v2a3 3 0 11-6 0V6a3 3 0 013-3z" />
    </svg>
);

const CalendarIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
);

const UserGroupIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
);

const LogoutIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
);


type NavItem = 'Dịch vụ' | 'Lịch hẹn' | 'Khách hàng';

const AdminDashboard: React.FC = () => {
    const [activeItem, setActiveItem] = useState<NavItem>('Dịch vụ');

    const handleLogout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Error signing out: ", error);
        }
    };

    const renderContent = () => {
        switch (activeItem) {
            case 'Dịch vụ':
                return <ServicesTab />;
            case 'Lịch hẹn':
                return <AppointmentsTab />;
            case 'Khách hàng':
                return <ClientsTab />; // Hiển thị component mới
            default:
                return <div>Welcome to the dashboard!</div>;
        }
    };
    
    const navItems: { name: NavItem; icon: React.ReactElement }[] = [
        { name: 'Dịch vụ', icon: <ServiceIcon /> },
        { name: 'Lịch hẹn', icon: <CalendarIcon /> },
        { name: 'Khách hàng', icon: <UserGroupIcon /> },
    ];

    return (
        <div className="flex h-screen bg-gray-100">
            {/* Sidebar */}
            <aside className="w-64 bg-white shadow-md flex flex-col">
                <div className="p-6 text-2xl font-bold text-purple-700 border-b">
                    Spa Admin
                </div>
                <nav className="flex-1 mt-6">
                    {navItems.map((item) => (
                         <button
                            key={item.name}
                            onClick={() => setActiveItem(item.name)}
                            className={`flex items-center w-full px-6 py-4 text-left text-gray-600 hover:bg-purple-50 hover:text-purple-700 transition-colors duration-200 ${activeItem === item.name ? 'bg-purple-100 text-purple-800 border-r-4 border-purple-600' : ''}`}
                        >
                            {item.icon}
                            <span className="font-medium">{item.name}</span>
                        </button>
                    ))}
                </nav>
                <div className="p-4 border-t">
                     <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-6 py-3 text-left text-gray-600 hover:bg-red-50 hover:text-red-700 transition-colors duration-200"
                    >
                        <LogoutIcon />
                        <span className="font-medium">Đăng xuất</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-10 overflow-y-auto">
                <header className="mb-10">
                    <h1 className="text-4xl font-extrabold text-gray-800">Dashboard</h1>
                    <p className="text-gray-500 mt-1">Hello, {auth.currentUser?.email || 'Admin'}!</p>
                </header>
                <div className="bg-white p-8 rounded-xl shadow-lg">
                    {renderContent()}
                </div>
            </main>
        </div>
    );
};

export default AdminDashboard;