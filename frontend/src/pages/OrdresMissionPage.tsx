// frontend/src/pages/OrdresMissionPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { documentService, Document } from '@services/document.service';
import Pagination from '@components/Table/Pagination';

export default function OrdresMissionPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [documents, setDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterEtat, setFilterEtat] = useState('');

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const loadDocuments = useCallback(async () => {
        try {
            setLoading(true);
            const data = await documentService.getAllDocuments();
            // 🔥 Filtrer pour "Ordres de mission"
            const filtered = data.filter(doc =>
                doc.categorie === 'ORDRE_MISSION' ||
                doc.categorie === 'MISSION'
            );
            setDocuments(filtered);
            setError('');
        } catch (err) {
            console.error('Erreur de chargement:', err);
            setError('Erreur lors du chargement des documents');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        loadDocuments();
    }, [isAuthenticated, navigate, loadDocuments]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterEtat]);

    const handleDelete = async (id: number) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
            try {
                await documentService.deleteDocument(id);
                await loadDocuments();
                alert('✅ Document supprimé avec succès !');
            } catch (err) {
                console.error('Erreur de suppression:', err);
                setError('Erreur lors de la suppression');
            }
        }
    };

    const handleDownload = async (id: number, filename: string) => {
        try {
            const blob = await documentService.downloadDocument(id);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename || `ordre-mission-${id}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Erreur de téléchargement:', err);
            setError('Erreur lors du téléchargement du fichier');
        }
    };

    const getEtatBadge = (etat: string) => {
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-800',
            'EN_ATTENTE_CHEF': 'bg-yellow-100 text-yellow-800',
            'EN_ATTENTE_DIRECTEUR': 'bg-orange-100 text-orange-800',
            'EN_COURS': 'bg-blue-100 text-blue-800',
            'VALIDE': 'bg-green-100 text-green-800',
            'ARCHIVE': 'bg-purple-100 text-purple-800',
            'REJETE_CHEF': 'bg-red-100 text-red-800',
            'REJETE_DIRECTEUR': 'bg-red-100 text-red-800',
            'REJETE': 'bg-red-100 text-red-800',
            'SOUMIS': 'bg-indigo-100 text-indigo-800',
            'RETOURNE': 'bg-orange-100 text-orange-800',
            'TRANSFERE': 'bg-blue-100 text-blue-800'
        };
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'EN_ATTENTE_CHEF': 'En attente chef',
            'EN_ATTENTE_DIRECTEUR': 'En attente directeur',
            'EN_COURS': 'En cours',
            'VALIDE': 'Validé',
            'ARCHIVE': 'Archivé',
            'REJETE_CHEF': 'Rejeté chef',
            'REJETE_DIRECTEUR': 'Rejeté directeur',
            'REJETE': 'Rejeté',
            'SOUMIS': 'Soumis',
            'RETOURNE': 'Retourné',
            'TRANSFERE': 'Transféré'
        };
        return (
            <span className={`px-2 py-1 inline-flex text-xs leading-4 font-semibold rounded-full ${colors[etat] || 'bg-gray-100 text-gray-800'}`}>
                {labels[etat] || etat?.replace('_', ' ')}
            </span>
        );
    };

    const filteredDocuments = documents.filter(doc => {
        const matchTitre = doc.titre?.toLowerCase().includes(searchTerm.toLowerCase()) || false;
        const matchEtat = !filterEtat || doc.etat === filterEtat;
        return matchTitre && matchEtat;
    });

    const totalItems = filteredDocuments.length;
    const paginatedDocuments = filteredDocuments.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">📋 Ordres de mission</h1>
                        <p className="text-sm text-gray-500">
                            {totalItems} ordre(s) de mission trouvé(s)
                        </p>
                    </div>
                    {/* 🔥 Redirection vers le formulaire spécialisé */}
                    <button
                        onClick={() => navigate('/ordres-mission/nouveau')}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Nouvel ordre de mission
                    </button>
                </div>

                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <input
                                type="text"
                                placeholder="Rechercher par référence, chauffeur, motif..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <select
                                value={filterEtat}
                                onChange={(e) => setFilterEtat(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Tous les statuts</option>
                                <option value="BROUILLON">Brouillon</option>
                                <option value="EN_ATTENTE_CHEF">En attente chef</option>
                                <option value="EN_ATTENTE_DIRECTEUR">En attente directeur</option>
                                <option value="EN_COURS">En cours</option>
                                <option value="VALIDE">Validé</option>
                                <option value="ARCHIVE">Archivé</option>
                                <option value="REJETE">Rejeté</option>
                                <option value="SOUMIS">Soumis</option>
                                <option value="RETOURNE">Retourné</option>
                                <option value="TRANSFERE">Transféré</option>
                            </select>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Chargement des ordres de mission...</p>
                    </div>
                ) : filteredDocuments.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow">
                        <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-gray-500">Aucun ordre de mission</p>
                        <button
                            onClick={() => navigate('/ordres-mission/nouveau')}
                            className="mt-4 text-blue-600 hover:text-blue-800"
                        >
                            Créer votre premier ordre de mission
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Référence</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Chauffeur</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Départ</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Retour</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                {paginatedDocuments.map((doc) => {
                                    // Essayer d'extraire les données du metadata si elles sont stockées en JSON
                                    let metaData: any = {};
                                    try {
                                        // Si le backend stocke les données dans un champ 'metadata' ou 'contenu'
                                        if (doc.contenu) {
                                            metaData = JSON.parse(doc.contenu);
                                        }
                                    } catch (e) {
                                        // Ignorer si ce n'est pas du JSON
                                    }

                                    const chauffeur = metaData?.chauffeurNom
                                        ? `${metaData.chauffeurPrenom || ''} ${metaData.chauffeurNom || ''}`
                                        : 'Non renseigné';
                                    const dateDepart = metaData?.dateDepart || 'Non renseigné';
                                    const dateRetour = metaData?.dateRetour || 'Non renseigné';

                                    return (
                                        <tr key={doc.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                                                {doc.reference || 'Sans réf.'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {chauffeur}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {dateDepart}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {dateRetour}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {getEtatBadge(doc.etat)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <div className="flex justify-end space-x-2">
                                                    <button
                                                        onClick={() => handleDownload(doc.id, `ordre-mission-${doc.reference || doc.id}.pdf`)}
                                                        className="text-blue-600 hover:text-blue-800"
                                                        title="Télécharger le document signé"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        onClick={() => navigate(`/documents/${doc.id}`)}
                                                        className="text-indigo-600 hover:text-indigo-800"
                                                        title="Voir détails"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    </button>
                                                    {doc.etat === 'BROUILLON' && (
                                                        <>
                                                            <button
                                                                onClick={() => navigate(`/ordres-mission/modifier/${doc.id}`)}
                                                                className="text-green-600 hover:text-green-800"
                                                                title="Modifier"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                                </svg>
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(doc.id)}
                                                                className="text-red-600 hover:text-red-800"
                                                                title="Supprimer"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                </tbody>
                            </table>
                        </div>

                        <Pagination
                            currentPage={currentPage}
                            totalItems={totalItems}
                            itemsPerPage={itemsPerPage}
                            onPageChange={setCurrentPage}
                            onItemsPerPageChange={setItemsPerPage}
                        />
                    </>
                )}
            </main>

            <Footer />
        </div>
    );
}