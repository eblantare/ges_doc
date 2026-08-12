// frontend/src/pages/OrdresMissionPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { documentService, Document } from '@services/document.service';
import Pagination from '@components/Table/Pagination';
import { AxiosError } from 'axios'; // ✅ AJOUT IMPORTANT

export default function OrdresMissionPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [documents, setDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterEtat, setFilterEtat] = useState('');

    // 🔥 NOUVEAU : ÉTAT DU MODAL D'EMAILS
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [missingEmails, setMissingEmails] = useState<Record<string, string>>({});
    const [currentDocId, setCurrentDocId] = useState<number | null>(null);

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

    // ==================== ACTIONS SUR LE DOCUMENT ====================

    // 🔥 NOUVELLE FONCTION AVEC GESTION DU MODAL
    const handleSoumettre = async (id: number) => {
        if (!window.confirm('Voulez-vous vraiment soumettre cet ordre de mission ? Une fois soumis, il ne pourra plus être modifié.')) {
            return;
        }

        try {
            // On tente la soumission sans emails
            await documentService.soumettreWorkflow(id);
            await loadDocuments();
            alert('✅ Ordre de mission soumis avec succès !');
        } catch (err) {
            const axiosErr = err as AxiosError;
            // 🔥 On intercepte l'erreur "EMAILS_MANQUANTS" renvoyée par le Backend
            if (axiosErr.response?.status === 400 &&
                (axiosErr.response?.data as any)?.message === 'EMAILS_MANQUANTS') {

                const missingData = (axiosErr.response?.data as any)?.data || {};
                setMissingEmails(missingData);
                setCurrentDocId(id);
                setShowEmailModal(true);
            } else {
                console.error('Erreur de soumission:', err);
                setError('Erreur lors de la soumission du document');
            }
        }
    };

    // 🔥 FONCTION APPELÉE QUAND L'UTILISATEUR REMPLIT LE MODAL
    const handleModalSubmit = async (emails: Record<string, string>) => {
        if (currentDocId === null) return;

        setShowEmailModal(false);
        setLoading(true);

        try {
            // On renvoie la requête avec les emails remplis
            await documentService.soumettreWorkflowWithEmails(currentDocId, emails);
            await loadDocuments();
            alert('✅ Ordre de mission soumis avec succès !');
        } catch (err) {
            console.error('Erreur de soumission après modal:', err);
            setError('Erreur lors de la soumission. Vérifiez les emails saisis.');
        } finally {
            setLoading(false);
            setCurrentDocId(null);
        }
    };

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

    // ==================== AFFICHAGE (STATUTS & BADGES) ====================

    const getEtatBadge = (etat: string) => {
        // 🔥 Nouvelle palette : Uniquement 2 états pour les ordres de mission
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-800',
            'SOUMIS': 'bg-green-100 text-green-800',
        };
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'SOUMIS': 'Soumis',
        };
        return (
            <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${colors[etat] || 'bg-gray-100 text-gray-800'}`}>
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

                {/* En-tête de page (Votre design existant) */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="bg-blue-100 p-2.5 rounded-xl">
                            📋
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-800">Ordres de mission</h1>
                            <p className="text-xs text-gray-500">
                                {totalItems} ordre(s) de mission trouvé(s)
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => navigate('/ordres-mission/nouveau')}
                        className="mt-3 sm:mt-0 w-10 h-10 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-md hover:shadow-lg transition-all font-bold text-xl"
                        title="Nouvel ordre de mission"
                    >
                        +
                    </button>
                </div>

                {/* Barre de recherche et filtres (Votre design existant) */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                            <input
                                type="text"
                                placeholder="Rechercher par référence, chauffeur, motif..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700 placeholder-gray-400 text-sm"
                            />
                        </div>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                                </svg>
                            </div>
                            {/* 🔥 FILTRE MIS À JOUR : Uniquement Brouillon et Soumis */}
                            <select
                                value={filterEtat}
                                onChange={(e) => setFilterEtat(e.target.value)}
                                className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700 appearance-none cursor-pointer text-sm"
                            >
                                <option value="">Tous les statuts</option>
                                <option value="BROUILLON">Brouillon</option>
                                <option value="SOUMIS">Soumis</option>
                            </select>
                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                <svg className="h-3 w-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-r-lg shadow-sm flex items-center gap-2 text-sm">
                        <span className="text-lg">⚠️</span>
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="bg-white rounded-2xl shadow-sm p-10 text-center">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
                        <p className="text-gray-500 font-medium text-sm">Chargement des ordres de mission...</p>
                    </div>
                ) : filteredDocuments.length === 0 ? (
                    <div className="bg-white rounded-2xl shadow-sm p-10 text-center border border-gray-100">
                        <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <h3 className="text-base font-semibold text-gray-700">Aucun ordre de mission</h3>
                        <p className="text-sm text-gray-500 mt-1">Commencez par créer votre premier ordre de mission.</p>
                        <button
                            onClick={() => navigate('/ordres-mission/nouveau')}
                            className="mt-3 text-blue-600 hover:text-blue-800 font-medium hover:underline text-sm"
                        >
                            Créer votre premier ordre de mission →
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Tableau des ordres de mission (Votre design existant) */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-blue-50">
                                    <tr>
                                        <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-blue-100">Référence</th>
                                        <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-blue-100">Chauffeur</th>
                                        <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-blue-100">Départ</th>
                                        <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-blue-100">Retour</th>
                                        <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-blue-100">Statut</th>
                                        <th className="px-5 py-2.5 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-blue-100">Actions</th>
                                    </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                    {paginatedDocuments.map((doc) => {
                                        let metaData: any = {};
                                        try {
                                            if (doc.contenu) {
                                                metaData = JSON.parse(doc.contenu);
                                            }
                                        } catch (e) {}

                                        const chauffeur = metaData?.chauffeurNom
                                            ? `${metaData.chauffeurPrenom || ''} ${metaData.chauffeurNom || ''}`.trim()
                                            : 'Non renseigné';
                                        const dateDepart = metaData?.dateDepart ? new Date(metaData.dateDepart).toLocaleDateString('fr-FR') : '-';
                                        const dateRetour = metaData?.dateRetour ? new Date(metaData.dateRetour).toLocaleDateString('fr-FR') : '-';

                                        const isBrouillon = doc.etat === 'BROUILLON';

                                        return (
                                            <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-5 py-2.5 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    {doc.reference || 'Sans réf.'}
                                                </td>
                                                <td className="px-5 py-2.5 whitespace-nowrap text-sm text-gray-700">
                                                    {chauffeur}
                                                </td>
                                                <td className="px-5 py-2.5 whitespace-nowrap text-sm text-gray-500">
                                                    {dateDepart}
                                                </td>
                                                <td className="px-5 py-2.5 whitespace-nowrap text-sm text-gray-500">
                                                    {dateRetour}
                                                </td>
                                                <td className="px-5 py-2.5 whitespace-nowrap">
                                                    {getEtatBadge(doc.etat)}
                                                </td>
                                                <td className="px-5 py-2.5 whitespace-nowrap text-right text-sm font-medium">
                                                    <div className="flex justify-end space-x-1.5">

                                                        {/* Télécharger (Toujours visible) */}
                                                        <button
                                                            onClick={() => handleDownload(doc.id, `ordre-mission-${doc.reference || doc.id}.pdf`)}
                                                            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                                                            title="Télécharger le document"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                            </svg>
                                                        </button>

                                                        {/* Voir détails (Toujours visible) */}
                                                        <button
                                                            onClick={() => navigate(`/documents/${doc.id}`)}
                                                            className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors"
                                                            title="Voir les détails"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                            </svg>
                                                        </button>

                                                        {/* 🔥 SI C'EST UN BROUILLON : Actions de modification + Soumettre */}
                                                        {isBrouillon && (
                                                            <>
                                                                <button
                                                                    onClick={() => navigate(`/ordres-mission/modifier/${doc.id}`)}
                                                                    className="p-1.5 text-green-600 hover:text-green-800 hover:bg-green-50 rounded-lg transition-colors"
                                                                    title="Modifier"
                                                                >
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                                    </svg>
                                                                </button>

                                                                {/* 🔥 NOUVEAU BOUTON SOUMETTRE (avec la nouvelle logique) */}
                                                                <button
                                                                    onClick={() => handleSoumettre(doc.id)}
                                                                    className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors"
                                                                    title="Soumettre l'ordre de mission"
                                                                >
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                                                    </svg>
                                                                </button>

                                                                <button
                                                                    onClick={() => handleDelete(doc.id)}
                                                                    className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                                                                    title="Supprimer"
                                                                >
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                        </div>

                        {/* Pagination */}
                        <div className="mt-4">
                            <Pagination
                                currentPage={currentPage}
                                totalItems={totalItems}
                                itemsPerPage={itemsPerPage}
                                onPageChange={setCurrentPage}
                                onItemsPerPageChange={setItemsPerPage}
                            />
                        </div>
                    </>
                )}
            </main>

            <Footer />

            {/* 🔥 NOUVEAU : MODAL D'EMAILS MANQUANTS (Place à la fin du composant) */}
            {showEmailModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-fade-in">
                        <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-200">
                            <span className="text-2xl">📧</span>
                            <h3 className="text-lg font-bold text-gray-800">Emails manquants</h3>
                        </div>
                        <p className="text-sm text-gray-600 mb-4">
                            Les emails des personnes suivantes n'ont pas été trouvés dans la base de données. Veuillez les saisir pour continuer la soumission.
                        </p>

                        <form onSubmit={(e) => {
                            e.preventDefault();
                            const formData = new FormData(e.currentTarget);
                            const emails: Record<string, string> = {};
                            Object.keys(missingEmails).forEach(key => {
                                const value = formData.get(key) as string;
                                if (value) emails[key] = value;
                            });
                            handleModalSubmit(emails);
                        }}>
                            <div className="space-y-4 mb-6">
                                {Object.keys(missingEmails).map((key) => (
                                    <div key={key}>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            {/* 🔥 Affiche le nom complet (ex: "Chauffeur (Essohanam KEZIE)" ou "Responsable: BLANTARE Komla") */}
                                            {missingEmails[key]}
                                        </label>
                                        <input
                                            type="email"
                                            name={key}
                                            required
                                            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm"
                                            placeholder={`Email de ${missingEmails[key]}`}
                                        />
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-end gap-3 pt-3 border-t border-gray-200">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowEmailModal(false);
                                        setCurrentDocId(null);
                                    }}
                                    className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
                                >
                                    Soumettre
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}