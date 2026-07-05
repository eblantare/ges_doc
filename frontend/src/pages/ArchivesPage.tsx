// frontend/src/pages/ArchivesPage.tsx
import { useState, useEffect, useCallback, ChangeEvent, FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Layout/Header';
import Footer from '../components/Layout/Footer';
import { Document } from '../services/document.service';
import { archiveService, archiveCategories } from '../services/archive.service';


export default function ArchivesPage() {
    const navigate = useNavigate()
    const { categoryId } = useParams<{ categoryId: string }>();
    const { user, isAuthenticated } = useAuth();
    const [documents, setDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [showUploadForm, setShowUploadForm] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadForm, setUploadForm] = useState({
        titre: '',
        description: '',
        fichier: null as File | null,
        motCle: ''
    });

    // Trouver la catégorie actuelle
    const currentCategory = archiveCategories.find((cat: { id: string }) => cat.id === categoryId);
    const categoryLabel = currentCategory?.label || 'Toutes les archives';

    const loadArchives = useCallback(async (): Promise<void> => {
        try {
            setLoading(true);
            let data: Document[];

            if (categoryId && currentCategory) {
                data = await archiveService.getArchivesByCategory(currentCategory.code);
            } else {
                data = await archiveService.getAllArchives();
            }

            setDocuments(data);
            setError('');
        } catch {
            setError('Erreur lors du chargement des archives');
        } finally {
            setLoading(false);
        }
    }, [categoryId, currentCategory]);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        loadArchives();
    }, [isAuthenticated, navigate, loadArchives]);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>): void => {
        if (e.target.files && e.target.files[0]) {
            setUploadForm({ ...uploadForm, fichier: e.target.files[0] });
        }
    };

    const handleUploadSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();

        if (!uploadForm.fichier) {
            setError('Veuillez sélectionner un fichier');
            return;
        }

        if (!currentCategory) {
            setError('Séléctionnez une catégorie non trouvée');
            return;
        }

        setUploading(true);
        setError('');

        try {
            await archiveService.uploadArchiveDocument(currentCategory.code, {
                titre: uploadForm.titre || uploadForm.fichier.name,
                description: uploadForm.description || '',
                contenu: `<p>Document archivé : ${uploadForm.fichier.name}</p>`,
                motCle: uploadForm.motCle || '',
                fichier: uploadForm.fichier
            });

            setShowUploadForm(false);
            setUploadForm({ titre: '', description: '', fichier: null, motCle: '' });
            await loadArchives();
        } catch {
            setError("Erreur lors de l'upload du document");
        } finally {
            setUploading(false);
        }
    };

    // Dans ArchivesPage.tsx - Remplacer handleRestaurer par :

    const handleRestaurer = async (id: number): Promise<void> => {
        if (window.confirm(
            '⚠️ Restaurer ce document ?\n\n' +
            'Une copie de sauvegarde sera créée dans les archives avant restauration.\n' +
            'Le document original sera réactivé.'
        )) {
            try {
                // ✅ Utiliser la méthode avec copie
                const result = await archiveService.copyAndRestoreArchive(id);

                // Afficher un message avec les détails
                alert(
                    `✅ Document restauré avec succès !\n\n` +
                    `📄 Original restauré : ${result.original.titre}\n` +
                    `📂 Copie de sauvegarde : ${result.copy.titre}\n` +
                    `ID copie : ${result.copy.id}\n\n` +
                    `La copie reste disponible dans les archives.`
                );

                await loadArchives();
            } catch {
                setError('Erreur lors de la restauration');
            }
        }
    };

    const handlePurge = async (id: number): Promise<void> => {
        if (window.confirm('⚠️ Supprimer définitivement ce document ? Action irréversible.')) {
            try {
                await archiveService.deleteArchivePermanent(id);
                await loadArchives();
            } catch {
                setError('Erreur lors de la suppression');
            }
        }
    };

    const getEtatBadge = (etat: string): string => {
        const colors: Record<string, string> = {
            'ARCHIVE': 'bg-purple-100 text-purple-800',
        };
        return colors[etat] || 'bg-gray-100 text-gray-800';
    };

    const filteredDocuments = documents.filter((doc: Document) => {
        const matchTitre = doc.titre.toLowerCase().includes(searchTerm.toLowerCase());
        return matchTitre;
    });

    const isAdmin = user?.roles?.includes('ROLE_ADMIN') ?? false;

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                {/* En-tête */}
                <div className="mb-6">
                    <div className="flex justify-between items-start flex-wrap gap-4">
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-2xl font-bold text-gray-900">
                                    {currentCategory ? `${currentCategory.icon} ${categoryLabel}` : '📂 Archives'}
                                </h1>
                                <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                    {filteredDocuments.length} document(s)
                                </span>
                            </div>
                            {currentCategory?.description && (
                                <p className="text-gray-500 text-sm mt-1">{currentCategory.description}</p>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            {/* Bouton + professionnel */}
                            <button
                                type="button"
                                onClick={() => setShowUploadForm(!showUploadForm)}
                                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 shadow-md hover:shadow-lg ${
                                    showUploadForm
                                        ? 'bg-red-500 hover:bg-red-600 rotate-45'
                                        : 'bg-blue-600 hover:bg-blue-700 hover:scale-110'
                                } text-white text-2xl font-light`}
                                title="Ajouter un document"
                            >
                                <span className="leading-none">+</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/archives')}
                                className={`px-4 py-2 rounded-lg border transition-colors ${
                                    !categoryId
                                        ? 'bg-blue-50 border-blue-500 text-blue-600'
                                        : 'border-gray-300 hover:bg-gray-50 text-gray-700'
                                }`}
                            >
                                Toutes
                            </button>
                        </div>
                    </div>

                    {/* Navigation rapide par catégories */}
                    <div className="flex flex-wrap gap-2 mt-4">
                        {archiveCategories.map((cat: { id: string; icon: string; label: string }) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => navigate(`/archives/${cat.id}`)}
                                className={`px-3 py-1.5 rounded-lg text-sm flex items-center gap-1 transition-colors ${
                                    categoryId === cat.id
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                            >
                                <span>{cat.icon}</span>
                                {cat.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Formulaire d'upload */}
                {showUploadForm && (
                    <div className="bg-white rounded-lg shadow-lg p-6 mb-6 border-l-4 border-blue-500 animate-slideDown">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-semibold text-gray-900">
                                {currentCategory ? `Ajouter un document - ${currentCategory.label}` : 'Ajouter un document'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setShowUploadForm(false)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                ✕
                            </button>
                        </div>
                        <form onSubmit={handleUploadSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Titre du document *</label>
                                    <input
                                        type="text"
                                        value={uploadForm.titre}
                                        onChange={(e: ChangeEvent<HTMLInputElement>) => setUploadForm({ ...uploadForm, titre: e.target.value })}
                                        className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                                        placeholder="Ex: Rapport mensuel janvier 2024"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Mots-clés</label>
                                    <input
                                        type="text"
                                        value={uploadForm.motCle}
                                        onChange={(e: ChangeEvent<HTMLInputElement>) => setUploadForm({ ...uploadForm, motCle: e.target.value })}
                                        className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                                        placeholder="séparés par des virgules"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Description</label>
                                <textarea
                                    value={uploadForm.description}
                                    onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setUploadForm({ ...uploadForm, description: e.target.value })}
                                    className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                                    rows={2}
                                    placeholder="Description du document..."
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Fichier *</label>
                                <input
                                    type="file"
                                    onChange={handleFileChange}
                                    className="w-full p-2 border rounded"
                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg"
                                    required
                                />
                                <p className="text-xs text-gray-500 mt-1">PDF, Word, Excel, Images (max 10MB)</p>
                            </div>
                            {error && <div className="text-red-600 text-sm">{error}</div>}
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowUploadForm(false)}
                                    className="px-4 py-2 border rounded hover:bg-gray-50"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={uploading}
                                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {uploading ? 'Upload en cours...' : '📤 Uploader le document'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {/* Barre de recherche */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="Rechercher par titre..."
                                value={searchTerm}
                                onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Liste des documents */}
                {loading ? (
                    <div className="text-center py-8">Chargement des archives...</div>
                ) : filteredDocuments.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow">
                        <div className="text-6xl mb-4">📂</div>
                        <p className="text-gray-500">Aucun document dans cette catégorie</p>
                        <button
                            type="button"
                            onClick={() => setShowUploadForm(true)}
                            className="mt-4 text-blue-600 hover:text-blue-800"
                        >
                            Ajouter un document
                        </button>
                    </div>
                ) : (
                    <div className="bg-white rounded-lg shadow overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Référence</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Titre</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Catégorie</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Créé le</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                            </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                            {filteredDocuments.map((doc: Document) => (
                                <tr key={doc.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{doc.reference}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{doc.titre}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {doc.categorie || '-'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 inline-flex text-xs leading-4 font-semibold rounded-full ${getEtatBadge(doc.etat)}`}>
                                                {doc.etat?.replace('_', ' ')}
                                            </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {new Date(doc.dateCreation).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <div className="flex justify-end space-x-2">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/documents/${doc.id}`)}
                                                className="text-blue-600 hover:text-blue-800"
                                                title="Consulter"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                </svg>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleRestaurer(doc.id)}
                                                className="text-green-600 hover:text-green-800"
                                                title="Restaurer"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                </svg>
                                            </button>
                                            {isAdmin && (
                                                <button
                                                    type="button"
                                                    onClick={() => handlePurge(doc.id)}
                                                    className="text-red-600 hover:text-red-800"
                                                    title="Supprimer définitivement"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}