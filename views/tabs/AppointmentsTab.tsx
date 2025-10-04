import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where, doc, updateDoc, addDoc, getDocs, limit } from 'firebase/firestore';
import { db } from '../../services/firebaseService';

interface Appointment {
  id: string;
  customerName: string;
  customerPhone: string;
  appointmentDateTime: string;
  serviceName: string;
  servicePrice: number;
  status: 'chưa đến' | 'đã đến' | 'đã hủy';
}

const AppointmentsTab: React.FC = () => {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [addedClients, setAddedClients] = useState<Set<string>>(new Set());
    
    // State for Toast Notification
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState<'success' | 'error'>('success');


    const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToastMessage(message);
        setToastType(type);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000); // Hide after 3 seconds
    };

    useEffect(() => {
        const appointmentsCollection = collection(db, 'appointments');
        const q = query(appointmentsCollection, where('status', '==', 'chưa đến'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const appointmentsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Appointment));
            // Sắp xếp theo ngày giờ hẹn
            appointmentsData.sort((a, b) => new Date(a.appointmentDateTime).getTime() - new Date(b.appointmentDateTime).getTime());
            setAppointments(appointmentsData);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching appointments: ", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleCheckIn = async (appointmentToCheckIn: Appointment) => {
        // --- Optimistic Update ---
        // Remove the appointment from the list immediately
        const originalAppointments = appointments;
        setAppointments(prev => prev.filter(app => app.id !== appointmentToCheckIn.id));
        triggerToast('Check-in thành công!');
        
        const appointmentRef = doc(db, 'appointments', appointmentToCheckIn.id);
        try {
            await updateDoc(appointmentRef, { status: 'đã đến' });
        } catch (error) {
            console.error("Error updating appointment status: ", error);
            triggerToast('Lỗi: Không thể check-in. Đang hoàn tác.', 'error');
            // Revert the state if the update fails
            setAppointments(originalAppointments);
        }
    };

    const handleAddToClients = async (appointment: Appointment) => {
        try {
            const clientsRef = collection(db, 'clients');
            const q = query(clientsRef, where('phone', '==', appointment.customerPhone), limit(1));
            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                await addDoc(clientsRef, {
                    name: appointment.customerName,
                    phone: appointment.customerPhone,
                    createdAt: new Date()
                });
                 triggerToast('Đã thêm khách hàng mới vào danh bạ!');
            } else {
                 triggerToast('Khách hàng đã có trong danh bạ.');
            }
            setAddedClients(prev => new Set(prev).add(appointment.id));

        } catch (error) {
            console.error("Error adding client: ", error);
            triggerToast('Lỗi: Không thể lưu khách hàng.', 'error');
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('vi-VN', {
            dateStyle: 'full',
            timeStyle: 'short',
        }).format(date);
    };
    
     const formatPrice = (price: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
    };

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-3xl font-bold text-gray-800">Lịch hẹn sắp tới</h2>
                <p className="mt-2 text-gray-600">Danh sách các lịch hẹn của khách hàng chưa check-in.</p>
            </div>

            {isLoading ? (
                <p>Đang tải lịch hẹn...</p>
            ) : appointments.length === 0 ? (
                <div className="text-center py-10 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">Không có lịch hẹn nào sắp tới.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {appointments.map(app => (
                        <div key={app.id} className="bg-white p-5 rounded-lg shadow-md border border-gray-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div className="flex-1">
                                <p className="font-bold text-lg text-purple-800">{app.customerName}</p>
                                <p className="text-gray-600">{app.customerPhone}</p>
                                <p className="text-gray-800 mt-2">Dịch vụ: <span className="font-semibold">{app.serviceName}</span> ({formatPrice(app.servicePrice)})</p>
                                <p className="text-gray-800">Thời gian: <span className="font-semibold">{formatDate(app.appointmentDateTime)}</span></p>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                                <button
                                    onClick={() => handleAddToClients(app)}
                                    disabled={addedClients.has(app.id)}
                                    className="flex items-center justify-center px-4 py-2 text-sm font-medium text-yellow-800 bg-yellow-100 rounded-lg hover:bg-yellow-200 disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors"
                                >
                                    <span className="mr-2">⭐️</span>
                                    Lưu khách
                                </button>
                                <button
                                    onClick={() => handleCheckIn(app)}
                                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors"
                                >
                                    Check-in
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
             {showToast && (
                <div className={`fixed bottom-5 right-5 text-white py-3 px-6 rounded-lg shadow-lg animate-fade-in-out z-50 ${toastType === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
                    <p>{toastMessage}</p>
                </div>
            )}
        </div>
    );
};

export default AppointmentsTab;