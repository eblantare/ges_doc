// DocumentFormPage.tsx - Version avec options directement sur le formulaire
import { useState, useEffect, ChangeEvent, FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import Header from '../../components/Layout/Header';
import Footer from '../../components/Layout/Footer';
import { documentService, Document } from '../../services/document.service';

import { OnlineEditor } from './components/OnlineEditor';
import { DocumentPreview } from './components/DocumentPreview';
import { ScannerModal } from './components/ScannerModal';
import { DocumentFormData } from './types';

export default function DocumentFormPage() {
    const navigate = useNavigate();
    const { id } = useParams();
    const { user, isAuthenticated } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showScanner, setShowScanner] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [isEditingOnline, setIsEditingOnline] = useState(false);
    const [formData, setFormData] = useState<DocumentFormData>({
        titre: '', description: '', contenu: '', categorie: '', motCle: '', fichier: null, source: ''
    });

    const isEditMode = !!id;
    const [shouldLoad, setShouldLoad] = useState(false);

    const loadDocumentForEdit = async (documentId: number): Promise<void> => {
        try {
            setLoading(true);
            const data: Document = await documentService.getDocumentById(documentId);
            setFormData({
                titre: data.titre || '',
                description: data.description || '',
                contenu: data.contenu || '',
                categorie: data.categorie || '',
                motCle: data.motCle || '',
                fichier: null,
                source: 'online'
            });
            setIsEditingOnline(true);
            setError('');
        } catch {
            setError('Erreur lors du chargement du document');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        if (isEditMode && id) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setShouldLoad(true);
        }
    }, [isAuthenticated, navigate, id, isEditMode]);

    useEffect(() => {
        if (shouldLoad && id) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            loadDocumentForEdit(Number(id));
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setShouldLoad(false);
        }
    }, [shouldLoad, id]);

    const handleStartOnlineEditor = (): void => {
        setIsEditingOnline(true);
        setFormData((prev) => ({ ...prev, source: 'online' }));
    };

    const handleStartScan = (): void => {
        setShowScanner(true);
    };

    const handleStartImport = (): void => {
        document.getElementById('fileImport')?.click();
    };

    const handleScanComplete = (content: string): void => {
        setFormData((prev) => ({
            ...prev,
            contenu: content,
            source: 'scan',
            titre: prev.titre || 'Document scanné'
        }));
        setShowScanner(false);
        setShowPreview(true);
    };

    const handleFileImport = (e: ChangeEvent<HTMLInputElement>): void => {
        const file = e.target.files?.[0];
        if (file) {
            setFormData({
                ...formData,
                fichier: file,
                source: 'import',
                titre: formData.titre || file.name.replace(/\.[^/.]+$/, ''),
                contenu: `<p>Document importé : ${file.name}</p>`
            });
            setShowPreview(true);
        }
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();
        setLoading(true);
        try {
            const submitData = new FormData();
            Object.entries(formData).forEach(([key, value]) => {
                if (value !== null) submitData.append(key, value);
            });
            if (isEditMode && id) {
                await documentService.updateDocument(Number(id), submitData);
            } else {
                await documentService.createDocument(submitData);
            }
            navigate('/documents');
        } catch {
            setError("Erreur lors de l'enregistrement");
        } finally {
            setLoading(false);
        }
    };

    if (!user) return null;

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-gray-50">
                <Header user={user} />
                <main className="flex-1 max-w-6xl mx-auto px-4 py-8 w-full">
                    <div className="text-center py-12">Chargement du document...</div>
                </main>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />
            <main className="flex-1 max-w-6xl mx-auto px-4 py-8 w-full">
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-8 py-6">
                        <h1 className="text-2xl font-bold text-white">
                            {isEditMode ? 'Modifier le document' : 'Nouveau document'}
                        </h1>
                        {isEditMode && (
                            <p className="text-blue-100 mt-1">Modifiez les informations du document</p>
                        )}
                    </div>
                    <div className="p-8">
                        {error && <div className="mb-6 p-3 bg-red-50 text-red-700 rounded">{error}</div>}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Informations de base */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Titre du document *</label>
                                    <input
                                        value={formData.titre}
                                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                                            setFormData((prev) => ({ ...prev, titre: e.target.value }))
                                        }
                                        className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Catégorie</label>
                                    <select
                                        value={formData.categorie}
                                        onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                                            setFormData((prev) => ({ ...prev, categorie: e.target.value }))
                                        }
                                        className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="">Sélectionner...</option>
                                        <option value="FACTURE">Facture</option>
                                        <option value="RAPPORT">Rapport</option>
                                        <option value="CONTRAT">Contrat</option>
                                        <option value="LETTRE">Lettre</option>
                                        <option value="NOTE">Note de service</option>
                                        <option value="DEMANDE">Demande</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Description</label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                                        setFormData((prev) => ({ ...prev, description: e.target.value }))
                                    }
                                    className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                                    rows={3}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Mots-clés</label>
                                <input
                                    value={formData.motCle}
                                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                                        setFormData((prev) => ({ ...prev, motCle: e.target.value }))
                                    }
                                    className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                                    placeholder="séparés par des virgules"
                                />
                            </div>

                            {/* Options de création/édition du contenu */}
                            <div className="border-t border-gray-200 pt-4">
                                <label className="block text-sm font-medium mb-3">Contenu du document</label>

                                {/* Boutons d'action */}
                                <div className="flex flex-wrap gap-3 mb-4">
                                    <button
                                        type="button"
                                        onClick={handleStartOnlineEditor}
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors"
                                    >
                                        <span className="text-lg">✏️</span>
                                        Éditeur en ligne
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleStartScan}
                                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-2 transition-colors"
                                    >
                                        <span className="text-lg">📄</span>
                                        Scanner
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleStartImport}
                                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center gap-2 transition-colors"
                                    >
                                        <span className="text-lg">📁</span>
                                        Importer un fichier
                                    </button>
                                    {formData.contenu && (
                                        <button
                                            type="button"
                                            onClick={() => setShowPreview(true)}
                                            className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg flex items-center gap-2 transition-colors"
                                        >
                                            <span className="text-lg">👁️</span>
                                            Aperçu
                                        </button>
                                    )}
                                </div>

                                {/* Éditeur en ligne (affiché si actif) */}
                                {isEditingOnline && (
                                    <div className="mt-2">
                                        <OnlineEditor
                                            content={formData.contenu}
                                            onChange={(c: string) => setFormData((prev) => ({ ...prev, contenu: c }))}
                                        />
                                    </div>
                                )}

                                {/* Indicateur de source */}
                                {formData.source && formData.source !== 'online' && (
                                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
                                        📎 Document issu de : {formData.source === 'scan' ? 'Scan' : 'Import'}
                                    </div>
                                )}
                            </div>

                            {/* Actions du formulaire */}
                            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                                <button
                                    type="button"
                                    onClick={() => navigate('/documents')}
                                    className="px-4 py-2 border rounded hover:bg-gray-50"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 hover:bg-blue-700"
                                >
                                    {loading ? 'Enregistrement...' : (isEditMode ? 'Mettre à jour' : 'Créer le document')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </main>

            {/* Input caché pour l'import */}
            <input
                type="file"
                id="fileImport"
                className="hidden"
                onChange={handleFileImport}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg"
            />

            {/* Modal Scanner */}
            {showScanner && (
                <ScannerModal
                    onClose={() => setShowScanner(false)}
                    onScanComplete={handleScanComplete}
                />
            )}

            {/* Aperçu du document */}
            {showPreview && formData.contenu && (
                <DocumentPreview
                    document={formData}
                    onConfirm={() => {
                        setShowPreview(false);
                    }}
                    onModify={() => setShowPreview(false)}
                />
            )}

            <Footer />
        </div>
    );
}
