import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, query, orderBy, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../../services/firebaseService';

interface Service {
  id: string;
  name: string;
  price: number;
}

interface ClientSuggestion {
    id: string;
    name: string;
    phone: string;
}

const AddIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
    </svg>
);


const ServicesTab: React.FC = () => {
    const [services, setServices] = useState<Service[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // State for Toast Notification
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState<'success' | 'error'>('success');

    
    // State for "Add Service" Modal
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newServiceName, setNewServiceName] = useState('');
    const [newServicePrice, setNewServicePrice] = useState('');
    const [addFormError, setAddFormError] = useState<string | null>(null);

    // State for "Book Appointment" Modal
    const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
    const [selectedService, setSelectedService] = useState<Service | null>(null);
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [appointmentDateTime, setAppointmentDateTime] = useState('');
    const [bookingFormError, setBookingFormError] = useState<string | null>(null);
    
    // State for customer suggestions
    const [suggestions, setSuggestions] = useState<ClientSuggestion[]>([]);
    const [isSuggestionsVisible, setIsSuggestionsVisible] = useState(false);

    const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToastMessage(message);
        setToastType(type);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000); // Hide after 3 seconds
    };

    useEffect(() => {
        const servicesCollection = collection(db, 'services');
        const q = query(servicesCollection, orderBy('name'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const servicesData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Service));
            setServices(servicesData);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching services: ", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleAddService = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newServiceName.trim() || !newServicePrice.trim()) {
            setAddFormError('Vui lòng điền đầy đủ thông tin.');
            return;
        }
        const price = parseFloat(newServicePrice);
        if (isNaN(price) || price <= 0) {
            setAddFormError('Giá tiền không hợp lệ.');
            return;
        }

        const newServiceData = {
            name: newServiceName,
            price: price
        };

        // --- Optimistic Update ---
        // Close modal and reset form immediately
        setIsAddModalOpen(false);
        setNewServiceName('');
        setNewServicePrice('');
        setAddFormError(null);
        triggerToast('Dịch vụ đã được thêm thành công!');
        
        try {
            // Perform the action in the background
            await addDoc(collection(db, 'services'), newServiceData);
            // onSnapshot will handle the final state update from the server.
        } catch (error) {
            console.error("Error adding service: ", error);
            triggerToast('Lỗi: Không thể thêm dịch vụ. Vui lòng thử lại.', 'error');
            // Revert state is handled automatically by onSnapshot if the write fails
        }
    };
    
    const handleOpenBookingModal = (service: Service) => {
        setSelectedService(service);
        setIsBookingModalOpen(true);
        // Reset form fields
        setCustomerName('');
        setCustomerPhone('');
        setAppointmentDateTime('');
        setBookingFormError(null);
        setSuggestions([]);
        setIsSuggestionsVisible(false);
    };

    const handleBookingSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!customerName.trim() || !customerPhone.trim() || !appointmentDateTime || !selectedService) {
            setBookingFormError('Vui lòng điền đầy đủ thông tin.');
            return;
        }

        const newAppointmentData = {
            customerName: customerName,
            customerPhone: customerPhone,
            appointmentDateTime: appointmentDateTime,
            serviceId: selectedService.id,
            serviceName: selectedService.name,
            servicePrice: selectedService.price,
            status: 'chưa đến' as const
        };

        // --- Optimistic Update ---
        setIsBookingModalOpen(false);
        setSelectedService(null);
        triggerToast('Lịch hẹn đã được tạo thành công!');

        try {
            await addDoc(collection(db, 'appointments'), newAppointmentData);
        } catch (error) {
            console.error("Error creating appointment: ", error);
            triggerToast('Lỗi: Không thể tạo lịch hẹn. Vui lòng thử lại.', 'error');
        }
    };

    const fetchSuggestions = async (name: string) => {
        if (!name.trim()) {
            setSuggestions([]);
            return;
        }
        try {
            const clientsRef = collection(db, 'clients');
            const q = query(
                clientsRef,
                where('name', '>=', name),
                where('name', '<=', name + '\uf8ff'),
                limit(5)
            );
            const querySnapshot = await getDocs(q);
            const clientsData = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as ClientSuggestion));
            setSuggestions(clientsData);
        } catch (error) {
            console.error("Error fetching client suggestions: ", error);
        }
    };

    const handleCustomerNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const name = e.target.value;
        setCustomerName(name);
        fetchSuggestions(name);
    };

    const handleSuggestionClick = (suggestion: ClientSuggestion) => {
        setCustomerName(suggestion.name);
        setCustomerPhone(suggestion.phone);
        setSuggestions([]);
        setIsSuggestionsVisible(false);
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-3xl font-bold text-gray-800">Quản lý Dịch vụ</h2>
                    <p className="mt-2 text-gray-600">Thêm dịch vụ mới hoặc đặt lịch hẹn nhanh cho khách hàng.</p>
                </div>
                <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="flex items-center bg-purple-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-purple-700 transition-colors"
                >
                   <AddIcon />
                    Thêm Dịch vụ
                </button>
            </div>
            
            {isLoading ? (
                <p>Đang tải dịch vụ...</p>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {services.map(service => (
                        <div key={service.id} className="bg-white rounded-lg shadow-lg p-6 flex flex-col justify-between border border-gray-200 hover:shadow-xl transition-shadow">
                            <div>
                                <h3 className="text-xl font-bold text-gray-800">{service.name}</h3>
                                <p className="text-purple-600 font-semibold text-lg mt-2">{formatPrice(service.price)}</p>
                            </div>
                            <button 
                                onClick={() => handleOpenBookingModal(service)}
                                className="mt-4 bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors w-full">
                                Đặt lịch
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Service Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md">
                        <h3 className="text-2xl font-bold mb-6">Thêm dịch vụ mới</h3>
                        <form onSubmit={handleAddService}>
                            <div className="mb-4">
                                <label htmlFor="service-name" className="block text-gray-700 font-medium mb-2">Tên dịch vụ</label>
                                <input
                                    id="service-name"
                                    type="text"
                                    value={newServiceName}
                                    onChange={(e) => setNewServiceName(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    placeholder="Ví dụ: Chăm sóc da mặt"
                                    required
                                />
                            </div>
                            <div className="mb-6">
                                <label htmlFor="service-price" className="block text-gray-700 font-medium mb-2">Giá tiền (VND)</label>
                                <input
                                    id="service-price"
                                    type="number"
                                    value={newServicePrice}
                                    onChange={(e) => setNewServicePrice(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    placeholder="Ví dụ: 500000"
                                    required
                                />
                            </div>
                            {addFormError && <p className="text-red-500 text-sm mb-4">{addFormError}</p>}
                            <div className="flex justify-end gap-4">
                                <button type="button" onClick={() => setIsAddModalOpen(false)} className="py-2 px-5 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300">
                                    Hủy
                                </button>
                                <button type="submit" className="flex items-center justify-center py-2 px-5 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                                    Lưu
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Booking Modal */}
            {isBookingModalOpen && selectedService && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md">
                        <h3 className="text-2xl font-bold mb-2">Đặt lịch hẹn</h3>
                        <p className="text-gray-600 mb-6">Dịch vụ: <span className="font-semibold text-purple-700">{selectedService.name}</span></p>
                        
                        <form onSubmit={handleBookingSubmit}>
                            <div className="space-y-4">
                                <div className="relative">
                                    <label htmlFor="customer-name" className="block text-gray-700 font-medium mb-2">Tên khách hàng</label>
                                    <input
                                        id="customer-name"
                                        type="text"
                                        value={customerName}
                                        onChange={handleCustomerNameChange}
                                        onFocus={() => setIsSuggestionsVisible(true)}
                                        onBlur={() => setTimeout(() => setIsSuggestionsVisible(false), 200)} // Delay to allow click on suggestion
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        placeholder="Gõ để tìm kiếm khách hàng..."
                                        autoComplete="off"
                                        required
                                    />
                                    {isSuggestionsVisible && suggestions.length > 0 && (
                                        <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-md mt-1 shadow-lg max-h-40 overflow-y-auto">
                                            {suggestions.map(client => (
                                                <li
                                                    key={client.id}
                                                    className="px-4 py-2 cursor-pointer hover:bg-purple-50"
                                                    onMouseDown={() => handleSuggestionClick(client)} // use onMouseDown to fire before onBlur
                                                >
                                                    <p className="font-semibold">{client.name}</p>
                                                    <p className="text-sm text-gray-500">{client.phone}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                                 <div>
                                    <label htmlFor="customer-phone" className="block text-gray-700 font-medium mb-2">Số điện thoại</label>
                                    <input
                                        id="customer-phone"
                                        type="tel"
                                        value={customerPhone}
                                        onChange={(e) => setCustomerPhone(e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        placeholder="0901234567"
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="appointment-datetime" className="block text-gray-700 font-medium mb-2">Ngày giờ hẹn</label>
                                    <input
                                        id="appointment-datetime"
                                        type="datetime-local"
                                        value={appointmentDateTime}
                                        onChange={(e) => setAppointmentDateTime(e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        required
                                    />
                                </div>
                            </div>
                            {bookingFormError && <p className="text-red-500 text-sm mt-4">{bookingFormError}</p>}
                            <div className="flex justify-end gap-4 mt-8">
                                <button type="button" onClick={() => setIsBookingModalOpen(false)} className="py-2 px-5 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300">
                                    Hủy
                                </button>
                                <button type="submit" className="flex items-center justify-center py-2 px-5 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                                    Xác nhận
                                </button>
                            </div>
                        </form>
                    </div>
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

export default ServicesTab;