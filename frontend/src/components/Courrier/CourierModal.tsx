import { useState, useEffect, useCallback } from 'react';
import { CourierArrive, CourierFormData } from './types';

interface CourierModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: CourierFormData) => void;
    editingCourier?: CourierArrive | null;
}

export const CourierModal = ({ isOpen, onClose, onSave, editingCourier }: CourierModalProps) => {
    const [formData, setFormData] = useState<Omit<CourierFormData, 'fichier'>>({
        dateArrivee: '',
        dateCorrespondance: '',
        numeroCorrespondance: '',
        expediteur: '',
        objet: '',
        serviceDestinataire: ''
    });
    const [fichier, setFichier] = useState<File | null>(null);

    const initializeForm = useCallback(() => {
        if (editingCourier) {
            return {
                dateArrivee: editingCourier.dateArrivee || '',
                dateCorrespondance: editingCourier.dateCorrespondance || '',
                numeroCorrespondance: editingCourier.numeroCorrespondance || '',
                expediteur: editingCourier.expediteur || '',
                objet: editingCourier.objet || '',
                serviceDestinataire: editingCourier.serviceDestinataire || ''
            };
        }
        return {
            dateArrivee: new Date().toISOString().split('T')[0],
            dateCorrespondance: '',
            numeroCorrespondance: '',
            expediteur: '',
            objet: '',
            serviceDestinataire: ''
        };
    }, [editingCourier]);

    useEffect(() => {
        setFormData(initializeForm());
    }, [initializeForm]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const maxSize = 50 * 1024 * 1024;
            if (file.size > maxSize) {
                alert(`❌ Le fichier est trop volumineux (${(file.size / 1024 / 1024).toFixed(2)} MB). Taille maximale : 50 MB.`);
                e.target.value = '';
                return;
            }
            setFichier(file);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ ...formData, fichier });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center rounded-t-2xl">
                    <h2 className="text-xl font-bold text-white">
                        {editingCourier ? 'Modifier le courrier' : 'Nouveau courrier arrivé'}
                    </h2>
                    <button onClick={onClose} className="text-white/80 hover:text-white">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date arrivée *</label>
                            <input type="date" value={formData.dateArrivee}
                                   onChange={(e) => setFormData({ ...formData, dateArrivee: e.target.value })}
                                   className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date correspondance *</label>
                            <input type="date" value={formData.dateCorrespondance}
                                   onChange={(e) => setFormData({ ...formData, dateCorrespondance: e.target.value })}
                                   className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">N° correspondance *</label>
                            <input type="text" value={formData.numeroCorrespondance}
                                   onChange={(e) => setFormData({ ...formData, numeroCorrespondance: e.target.value })}
                                   placeholder="Ex: 2024/001/PNLP"
                                   className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Expéditeur *</label>
                            <input type="text" value={formData.expediteur}
                                   onChange={(e) => setFormData({ ...formData, expediteur: e.target.value })}
                                   placeholder="Nom de l'expéditeur"
                                   className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" required />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Objet *</label>
                        <textarea value={formData.objet}
                                  onChange={(e) => setFormData({ ...formData, objet: e.target.value })}
                                  rows={3} placeholder="Objet du courrier"
                                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" required />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Service destinataire *</label>
                        <input type="text" value={formData.serviceDestinataire}
                               onChange={(e) => setFormData({ ...formData, serviceDestinataire: e.target.value })}
                               placeholder="Ex: PNLP, DLMPSP, DGAS..."
                               className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" required />
                    </div>

                    <div className="border-t pt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Fichier joint</label>
                        <div className="flex flex-wrap gap-3">
                            <div className="flex-1">
                                <input type="file" onChange={handleFileChange}
                                       className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                       accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" />
                                <p className="text-xs text-gray-500 mt-1">PDF, Word, Excel, Images (max 50MB)</p>
                            </div>
                        </div>
                        {fichier && (
                            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2">
                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="text-sm text-green-700">{fichier.name}</span>
                                <span className="text-xs text-green-500">({(fichier.size / 1024).toFixed(2)} KB)</span>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button onClick={onClose} className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl">Annuler</button>
                        <button type="submit" className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl">
                            {editingCourier ? 'Modifier' : 'Enregistrer'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};