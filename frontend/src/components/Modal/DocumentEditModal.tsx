// frontend/src/components/Modal/DocumentEditModal.tsx
import { useState, useEffect } from 'react';
import { Document } from '../../services/document.service';
import api from '../../services/api';
import Modal from './Modal';

interface DocumentEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    document: Document | null;
    onSave: (updatedDocument: Document) => void;
}

interface DocumentFormData {
    titre: string;
    description: string;
    categorie: string;
    motCle: string;
    reference: string;
}

interface CurrentFile {
    name: string;
    url: string;
}

const CATEGORIES = [
    { value: 'COURRIER_ARRIVE', label: 'Courrier arrivé' },
    { value: 'COURRIER_DEPART', label: 'Courrier départ' },
    { value: 'TDR', label: 'TDR' },
    { value: 'AUTRE', label: 'Autre document' }
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export default function DocumentEditModal({ isOpen, onClose, document, onSave }: DocumentEditModalProps) {
    const [formData, setFormData] = useState<DocumentFormData>({
        titre: '',
        description: '',
        categorie: '',
        motCle: '',
        reference: ''
    });
    const [loading, setLoading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [error, setError] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [currentFile, setCurrentFile] = useState<CurrentFile | null>(null);

    useEffect(() => {
        if (document) {
            setFormData({
                titre: document.titre || '',
                description: document.description || '',
                categorie: document.categorie || '',
                motCle: document.motCle || '',
                reference: document.reference || ''
            });

            // 🔥 Afficher le fichier existant
            if (document.cheminFichierOriginal) {
                const fileName = document.cheminFichierOriginal.split('/').pop() || document.cheminFichierOriginal;
                const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';
                const fileUrl = document.cheminFichierOriginal.startsWith('http')
                    ? document.cheminFichierOriginal
                    : `${API_BASE_URL}${document.cheminFichierOriginal}`;

                setCurrentFile({
                    name: fileName,
                    url: fileUrl
                });
            } else {
                setCurrentFile(null);
            }
        }
    }, [document]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (file.size > MAX_FILE_SIZE) {
                setError(`❌ Le fichier est trop volumineux (${(file.size / 1024 / 1024).toFixed(2)} MB). Taille maximale : 10 MB.`);
                e.target.value = '';
                return;
            }
            setSelectedFile(file);
            setCurrentFile(null);
            setError('');
        }
    };

    const extractContentData = (contenu: string | undefined): Record<string, any> => {
        if (!contenu) return {};
        try {
            return JSON.parse(contenu);
        } catch {
            try {
                const parser = new DOMParser();
                const doc = parser.parseFromString(contenu, 'text/html');
                const paragraphs = doc.querySelectorAll('p');
                const data: Record<string, string> = {};
                paragraphs.forEach(p => {
                    const text = p.textContent || '';
                    if (text.includes('Expéditeur:')) {
                        data.expediteur = text.replace('Expéditeur:', '').trim();
                    } else if (text.includes('N° correspondance:')) {
                        data.numeroCorrespondance = text.replace('N° correspondance:', '').trim();
                    } else if (text.includes('Objet:')) {
                        data.objet = text.replace('Objet:', '').trim();
                    } else if (text.includes('Service:')) {
                        data.serviceDestinataire = text.replace('Service:', '').trim();
                    }
                });
                return data;
            } catch {
                return {};
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!document) return;

        setLoading(true);
        setUploadProgress(0);
        setError('');

        try {
            const formDataToSend = new FormData();

            const existingData = extractContentData(document.contenu);
            const dataJson = JSON.stringify({
                ...existingData,
                titre: formData.titre,
                description: formData.description,
                categorie: formData.categorie,
                motCle: formData.motCle,
                reference: formData.reference
            });

            formDataToSend.append('data', dataJson);

            // 🔥 Envoyer le fichier seulement si un nouveau est sélectionné
            if (selectedFile) {
                formDataToSend.append('file', selectedFile);
            }

            console.log('📤 Données envoyées:', {
                data: dataJson,
                file: selectedFile?.name || 'Conserver l\'existant',
                id: document.id
            });

            // 🔥 Utiliser axios avec progression
            const response = await api.put(`/documents/${document.id}`, formDataToSend, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                onUploadProgress: (progressEvent) => {
                    if (progressEvent.total) {
                        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                        setUploadProgress(percentCompleted);
                    }
                },
            });

            if (response.data && response.data.data) {
                onSave(response.data.data);
                onClose();
            } else {
                setError('❌ Erreur lors de la mise à jour du document.');
            }
        } catch (err) {
            console.error('❌ Erreur de mise à jour:', err);
            setError('❌ Erreur lors de la mise à jour du document. Vérifiez les champs et réessayez.');
        } finally {
            setLoading(false);
            setUploadProgress(0);
        }
    };

    if (!document) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Modifier le document" size="lg">
            <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                    <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
                        {error}
                    </div>
                )}

                {/* Titre */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Titre <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        name="titre"
                        value={formData.titre}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                        placeholder="Titre du document"
                    />
                </div>

                {/* Catégorie */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Catégorie <span className="text-red-500">*</span>
                    </label>
                    <select
                        name="categorie"
                        value={formData.categorie}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                        <option value="">Sélectionner une catégorie</option>
                        {CATEGORIES.map(cat => (
                            <option key={cat.value} value={cat.value}>{cat.label}</option>
                        ))}
                    </select>
                </div>

                {/* Référence et Mot clé */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Référence</label>
                        <input
                            type="text"
                            name="reference"
                            value={formData.reference}
                            onChange={handleChange}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            placeholder="Ex: 2024/001"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Mot clé</label>
                        <input
                            type="text"
                            name="motCle"
                            value={formData.motCle}
                            onChange={handleChange}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            placeholder="Mot clé pour la recherche"
                        />
                    </div>
                </div>

                {/* Description */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        rows={3}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                        placeholder="Description du document"
                    />
                </div>

                {/* Fichier */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fichier joint</label>

                    {/* 🔥 Fichier existant */}
                    {currentFile && !selectedFile && (
                        <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                <span className="text-sm font-medium text-gray-700">{currentFile.name}</span>
                            </div>
                            <a
                                href={currentFile.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                            >
                                📄 Voir
                            </a>
                        </div>
                    )}

                    {/* 🔥 Input pour remplacer */}
                    <div className="flex items-center gap-4 flex-wrap">
                        <input
                            type="file"
                            onChange={handleFileChange}
                            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                        />
                        {selectedFile && (
                            <span className="text-sm text-blue-600 font-medium">
                                {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
                            </span>
                        )}
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                        {currentFile && !selectedFile
                            ? '💡 Laissez vide pour conserver le fichier actuel'
                            : 'PDF, Word, Excel, Images (max 10MB)'
                        }
                    </p>

                    {/* 🔥 Barre de progression */}
                    {loading && uploadProgress > 0 && uploadProgress < 100 && (
                        <div className="mt-2">
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div
                                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                                    style={{ width: `${uploadProgress}%` }}
                                ></div>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">{uploadProgress}% téléchargé...</p>
                        </div>
                    )}
                </div>

                {/* Boutons */}
                <div className="pt-4 border-t border-gray-200 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition-colors"
                        disabled={loading}
                    >
                        Annuler
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {loading ? (
                            <>
                                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Enregistrement...
                            </>
                        ) : (
                            'Enregistrer les modifications'
                        )}
                    </button>
                </div>
            </form>
        </Modal>
    );
}