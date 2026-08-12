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

    const handleRestaurer = async (id: number): Promise<void> => {
        if (window.confirm(
            '⚠️ Restaurer ce document ?\n\n' +
            'Une copie de sauvegarde sera créée dans les archives avant restauration.\n' +
            'Le document original sera réactivé.'
        )) {
            try {
                const result = await archiveService.copyAndRestoreArchive(id);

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
            'ARCHIVE': 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200',
        };
        return colors[etat] || 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200';
    };

    const filteredDocuments = documents.filter((doc: Document) => {
        const matchTitre = doc.titre.toLowerCase().includes(searchTerm.toLowerCase());
        return matchTitre;
    });

    const isAdmin = user?.roles?.includes('ROLE_ADMIN') ?? false;

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-slate-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">

                {/* En-tête */}
                <div className="mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
                                {currentCategory ? currentCategory.icon : '📂'}
                            </div>
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                                        {categoryLabel}
                                    </h1>
                                    <span className="text-xs font-medium text-teal-700 bg-teal-50 ring-1 ring-inset ring-teal-200 px-2 py-0.5 rounded-full">
                                        {filteredDocuments.length} document{filteredDocuments.length > 1 ? 's' : ''}
                                    </span>
                                </div>
                                <p className="text-sm text-slate-500 mt-0.5">
                                    {currentCategory?.description || 'Ensemble des documents archivés, toutes catégories confondues'}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowUploadForm(!showUploadForm)}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm shadow-sm transition-colors self-start sm:self-auto ${
                                showUploadForm
                                    ? 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                                    : 'bg-teal-600 text-white hover:bg-teal-700'
                            }`}
                        >
                            <span className={`text-lg leading-none transition-transform duration-200 ${showUploadForm ? 'rotate-45' : ''}`}>+</span>
                            {showUploadForm ? 'Fermer' : 'Ajouter un document'}
                        </button>
                    </div>

                    {/* Navigation par catégories */}
                    <div className="mt-5 -mx-1 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
                        <button
                            type="button"
                            onClick={() => navigate('/archives')}
                            className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                                !categoryId
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                            }`}
                        >
                            Toutes
                        </button>
                        {archiveCategories.map((cat: { id: string; icon: string; label: string }) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => navigate(`/archives/${cat.id}`)}
                                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                                    categoryId === cat.id
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                                }`}
                            >
                                <span className="text-sm leading-none">{cat.icon}</span>
                                {cat.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Formulaire d'upload */}
                {showUploadForm && (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6 overflow-hidden">
                        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50/60">
                            <h2 className="text-sm font-semibold text-slate-900">
                                {currentCategory ? `Nouveau document — ${currentCategory.label}` : 'Nouveau document'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setShowUploadForm(false)}
                                className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
                                aria-label="Fermer"
                            >
                                ✕
                            </button>
                        </div>
                        <form onSubmit={handleUploadSubmit} className="p-6 space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1.5">Titre du document *</label>
                                    <input
                                        type="text"
                                        value={uploadForm.titre}
                                        onChange={(e: ChangeEvent<HTMLInputElement>) => setUploadForm({ ...uploadForm, titre: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-shadow"
                                        placeholder="Ex : Rapport mensuel janvier 2024"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1.5">Mots-clés</label>
                                    <input
                                        type="text"
                                        value={uploadForm.motCle}
                                        onChange={(e: ChangeEvent<HTMLInputElement>) => setUploadForm({ ...uploadForm, motCle: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-shadow"
                                        placeholder="Séparés par des virgules"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1.5">Description</label>
                                <textarea
                                    value={uploadForm.description}
                                    onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setUploadForm({ ...uploadForm, description: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-shadow resize-none"
                                    rows={2}
                                    placeholder="Description du document..."
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1.5">Fichier *</label>
                                <label className="flex items-center gap-3 w-full px-3 py-3 border border-dashed border-slate-300 rounded-lg text-sm cursor-pointer hover:border-teal-400 hover:bg-teal-50/30 transition-colors">
                                    <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">📎</span>
                                    <span className="text-slate-600 truncate">
                                        {uploadForm.fichier ? uploadForm.fichier.name : 'Cliquez pour choisir un fichier'}
                                    </span>
                                    <input
                                        type="file"
                                        onChange={handleFileChange}
                                        className="hidden"
                                        accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg"
                                        required
                                    />
                                </label>
                                <p className="text-xs text-slate-400 mt-1.5">PDF, Word, Excel, images — 10 Mo maximum</p>
                            </div>
                            {error && (
                                <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                                    {error}
                                </div>
                            )}
                            <div className="flex justify-end gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setShowUploadForm(false)}
                                    className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={uploading}
                                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    {uploading ? (
                                        <>
                                            <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                            Envoi en cours...
                                        </>
                                    ) : (
                                        <>📤 Archiver le document</>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {error && !showUploadForm && (
                    <div className="mb-6 flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-lg">
                        <span className="shrink-0">⚠️</span>
                        {error}
                    </div>
                )}

                {/* Barre de recherche */}
                <div className="mb-4">
                    <div className="relative max-w-md">
                        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </span>
                        <input
                            type="text"
                            placeholder="Rechercher par titre..."
                            value={searchTerm}
                            onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-shadow"
                        />
                    </div>
                </div>

                {/* Liste des documents */}
                {loading ? (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-slate-100 last:border-0 animate-pulse">
                                <div className="h-3 bg-slate-200 rounded w-16" />
                                <div className="h-3 bg-slate-200 rounded flex-1 max-w-xs" />
                                <div className="h-3 bg-slate-200 rounded w-20 hidden sm:block" />
                                <div className="h-5 bg-slate-200 rounded-full w-20 hidden sm:block" />
                                <div className="h-3 bg-slate-200 rounded w-16 ml-auto" />
                            </div>
                        ))}
                    </div>
                ) : filteredDocuments.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-slate-200">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-3xl mb-4">
                            📂
                        </div>
                        <p className="text-slate-500 text-sm">
                            {searchTerm ? 'Aucun document ne correspond à votre recherche' : 'Aucun document dans cette catégorie'}
                        </p>
                        {!searchTerm && (
                            <button
                                type="button"
                                onClick={() => setShowUploadForm(true)}
                                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
                            >
                                + Ajouter un document
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-100">
                                <thead className="bg-slate-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Référence</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Titre</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Catégorie</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Statut</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Créé le</th>
                                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                {filteredDocuments.map((doc: Document) => (
                                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 font-mono">{doc.reference}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{doc.titre}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                            {doc.categorie || '—'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2.5 py-1 inline-flex text-xs font-medium rounded-full ${getEtatBadge(doc.etat)}`}>
                                                {doc.etat?.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                            {new Date(doc.dateCreation).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                            <div className="flex justify-end items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(`/documents/${doc.id}`)}
                                                    className="p-2 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-teal-50 transition-colors"
                                                    title="Consulter"
                                                >
                                                    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRestaurer(doc.id)}
                                                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                                                    title="Restaurer"
                                                >
                                                    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                    </svg>
                                                </button>
                                                {isAdmin && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handlePurge(doc.id)}
                                                        className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                                                        title="Supprimer définitivement"
                                                    >
                                                        <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}
