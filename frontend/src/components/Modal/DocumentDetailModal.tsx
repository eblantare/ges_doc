// frontend/src/components/Modal/DocumentDetailModal.tsx
import { Document } from '../../services/document.service';
import Modal from './Modal';

interface DocumentDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    document: Document | null;
}

export default function DocumentDetailModal({ isOpen, onClose, document }: DocumentDetailModalProps) {
    if (!document) return null;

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
            'EN_ATTENTE': 'bg-yellow-100 text-yellow-800 border-yellow-200',
            'EN_TRAITEMENT': 'bg-blue-100 text-blue-800 border-blue-200',
            'TRAITE': 'bg-green-100 text-green-800 border-green-200',
            'CLOTURE': 'bg-gray-100 text-gray-800 border-gray-200',
            'ARCHIVE': 'bg-purple-100 text-purple-800 border-purple-200'
        };
        const labels: Record<string, string> = {
            'EN_ATTENTE': 'En attente',
            'EN_TRAITEMENT': 'En traitement',
            'TRAITE': 'Traité',
            'CLOTURE': 'Clôturé',
            'ARCHIVE': 'Archivé'
        };
        return (
            <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${colors[etat] || 'bg-gray-100'}`}>
                {labels[etat] || etat}
            </span>
        );
    };

    const formatDate = (date: string) => {
        if (!date) return 'Non spécifiée';
        return new Date(date).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Détail du document" size="lg">
            <div className="space-y-6">
                {/* En-tête avec titre et statut */}
                <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                        <h3 className="text-2xl font-bold text-gray-900">{document.titre || 'Sans titre'}</h3>
                        <div className="flex items-center gap-3 mt-2">
                            <span className="text-sm text-gray-500">{getCategorieLabel(document.categorie || '')}</span>
                            <span className="text-gray-300">•</span>
                            <span>{getEtatBadge(document.etat || '')}</span>
                        </div>
                    </div>
                </div>

                {/* Informations principales */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Référence</label>
                        <p className="mt-1 text-sm font-medium text-gray-900">{document.reference || '—'}</p>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Mot clé</label>
                        <p className="mt-1 text-sm font-medium text-gray-900">{document.motCle || '—'}</p>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Date de création</label>
                        <p className="mt-1 text-sm font-medium text-gray-900">{formatDate(document.dateCreation)}</p>
                    </div>
                </div>

                {/* Description */}
                {document.description && (
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Description</label>
                        <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                            <p className="text-gray-700 whitespace-pre-wrap">{document.description}</p>
                        </div>
                    </div>
                )}

                {/* Contenu */}
                {document.contenu && (
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Contenu</label>
                        <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 prose prose-sm max-w-none">
                            <div dangerouslySetInnerHTML={{ __html: document.contenu }} />
                        </div>
                    </div>
                )}

                {/* Fichier joint */}
                {document.cheminFichierOriginal && (
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Fichier joint</label>
                        <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-xl">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-700">
                                        {document.cheminFichierOriginal.split('/').pop() || 'Fichier'}
                                    </p>
                                    <p className="text-xs text-gray-500">Cliquez pour télécharger</p>
                                </div>
                            </div>
                            <a
                                href={`http://localhost:8080/api/documents/${document.id}/download`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                            >
                                Télécharger
                            </a>
                        </div>
                    </div>
                )}

                {/* Signatures */}
                {(document.signatureElectronique || document.signatureChef || document.signatureDirecteur) && (
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Signatures</label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {document.signatureChef && (
                                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                    <p className="text-xs font-medium text-gray-500">Signature Chef</p>
                                    <p className="mt-1 text-sm font-medium text-gray-900">{document.signatureChef}</p>
                                    {document.dateSignatureChef && (
                                        <p className="mt-1 text-xs text-gray-400">{formatDate(document.dateSignatureChef)}</p>
                                    )}
                                    {document.commentaireChef && (
                                        <p className="mt-1 text-xs text-gray-600">{document.commentaireChef}</p>
                                    )}
                                </div>
                            )}
                            {document.signatureDirecteur && (
                                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                    <p className="text-xs font-medium text-gray-500">Signature Directeur</p>
                                    <p className="mt-1 text-sm font-medium text-gray-900">{document.signatureDirecteur}</p>
                                    {document.dateSignatureDirecteur && (
                                        <p className="mt-1 text-xs text-gray-400">{formatDate(document.dateSignatureDirecteur)}</p>
                                    )}
                                    {document.commentaireDirecteur && (
                                        <p className="mt-1 text-xs text-gray-600">{document.commentaireDirecteur}</p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Créateur */}
                {document.createur && (
                    <div className="pt-4 border-t border-gray-200">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-indigo-100 rounded-full">
                                <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-900">
                                    {document.createur.prenom} {document.createur.nom}
                                </p>
                                <p className="text-xs text-gray-500">@{document.createur.username}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Bouton Annuler en bas */}
                <div className="pt-4 border-t border-gray-200 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors"
                    >
                        Fermer
                    </button>
                </div>
            </div>
        </Modal>
    );
}