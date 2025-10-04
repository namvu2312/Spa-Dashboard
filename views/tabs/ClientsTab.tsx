import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../services/firebaseService';

interface Client {
  id: string;
  name: string;
  phone: string;
  note?: string;
}

const ClientsTab: React.FC = () => {
    const [clients, setClients] = useState<Client[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // State for Toast Notification
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState<'success' | 'error'>('success');

    // State for Edit Note Modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedClient, setSelectedClient] = useState<Client | null>(null);
    const [noteText, setNoteText] = useState('');

    const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToastMessage(message);
        setToastType(type);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
    };

    useEffect(() => {
        const clientsCollection = collection(db, 'clients');
        const q = query(clientsCollection, orderBy('name'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const clientsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Client));
            setClients(clientsData);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching clients: ", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleOpenModal = (client: Client) => {
        setSelectedClient(client);
        setNoteText(client.note || '');
        setIsModalOpen(true);
    };

    const handleUpdateNote = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedClient) return;

        const originalClients = clients;
        const updatedClient = { ...selectedClient, note: noteText };

        // --- Optimistic Update ---
        setClients(prev => prev.map(c => c.id === selectedClient.id ? updatedClient : c));
        setIsModalOpen(false);
        triggerToast('Ghi chú đã được cập nhật thành công!');

        const clientRef = doc(db, 'clients', selectedClient.id);
        try {
            await updateDoc(clientRef, { note: noteText });
            // onSnapshot will ensure consistency
        } catch (error) {
            console.error("Error updating note: ", error);
            triggerToast('Lỗi: Không thể cập nhật. Đang hoàn tác.', 'error');
            // Revert state if update fails
            setClients(originalClients);
        } finally {
             setSelectedClient(null);
             setNoteText('');
        }
    };
    
    const handleDeleteClient = async (clientToDelete: Client) => {
        if (window.confirm("Bạn có chắc chắn muốn xóa khách hàng này?")) {
            const originalClients = clients;

            // --- Optimistic Update ---
            setClients(prev => prev.filter(c => c.id !== clientToDelete.id));
            triggerToast('Khách hàng đã được xóa thành công.');

            const clientRef = doc(db, 'clients', clientToDelete.id);
            try {
                await deleteDoc(clientRef);
            } catch (error) {
                console.error("Error deleting client: ", error);
                triggerToast('Lỗi: Không thể xóa khách hàng. Đang hoàn tác.', 'error');
                setClients(originalClients);
            }
        }
    };

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-3xl font-bold text-gray-800">Danh bạ Khách hàng</h2>
                <p className="mt-2 text-gray-600">Xem và quản lý thông tin khách hàng thân thiết.</p>
            </div>

            {isLoading ? (
                <p>Đang tải danh sách khách hàng...</p>
            ) : clients.length === 0 ? (
                <div className="text-center py-10 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">Chưa có khách hàng nào được lưu.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {clients.map(client => (
                        <div key={client.id} className="bg-white p-5 rounded-lg shadow-md border border-gray-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div className="flex-1">
                                <p className="font-bold text-lg text-purple-800">{client.name}</p>
                                <p className="text-gray-600">{client.phone}</p>
                                <p className="text-gray-500 italic mt-2">
                                    {client.note ? `Ghi chú: ${client.note}` : 'Chưa có ghi chú.'}
                                </p>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                                <button
                                    onClick={() => handleOpenModal(client)}
                                    className="px-4 py-2 text-sm font-medium text-blue-800 bg-blue-100 rounded-lg hover:bg-blue-200 transition-colors"
                                >
                                    Sửa ghi chú
                                </button>
                                <button
                                    onClick={() => handleDeleteClient(client)}
                                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                                >
                                    Xóa
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Edit Note Modal */}
            {isModalOpen && selectedClient && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-lg">
                        <h3 className="text-2xl font-bold mb-2">Chỉnh sửa ghi chú</h3>
                        <p className="text-gray-600 mb-6">Khách hàng: <span className="font-semibold text-purple-700">{selectedClient.name}</span></p>
                        
                        <form onSubmit={handleUpdateNote}>
                            <div>
                                <label htmlFor="client-note" className="block text-gray-700 font-medium mb-2">Ghi chú</label>
                                <textarea
                                    id="client-note"
                                    value={noteText}
                                    onChange={(e) => setNoteText(e.target.value)}
                                    className="w-full h-32 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    placeholder="Ví dụ: Dị ứng với sản phẩm X, thích trà gừng..."
                                />
                            </div>
                            <div className="flex justify-end gap-4 mt-8">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="py-2 px-5 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300">
                                    Hủy
                                </button>
                                <button type="submit" className="flex items-center justify-center py-2 px-5 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                                     Lưu thay đổi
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

export default ClientsTab;