// frontend/src/pages/DocumentDetailPage.tsx

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { documentService, Document } from '@services/document.service';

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

    const handleDelete = async () => {
        if (!document) return;
        if (window.confirm('Voulez-vous vraiment supprimer ce document ?')) {
            try {
                await documentService.deleteDocument(document.id);
                navigate('/documents');
            } catch (err) {
                console.error('Erreur de suppression:', err);
                alert('❌ Erreur lors de la suppression');
            }
        }
    };

    const getStatutLabel = (etat: string | undefined) => {
        if (!etat) return 'Inconnu';
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'RECU': 'Reçu',
            'SOUMIS': 'Soumis',
            'VALIDE': 'Validé',
            'EN_ATTENTE': 'En attente',
            'EN_TRAITEMENT': 'En traitement',
            'ARCHIVE': 'Archivé',
            'REJETE': 'Rejeté',
            'RETOURNE': 'Retourné pour correction',
            'TRANSFERE': 'Transféré'
        };
        return labels[etat.toUpperCase()] || etat;
    };

    const getStatutColor = (etat: string | undefined) => {
        if (!etat) return 'bg-gray-100 text-gray-800';
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-800',
            'RECU': 'bg-blue-100 text-blue-800',
            'SOUMIS': 'bg-purple-100 text-purple-800',
            'VALIDE': 'bg-green-100 text-green-800',
            'EN_ATTENTE': 'bg-yellow-100 text-yellow-800',
            'EN_TRAITEMENT': 'bg-orange-100 text-orange-800',
            'ARCHIVE': 'bg-gray-100 text-gray-800',
            'REJETE': 'bg-red-100 text-red-800',
            'RETOURNE': 'bg-orange-100 text-orange-800',
            'TRANSFERE': 'bg-blue-100 text-blue-800'
        };
        return colors[etat.toUpperCase()] || 'bg-gray-100 text-gray-800';
    };

    const afficherContenu = (contenu: string | undefined, categorie: string | undefined) => {
        if (!contenu) return <p className="text-gray-500 text-sm">Aucun contenu</p>;

        try {
            const cleanContent = contenu.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();

            if (cleanContent.startsWith('{') || cleanContent.startsWith('[')) {
                const data = JSON.parse(cleanContent);

                if (categorie === 'ORDRE_MISSION' || categorie === 'MISSION') {
                    return (
                        <div className="space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div><span className="font-medium text-gray-600">Chauffeur :</span> {data.chauffeurPrenom} {data.chauffeurNom}</div>
                                <div><span className="font-medium text-gray-600">Contact :</span> {data.chauffeurContact || 'Non renseigné'}</div>
                                <div><span className="font-medium text-gray-600">Véhicule :</span> {data.vehiculeImmatriculation || 'Non renseigné'}</div>
                                <div><span className="font-medium text-gray-600">Départ :</span> {data.dateDepart ? new Date(data.dateDepart).toLocaleDateString('fr-FR') : 'Non renseigné'}</div>
                                <div><span className="font-medium text-gray-600">Retour :</span> {data.dateRetour ? new Date(data.dateRetour).toLocaleDateString('fr-FR') : 'Non renseigné'}</div>
                            </div>
                            <div>
                                <span className="font-medium text-gray-600">Motif :</span><br/>
                                <span className="text-gray-800 whitespace-pre-wrap">{data.motif || 'Non renseigné'}</span>
                            </div>
                            <div>
                                <span className="font-medium text-gray-600">Responsables :</span><br/>
                                {data.responsables && data.responsables.length > 0 ? (
                                    data.responsables.map((r: string, i: number) => (
                                        <div key={i} className="flex items-center gap-2 text-sm bg-gray-50 p-1.5 rounded mt-1">
                                            <span className="bg-blue-100 text-blue-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">{i+1}</span>
                                            {r}
                                        </div>
                                    ))
                                ) : (
                                    <span className="text-gray-500 text-sm">Aucun responsable</span>
                                )}
                            </div>
                        </div>
                    );
                }

                return (
                    <div className="space-y-2">
                        {data.arriveLe && (<div className="flex"><span className="font-medium text-gray-600 w-40">Date d'arrivée :</span><span>{new Date(data.arriveLe).toLocaleDateString('fr-FR')}</span></div>)}
                        {data.numeroAffecte && (<div className="flex"><span className="font-medium text-gray-600 w-40">N° affecté :</span><span>{data.numeroAffecte}</span></div>)}
                        {data.resume && (<div className="flex"><span className="font-medium text-gray-600 w-40">Résumé :</span><span>{data.resume}</span></div>)}
                        {data.affecteA && (<div className="flex"><span className="font-medium text-gray-600 w-40">Affecté à :</span><span>{data.affecteA}</span></div>)}
                        {data.commentaire && (<div className="flex"><span className="font-medium text-gray-600 w-40">Commentaire :</span><span>{data.commentaire}</span></div>)}
                        {data.motifRetour && (<div className="flex"><span className="font-medium text-orange-600 w-40">Motif du retour :</span><span className="text-orange-600">{data.motifRetour}</span></div>)}
                        {data.motifRejet && (<div className="flex"><span className="font-medium text-red-600 w-40">Motif du rejet :</span><span className="text-red-600">{data.motifRejet}</span></div>)}
                        {data.destinataire && (<div className="flex"><span className="font-medium text-gray-600 w-40">Destinataire :</span><span>{data.destinataire}</span></div>)}
                    </div>
                );
            }

            if (cleanContent.includes('<') && cleanContent.includes('>')) {
                return <div dangerouslySetInnerHTML={{ __html: cleanContent }} />;
            }

            return <p className="text-gray-700 whitespace-pre-wrap">{cleanContent}</p>;
        } catch {
            return <p className="text-gray-700 whitespace-pre-wrap">{contenu}</p>;
        }
    };

    // 🔥 Vérifier si le document est modifiable (BROUILLON uniquement)
    const isEditable = document?.etat === 'BROUILLON';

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
                        <div className="flex flex-wrap justify-between items-start gap-4">
                            <div className="flex-1 min-w-0">
                                <h1 className="text-2xl font-bold text-white break-words">{document.titre || 'Document'}</h1>
                                <p className="text-white/80 text-sm mt-1">
                                    {document.categorie || 'Non catégorisé'}
                                </p>
                            </div>
                            <div className="flex-shrink-0">
                                <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatutColor(document.etat)}`}>
                                    {getStatutLabel(document.etat)}
                                </span>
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

                        {/* Contenu formaté */}
                        {document.contenu && (
                            <div>
                                <label className="block text-sm font-medium text-gray-500 mb-1">Contenu</label>
                                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                    {afficherContenu(document.contenu, document.categorie)}
                                </div>
                            </div>
                        )}

                        {/* Fichier joint */}
                        {document.cheminFichierOriginal && (
                            <div>
                                <label className="block text-sm font-medium text-gray-500 mb-1">Fichier joint</label>
                                <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <span className="text-sm text-gray-700 flex-1 truncate">
                                        {document.cheminFichierOriginal.split('/').pop() || 'Fichier'}
                                    </span>
                                    <a
                                        href={`/api/documents/${document.id}/download`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors flex-shrink-0"
                                    >
                                        Télécharger
                                    </a>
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

                    {/* Actions - 🔥 Masquées si le document est SOUMIS */}
                    {isEditable && (
                        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex flex-wrap justify-end gap-3">
                            {document.categorie === 'ORDRE_MISSION' || document.categorie === 'MISSION' ? (
                                <button
                                    onClick={() => navigate(`/ordres-mission/modifier/${document.id}`)}
                                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                                >
                                    Modifier
                                </button>
                            ) : (
                                <button
                                    onClick={() => navigate(`/documents/${document.id}/modifier`)}
                                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                                >
                                    Modifier
                                </button>
                            )}
                            <button
                                onClick={handleDelete}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                            >
                                Supprimer
                            </button>
                        </div>
                    )}

                    {/* 🔥 Message informatif si le document est soumis */}
                    {!isEditable && document.etat === 'SOUMIS' && (
                        <div className="bg-purple-50 px-6 py-4 border-t border-purple-200 flex items-center gap-3">
                            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-sm text-purple-700 font-medium">
                                Ce document a été soumis et ne peut plus être modifié.
                            </span>
                        </div>
                    )}
                </div>
            </main>
            <Footer />
        </div>
    );
}