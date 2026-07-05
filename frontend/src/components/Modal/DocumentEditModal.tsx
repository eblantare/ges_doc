// frontend/src/components/Modal/DocumentEditModal.tsx
import { useState, useEffect } from 'react';
import { Document, documentService } from '../../services/document.service';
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
    contenu: string;
    categorie: string;
    motCle: string;
    reference: string;
}

const CATEGORIES = [
    { value: 'COURRIER_ARRIVE', label: 'Courrier arrivé' },
    { value: 'COURRIER_DEPART', label: 'Courrier départ' },
    { value: 'TDR', label: 'TDR' },
    { value: 'AUTRE', label: 'Autre document' }
];

export default function DocumentEditModal({ isOpen, onClose, document, onSave }: DocumentEditModalProps) {
    const [formData, setFormData] = useState<DocumentFormData>({
        titre: '',
        description: '',
        contenu: '',
        categorie: '',
        motCle: '',
        reference: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    useEffect(() => {
        if (document) {
            setFormData({
                titre: document.titre || '',
                description: document.description || '',
                contenu: document.contenu || '',
                categorie: document.categorie || '',
                motCle: document.motCle || '',
                reference: document.reference || ''
            });
        }
    }, [document]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const maxSize = 50 * 1024 * 1024; // 50MB
            if (file.size > maxSize) {
                setError(`❌ Le fichier est trop volumineux (${(file.size / 1024 / 1024).toFixed(2)} MB). Taille maximale : 50 MB.`);
                e.target.value = '';
                return;
            }
            setSelectedFile(file);
            setError('');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!document) return;

        setLoading(true);
        setError('');

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('titre', formData.titre);
            formDataToSend.append('description', formData.description);
            formDataToSend.append('contenu', formData.contenu);
            formDataToSend.append('categorie', formData.categorie);
            formDataToSend.append('motCle', formData.motCle);
            formDataToSend.append('reference', formData.reference);

            if (selectedFile) {
                formDataToSend.append('fichier', selectedFile);
            }

            const updatedDocument = await documentService.updateDocument(document.id, formDataToSend);
            onSave(updatedDocument);
            onClose();
        } catch (err) {
            console.error('Erreur de mise à jour:', err);
            setError('❌ Erreur lors de la mise à jour du document');
        } finally {
            setLoading(false);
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

                {/* Contenu */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Contenu</label>
                    <textarea
                        name="contenu"
                        value={formData.contenu}
                        onChange={handleChange}
                        rows={5}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors font-mono text-sm"
                        placeholder="Contenu du document (HTML accepté)"
                    />
                    <p className="mt-1 text-xs text-gray-500">Vous pouvez utiliser du HTML pour le formatage</p>
                </div>

                {/* Fichier */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fichier joint</label>
                    <div className="flex items-center gap-4">
                        <input
                            type="file"
                            onChange={handleFileChange}
                            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                        />
                        {document.cheminFichierOriginal && !selectedFile && (
                            <span className="text-sm text-green-600">
                                ✓ Fichier existant
                            </span>
                        )}
                        {selectedFile && (
                            <span className="text-sm text-blue-600">
                                {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
                            </span>
                        )}
                    </div>
                    <p className="mt-1 text-xs text-gray-500">PDF, Word, Excel, Images (max 50MB)</p>
                </div>

                {/* Boutons */}
                <div className="pt-4 border-t border-gray-200 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition-colors"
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