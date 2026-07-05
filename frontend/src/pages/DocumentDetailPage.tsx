// frontend/src/pages/DocumentDetailPage.tsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Layout/Header';
import Footer from '../components/Layout/Footer';
import { documentService, Document } from '../services/document.service';

export default function DocumentDetailPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [document, setDocument] = useState<Document | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        if (id) {
            loadDocument(parseInt(id));
        }
    }, [id, isAuthenticated, navigate]);

    const loadDocument = async (documentId: number) => {
        try {
            setLoading(true);
            setError('');
            const data = await documentService.getDocumentById(documentId);
            setDocument(data);
        } catch (err) {
            console.error('Erreur de chargement:', err);
            setError('❌ Erreur lors du chargement du document');
        } finally {
            setLoading(false);
        }
    };

    if (!user) return null;

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-gray-50">
                <Header user={user} />
                <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Chargement du document...</p>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    if (error || !document) {
        return (
            <div className="min-h-screen flex flex-col bg-gray-50">
                <Header user={user} />
                <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error || 'Document non trouvé'}
                    </div>
                    <button
                        onClick={() => navigate(-1)}
                        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                    >
                        Retour
                    </button>
                </main>
                <Footer />
            </div>
        );
    }

    const getCategorieLabel = (categorie: string) => {
        const labels: Record<string, string> = {
            'COURRIER_ARRIVE': 'Courrier arrivé',
            'COURRIER_DEPART': 'Courrier départ',
            'TDR': 'TDR',
            'AUTRE': 'Autre document'
        };
        return labels[categorie] || categorie;
    };

    const getEtatBadge = (etat: string) => {
        const colors: Record<string, string> = {
            'EN_ATTENTE': 'bg-yellow-100 text-yellow-800',
            'EN_TRAITEMENT': 'bg-blue-100 text-blue-800',
            'TRAITE': 'bg-green-100 text-green-800',
            'CLOTURE': 'bg-gray-100 text-gray-800',
            'ARCHIVE': 'bg-purple-100 text-purple-800'
        };
        const labels: Record<string, string> = {
            'EN_ATTENTE': 'En attente',
            'EN_TRAITEMENT': 'En traitement',
            'TRAITE': 'Traité',
            'CLOTURE': 'Clôturé',
            'ARCHIVE': 'Archivé'
        };
        return (
            <span className={`px-3 py-1 text-sm font-semibold rounded-full ${colors[etat] || 'bg-gray-100'}`}>
                {labels[etat] || etat}
            </span>
        );
    };

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />
            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                <div className="mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="text-blue-600 hover:text-blue-800 flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        Retour
                    </button>
                </div>

                <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                    {/* En-tête */}
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <h1 className="text-2xl font-bold text-white">{document.titre || 'Document'}</h1>
                                <p className="text-white/80 text-sm mt-1">
                                    {getCategorieLabel(document.categorie || '')}
                                </p>
                            </div>
                            <div>
                                {getEtatBadge(document.etat || '')}
                            </div>
                        </div>
                    </div>

                    {/* Contenu */}
                    <div className="p-6 space-y-6">
                        {/* Informations générales */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-lg">
                            <div>
                                <label className="block text-sm font-medium text-gray-500">Référence</label>
                                <p className="text-gray-900 font-medium">{document.reference || 'Non spécifiée'}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-500">Mot clé</label>
                                <p className="text-gray-900 font-medium">{document.motCle || 'Non spécifié'}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-500">Date de création</label>
                                <p className="text-gray-900 font-medium">
                                    {document.dateCreation ? new Date(document.dateCreation).toLocaleDateString('fr-FR', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    }) : 'Non spécifiée'}
                                </p>
                            </div>
                        </div>

                        {/* Description */}
                        {document.description && (
                            <div>
                                <label className="block text-sm font-medium text-gray-500 mb-1">Description</label>
                                <div className="p-4 bg-gray-50 rounded-lg">
                                    <p className="text-gray-900 whitespace-pre-wrap">{document.description}</p>
                                </div>
                            </div>
                        )}

                        {/* Contenu */}
                        {document.contenu && (
                            <div>
                                <label className="block text-sm font-medium text-gray-500 mb-1">Contenu</label>
                                <div className="p-4 bg-gray-50 rounded-lg prose max-w-none">
                                    <div dangerouslySetInnerHTML={{ __html: document.contenu }} />
                                </div>
                            </div>
                        )}

                        {/* Fichier */}
                        {document.cheminFichierOriginal && (
                            <div>
                                <label className="block text-sm font-medium text-gray-500 mb-1">Fichier joint</label>
                                <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <span className="text-sm text-gray-700 flex-1">
                                        {document.cheminFichierOriginal.split('/').pop() || 'Fichier'}
                                    </span>
                                    <a
                                        href={`http://localhost:8080/api/documents/${document.id}/download`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                                    >
                                        Télécharger
                                    </a>
                                </div>
                            </div>
                        )}

                        {/* Signatures */}
                        {(document.signatureElectronique || document.signatureChef || document.signatureDirecteur) && (
                            <div className="border-t pt-4">
                                <h3 className="text-sm font-medium text-gray-500 mb-3">Signatures</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {document.signatureChef && (
                                        <div className="bg-gray-50 p-3 rounded-lg">
                                            <p className="text-xs text-gray-500">Signature Chef</p>
                                            <p className="text-sm font-medium">{document.signatureChef}</p>
                                            {document.dateSignatureChef && (
                                                <p className="text-xs text-gray-400">
                                                    {new Date(document.dateSignatureChef).toLocaleDateString('fr-FR')}
                                                </p>
                                            )}
                                            {document.commentaireChef && (
                                                <p className="text-xs text-gray-600 mt-1">{document.commentaireChef}</p>
                                            )}
                                        </div>
                                    )}
                                    {document.signatureDirecteur && (
                                        <div className="bg-gray-50 p-3 rounded-lg">
                                            <p className="text-xs text-gray-500">Signature Directeur</p>
                                            <p className="text-sm font-medium">{document.signatureDirecteur}</p>
                                            {document.dateSignatureDirecteur && (
                                                <p className="text-xs text-gray-400">
                                                    {new Date(document.dateSignatureDirecteur).toLocaleDateString('fr-FR')}
                                                </p>
                                            )}
                                            {document.commentaireDirecteur && (
                                                <p className="text-xs text-gray-600 mt-1">{document.commentaireDirecteur}</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Créateur */}
                        {document.createur && (
                            <div className="border-t pt-4">
                                <label className="block text-sm font-medium text-gray-500">Créé par</label>
                                <p className="text-gray-900">
                                    {document.createur.prenom} {document.createur.nom} ({document.createur.username})
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex flex-wrap justify-end gap-3">
                        <button
                            onClick={() => navigate(`/documents/${document.id}/modifier`)}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                        >
                            Modifier
                        </button>
                        <button
                            onClick={() => {
                                if (window.confirm('Voulez-vous vraiment supprimer ce document ?')) {
                                    documentService.deleteDocument(document.id)
                                        .then(() => {
                                            navigate('/documents');
                                        })
                                        .catch(err => {
                                            console.error('Erreur de suppression:', err);
                                            alert('❌ Erreur lors de la suppression');
                                        });
                                }
                            }}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                        >
                            Supprimer
                        </button>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}