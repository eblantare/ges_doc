// C:\Users\DELL\Documents\projets\java\gestion-doc\frontend\src\components\Modal\DocumentDetailModal.tsx

import { useState } from 'react';
import { Document, documentService } from '@services/document.service';

interface DocumentDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    document: Document | null;
    onUpdate?: () => void;
    isSecretariat?: boolean;
}

export default function DocumentDetailModal({
                                                isOpen,
                                                onClose,
                                                document,
                                                onUpdate,
                                                isSecretariat = false
                                            }: DocumentDetailModalProps) {
    const [loading, setLoading] = useState(false);
    const [showTransfertFields, setShowTransfertFields] = useState(false);
    const [destinataire, setDestinataire] = useState('');

    if (!isOpen || !document) return null;

    const statut = document.etat?.toUpperCase() || '';
    const isValide = statut === 'VALIDE';
    const isTransfere = statut === 'TRANSFERE';
    const isArchive = statut === 'ARCHIVE';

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

    const handleTransferer = async () => {
        if (!destinataire || destinataire.trim().length === 0) {
            alert('❌ Veuillez indiquer le destinataire.');
            return;
        }

        setLoading(true);
        try {
            let contenuData = {};
            if (document.contenu) {
                try {
                    const cleanContent = document.contenu.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
                    contenuData = JSON.parse(cleanContent);
                } catch {
                    contenuData = {};
                }
            }

            const dataToSend = {
                ...contenuData,
                destinataire: destinataire,
                dateTransfert: new Date().toISOString(),
                _action: 'TRANSFERER_DOCUMENT'
            };

            const formData = new FormData();
            formData.append('titre', document.titre || 'Courrier');
            formData.append('description', document.description || '');
            formData.append('contenu', JSON.stringify(dataToSend, null, 2));
            formData.append('categorie', document.categorie || 'COURRIER_ARRIVE');
            formData.append('motCle', document.motCle || '');
            formData.append('etat', 'TRANSFERE');

            await documentService.updateDocument(document.id, formData);
            alert(`📤 Document transféré à ${destinataire} !`);
            setShowTransfertFields(false);
            setDestinataire('');
            if (onUpdate) onUpdate();
            onClose();
        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors du transfert');
        } finally {
            setLoading(false);
        }
    };

    const handleArchiver = async () => {
        if (!window.confirm('Voulez-vous vraiment archiver ce document ? Cette action est définitive.')) return;
        setLoading(true);
        try {
            let contenuData = {};
            if (document.contenu) {
                try {
                    const cleanContent = document.contenu.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
                    contenuData = JSON.parse(cleanContent);
                } catch {
                    contenuData = {};
                }
            }

            const dataToSend = {
                ...contenuData,
                dateArchivage: new Date().toISOString(),
                _action: 'ARCHIVER_DOCUMENT'
            };

            const formData = new FormData();
            formData.append('titre', document.titre || 'Courrier');
            formData.append('description', document.description || '');
            formData.append('contenu', JSON.stringify(dataToSend, null, 2));
            formData.append('categorie', document.categorie || 'COURRIER_ARRIVE');
            formData.append('motCle', document.motCle || '');
            formData.append('etat', 'ARCHIVE');

            await documentService.updateDocument(document.id, formData);
            alert('📦 Document archivé avec succès !');
            if (onUpdate) onUpdate();
            onClose();
        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors de l\'archivage');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // 🔥 Vérifier si l'utilisateur peut voir les actions
    const showActions = isSecretariat && (isValide || isTransfere) && !isArchive;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn">
                {/* En-tête */}
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center rounded-t-2xl">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/10 rounded-lg">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-bold text-white">Détail du document</h2>
                    </div>
                    <button onClick={onClose} className="text-white/80 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-lg">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-6">
                    {/* Informations principales */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 rounded-xl p-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Titre</label>
                            <p className="text-gray-900 font-semibold mt-1">{document.titre || 'Sans titre'}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Référence</label>
                            <p className="text-gray-900 font-semibold mt-1">{document.reference || document.motCle || 'Non renseignée'}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Catégorie</label>
                            <p className="text-gray-900 mt-1">{document.categorie || 'Non renseignée'}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</label>
                            <div className="mt-1">
                                <span className={`inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full ${getStatutColor(document.etat)}`}>
                                    <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current"></span>
                                    {getStatutLabel(document.etat)}
                                </span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Créé par</label>
                            <p className="text-gray-900 mt-1">{document.createur?.nom} {document.createur?.prenom}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Date de création</label>
                            <p className="text-gray-900 mt-1">{formatDate(document.dateCreation)}</p>
                        </div>
                    </div>

                    {/* Description */}
                    {document.description && (
                        <div className="mt-6">
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Description</label>
                            <div className="mt-2 bg-gray-50 rounded-xl p-4 border border-gray-100">
                                <p className="text-gray-700">{document.description}</p>
                            </div>
                        </div>
                    )}

                    {/* Fichier joint */}
                    {document.cheminFichierOriginal && (
                        <div className="mt-6">
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Fichier joint</label>
                            <div className="mt-2 flex items-center justify-between bg-gray-50 rounded-xl p-4 border border-gray-100">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                    <span className="text-sm text-gray-700 truncate max-w-xs">
                                        {document.cheminFichierOriginal.split('/').pop()}
                                    </span>
                                </div>
                                <a
                                    href={`/api/documents/${document.id}/download?filename=${encodeURIComponent(document.cheminFichierOriginal.split('/').pop() || 'fichier')}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                    Télécharger
                                </a>
                            </div>
                        </div>
                    )}

                    {/* 🔥 ACTIONS - Réorganisées avec logique claire */}
                    {showActions && (
                        <div className="mt-6 border-t border-gray-200 pt-6">
                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="p-1.5 bg-green-100 rounded-full">
                                        <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                        </svg>
                                    </div>
                                    <span className="text-sm font-semibold text-green-800">
                                        {isTransfere ? 'Document transféré' : 'Document validé'}
                                    </span>
                                    {!isTransfere && <span className="text-xs text-green-600">- Actions disponibles</span>}
                                </div>

                                {/* CAS 1: Document validé, pas encore transféré */}
                                {!isTransfere && !isArchive && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <button
                                            onClick={() => setShowTransfertFields(!showTransfertFields)}
                                            className="flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-blue-50 border border-gray-200 rounded-xl transition-all duration-200"
                                            disabled={loading}
                                        >
                                            <div className="p-1.5 bg-blue-100 rounded-lg">
                                                <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                                </svg>
                                            </div>
                                            <span className="text-sm font-medium text-gray-700">Transférer au service</span>
                                        </button>

                                        <button
                                            onClick={handleArchiver}
                                            className="flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl transition-all duration-200"
                                            disabled={loading}
                                        >
                                            <div className="p-1.5 bg-gray-100 rounded-lg">
                                                <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                                </svg>
                                            </div>
                                            <span className="text-sm font-medium text-gray-700">Archiver le document</span>
                                        </button>
                                    </div>
                                )}

                                {/* Champs de transfert */}
                                {showTransfertFields && (
                                    <div className="mt-3 bg-blue-50 border border-blue-200 rounded-xl p-4">
                                        <label className="block text-sm font-medium text-blue-700 mb-2">
                                            Destinataire <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={destinataire}
                                            onChange={(e) => setDestinataire(e.target.value)}
                                            placeholder="Nom du service ou personne destinataire"
                                            className="w-full px-4 py-2.5 bg-white border border-blue-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                            disabled={loading}
                                        />
                                        <div className="flex gap-3 mt-3">
                                            <button
                                                onClick={handleTransferer}
                                                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                                                disabled={loading}
                                            >
                                                {loading ? (
                                                    <>
                                                        <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                        Envoi en cours...
                                                    </>
                                                ) : (
                                                    <>📤 Confirmer le transfert</>
                                                )}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setShowTransfertFields(false);
                                                    setDestinataire('');
                                                }}
                                                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition-colors"
                                                disabled={loading}
                                            >
                                                Annuler
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* CAS 2: Document déjà transféré → Bouton Archiver seulement */}
                                {isTransfere && !isArchive && (
                                    <button
                                        onClick={handleArchiver}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl transition-all duration-200"
                                        disabled={loading}
                                    >
                                        <div className="p-1.5 bg-gray-100 rounded-lg">
                                            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                            </svg>
                                        </div>
                                        <span className="text-sm font-medium text-gray-700">Archiver le document</span>
                                        {loading && (
                                            <svg className="animate-spin w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Message si archivé */}
                    {isArchive && (
                        <div className="mt-6 border-t border-gray-200 pt-6">
                            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                                <div className="flex items-center justify-center gap-2 text-gray-500">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                    </svg>
                                    <span className="text-sm font-medium">Ce document a été archivé</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Bouton Fermer */}
                    <div className="mt-6 border-t border-gray-200 pt-4">
                        <button
                            onClick={onClose}
                            className="w-full px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition-colors"
                        >
                            Fermer
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}