// frontend/src/components/Modal/PermissionDetailModal.tsx

import { PermissionRequest } from '@/types/permission.types';

interface PermissionDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    permission: PermissionRequest;
    onUpdate?: () => void;
}

export default function PermissionDetailModal({
                                                  isOpen,
                                                  onClose,
                                                  permission,
                                                  onUpdate
                                              }: PermissionDetailModalProps) {
    if (!isOpen || !permission) return null;

    const getStatutLabel = (statut: string) => {
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'SOUMIS': 'Soumis',
            'EN_ATTENTE': 'En attente',
            'APPROUVE': 'Approuvé',
            'REFUSE': 'Refusé',
            'ANNULE': 'Annulé'
        };
        return labels[statut] || statut;
    };

    const getStatutColor = (statut: string) => {
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-800',
            'SOUMIS': 'bg-blue-100 text-blue-800',
            'EN_ATTENTE': 'bg-yellow-100 text-yellow-800',
            'APPROUVE': 'bg-green-100 text-green-800',
            'REFUSE': 'bg-red-100 text-red-800',
            'ANNULE': 'bg-gray-100 text-gray-800'
        };
        return colors[statut] || 'bg-gray-100 text-gray-800';
    };

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    // 🔥 Vérifier si des pièces justificatives sont présentes
    const hasPiecesJustificatives = (pieces: PermissionRequest['piecesJustificatives']) => {
        if (!pieces) return false;
        return Object.values(pieces).some(v => v === true);
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn">
                {/* En-tête */}
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center rounded-t-2xl">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/10 rounded-lg">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-bold text-white">Détail de la demande de permission</h2>
                    </div>
                    <button onClick={onClose} className="text-white/80 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-lg">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Informations générales */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 rounded-xl p-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Demandeur</label>
                            <p className="text-gray-900 font-semibold mt-1">{permission.prenom} {permission.nom}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Matricule</label>
                            <p className="text-gray-900 mt-1">{permission.matricule}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Fonction</label>
                            <p className="text-gray-900 mt-1">{permission.fonction || 'Non renseignée'}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Téléphone</label>
                            <p className="text-gray-900 mt-1">{permission.telephone}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</label>
                            <div className="mt-1">
                                <span className={`inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full ${getStatutColor(permission.statut)}`}>
                                    <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current"></span>
                                    {getStatutLabel(permission.statut)}
                                </span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Date de demande</label>
                            <p className="text-gray-900 mt-1">{formatDate(permission.dateDemande)}</p>
                        </div>
                    </div>

                    {/* Période */}
                    <div className="border-t border-gray-200 pt-4">
                        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Période demandée</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-blue-50 rounded-xl p-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-500">Date de départ</label>
                                <p className="text-gray-900 font-medium">{formatDate(permission.dateDepart)}</p>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500">Heure de départ</label>
                                <p className="text-gray-900 font-medium">{permission.heureDepart}</p>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500">Date de retour</label>
                                <p className="text-gray-900 font-medium">{formatDate(permission.dateRetour)}</p>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500">Heure de reprise</label>
                                <p className="text-gray-900 font-medium">{permission.heureReprise}</p>
                            </div>
                        </div>
                    </div>

                    {/* Motif */}
                    <div className="border-t border-gray-200 pt-4">
                        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Motif</h3>
                        <div className="bg-gray-50 rounded-xl p-4">
                            <p className="text-gray-700 whitespace-pre-wrap">{permission.motif}</p>
                        </div>
                    </div>

                    {/* Pièces justificatives */}
                    {hasPiecesJustificatives(permission.piecesJustificatives) && (
                        <div className="border-t border-gray-200 pt-4">
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Pièces justificatives</h3>
                            <div className="flex flex-wrap gap-2">
                                {permission.piecesJustificatives?.certificatMedical && (
                                    <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">📋 Certificat médical</span>
                                )}
                                {permission.piecesJustificatives?.acteMariage && (
                                    <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">💍 Acte de mariage</span>
                                )}
                                {permission.piecesJustificatives?.acteNaissance && (
                                    <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">👶 Acte de naissance</span>
                                )}
                                {permission.piecesJustificatives?.acteDeces && (
                                    <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">🕊️ Acte de décès</span>
                                )}
                                {permission.piecesJustificatives?.convocation && (
                                    <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">📩 Convocation</span>
                                )}
                                {permission.piecesJustificatives?.autre && (
                                    <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                                        📎 Autres: {permission.piecesJustificatives?.autreDescription || 'Non précisé'}
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Signature du demandeur */}
                    {permission.signatureDemandeur && (
                        <div className="border-t border-gray-200 pt-4">
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Signature du demandeur</h3>
                            <div className="bg-gray-50 rounded-xl p-4">
                                <img src={permission.signatureDemandeur} alt="Signature du demandeur" className="h-16 w-auto" />
                            </div>
                        </div>
                    )}

                    {/* Avis du supérieur */}
                    {permission.avisSuperieur && (
                        <div className="border-t border-gray-200 pt-4">
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Avis du supérieur</h3>
                            <div className={`rounded-xl p-4 ${permission.avisSuperieur === 'FAVORABLE' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                                <div className="flex items-center gap-2 mb-2">
                                    <span className={`px-3 py-1 text-sm font-semibold rounded-full ${permission.avisSuperieur === 'FAVORABLE' ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                                        {permission.avisSuperieur === 'FAVORABLE' ? '✅ Favorable' : '❌ Défavorable'}
                                    </span>
                                    {permission.nomSuperieur && (
                                        <span className="text-sm text-gray-600">par {permission.nomSuperieur}</span>
                                    )}
                                    {permission.dateAvis && (
                                        <span className="text-sm text-gray-500">le {formatDate(permission.dateAvis)}</span>
                                    )}
                                </div>
                                {permission.observationsSuperieur && (
                                    <p className="text-sm text-gray-700 mt-2">{permission.observationsSuperieur}</p>
                                )}
                                {permission.signatureSuperieur && (
                                    <div className="mt-2">
                                        <label className="block text-xs font-medium text-gray-500">Signature du supérieur</label>
                                        <img src={permission.signatureSuperieur} alt="Signature du supérieur" className="h-12 w-auto mt-1" />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Décision de l'autorité */}
                    {permission.decisionAutorite && (
                        <div className="border-t border-gray-200 pt-4">
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Décision de l'autorité</h3>
                            <div className={`rounded-xl p-4 ${permission.decisionAutorite === 'ACCORDEE' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                                <div className="flex items-center gap-2 mb-2">
                                    <span className={`px-3 py-1 text-sm font-semibold rounded-full ${permission.decisionAutorite === 'ACCORDEE' ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                                        {permission.decisionAutorite === 'ACCORDEE' ? '✅ Accordée' : '❌ Refusée'}
                                    </span>
                                    {permission.dureeAccordee && (
                                        <span className="text-sm text-gray-600">Durée: {permission.dureeAccordee}</span>
                                    )}
                                    {permission.nomAutorite && (
                                        <span className="text-sm text-gray-600">par {permission.nomAutorite}</span>
                                    )}
                                    {permission.qualiteAutorite && (
                                        <span className="text-sm text-gray-500">({permission.qualiteAutorite})</span>
                                    )}
                                    {permission.dateDecision && (
                                        <span className="text-sm text-gray-500">le {formatDate(permission.dateDecision)}</span>
                                    )}
                                </div>
                                {permission.signatureAutorite && (
                                    <div className="mt-2">
                                        <label className="block text-xs font-medium text-gray-500">Signature de l'autorité</label>
                                        <img src={permission.signatureAutorite} alt="Signature de l'autorité" className="h-12 w-auto mt-1" />
                                    </div>
                                )}
                                {permission.cachetAutorite && (
                                    <div className="mt-2">
                                        <label className="block text-xs font-medium text-gray-500">Cachet officiel</label>
                                        <img src={permission.cachetAutorite} alt="Cachet" className="h-12 w-auto mt-1" />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Bouton Fermer */}
                    <div className="pt-4 border-t">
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