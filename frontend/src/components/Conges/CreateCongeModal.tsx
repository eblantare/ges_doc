// frontend/src/components/Conges/CreateCongeModal.tsx

import { useState, useEffect } from 'react';
import { CongeRequest } from '@/types/conges.types';
import { congeService } from '@/services/conge.service';
import { SignaturePad } from '@/components/Courrier/SignaturePad';
import { toast } from 'react-hot-toast';

interface CreateCongeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    user: any;
}

interface PiecesJointes {
    acteNomination: boolean;
    attestationPremierePriseService: boolean;
    attestationDernierConge: boolean;
    certificatMedical: boolean;
    autre: boolean;
    autreDescription?: string;
}

// Valeurs par défaut pour les informations administratives
const DEFAULT_ADMIN_INFO = {
    ministere: 'MSHPCUA',
    direction: 'DLMPSP',
    service: 'PNLP'
};

export default function CreateCongeModal({ isOpen, onClose, onSuccess, user }: CreateCongeModalProps) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    // États pour les signatures
    const [signatureInteresse, setSignatureInteresse] = useState<string | null>(null);
    const [showSignaturePad, setShowSignaturePad] = useState(false);

    // Valeur par défaut pour piecesJointes
    const defaultPiecesJointes: PiecesJointes = {
        acteNomination: false,
        attestationPremierePriseService: false,
        attestationDernierConge: false,
        certificatMedical: false,
        autre: false,
    };

    const [formData, setFormData] = useState<Partial<CongeRequest>>({
        ministere: DEFAULT_ADMIN_INFO.ministere,
        direction: DEFAULT_ADMIN_INFO.direction,
        service: DEFAULT_ADMIN_INFO.service,
        nom: '',
        prenom: '',
        matricule: '',
        grade: '',
        fonction: '',
        telephone: '',
        nature: 'ADMINISTRATIF',
        autreNature: '',
        dateDebut: '',
        dateFin: '',
        nombreJours: 0,
        adresse: '',
        telephoneAdresse: '',
        motif: '',
        piecesJointes: { ...defaultPiecesJointes },
        lieu: '',
        dateDemande: new Date().toISOString().split('T')[0],
        statut: 'BROUILLON'
    });

    const [autrePiece, setAutrePiece] = useState('');

    // Pré-remplir avec les infos de l'utilisateur
    useEffect(() => {
        if (user) {
            setFormData(prev => ({
                ...prev,
                nom: user.nom || '',
                prenom: user.prenom || '',
                telephone: user.telephone || '',
                matricule: user.matricule || '',
                fonction: user.fonction || '',
                grade: user.grade || '',
            }));
        }
    }, [user]);

    // Réinitialiser le formulaire quand le modal s'ouvre
    useEffect(() => {
        if (isOpen) {
            setError('');
            setSignatureInteresse(null);
            setFormData(prev => ({
                ...prev,
                ministere: DEFAULT_ADMIN_INFO.ministere,
                direction: DEFAULT_ADMIN_INFO.direction,
                service: DEFAULT_ADMIN_INFO.service,
                dateDemande: new Date().toISOString().split('T')[0],
                statut: 'BROUILLON',
                piecesJointes: { ...defaultPiecesJointes }
            }));
            setAutrePiece('');
        }
    }, [isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;

        if (type === 'checkbox') {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData(prev => {
                const currentPieces = prev.piecesJointes || { ...defaultPiecesJointes };
                return {
                    ...prev,
                    piecesJointes: {
                        ...currentPieces,
                        [name]: checked
                    }
                };
            });
        } else if (name === 'nature') {
            setFormData(prev => ({ ...prev, nature: value as CongeRequest['nature'] }));
        } else if (name === 'dateDebut' || name === 'dateFin') {
            setFormData(prev => {
                const updates: Partial<CongeRequest> = { [name]: value };
                const dateDebut = name === 'dateDebut' ? value : prev.dateDebut;
                const dateFin = name === 'dateFin' ? value : prev.dateFin;
                if (dateDebut && dateFin) {
                    const diff = new Date(dateFin).getTime() - new Date(dateDebut).getTime();
                    const jours = Math.ceil(diff / (1000 * 3600 * 24)) + 1;
                    updates.nombreJours = jours > 0 ? jours : 0;
                }
                return { ...prev, ...updates };
            });
        } else if (name === 'ministere' || name === 'direction' || name === 'service') {
            // Ne pas permettre la modification des champs administratifs
            return;
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSignatureSave = (signatureData: string) => {
        setSignatureInteresse(signatureData);
        setFormData(prev => ({ ...prev, signatureInteresse: signatureData }));
        setShowSignaturePad(false);
    };

    const handleSignatureClear = () => {
        setSignatureInteresse(null);
        setFormData(prev => ({ ...prev, signatureInteresse: undefined }));
    };
    // Dans CreateCongeModal.tsx, modifier handleSubmit

    const handleSubmit = async (e: React.FormEvent, action: 'BROUILLON' | 'SOUMIS' = 'BROUILLON') => {
        e.preventDefault();
        setError('');

        if (!formData.nom || !formData.prenom || !formData.dateDebut || !formData.dateFin) {
            setError('Veuillez remplir tous les champs obligatoires');
            return;
        }

        try {
            setSaving(true);

            // 🔥 CORRECTION : Ajouter T00:00:00 aux dates
            const dateDebutStr = formData.dateDebut + 'T00:00:00';
            const dateFinStr = formData.dateFin + 'T00:00:00';

            const dataToSubmit = {
                ministere: formData.ministere || 'MSHPCUA',
                direction: formData.direction || 'DLMPSP',
                service: formData.service || 'PNLP',
                nom: formData.nom,
                prenom: formData.prenom,
                matricule: formData.matricule || '',
                grade: formData.grade || '',
                fonction: formData.fonction || '',
                telephone: formData.telephone || '',
                nature: formData.nature || 'ADMINISTRATIF',
                autreNature: formData.autreNature || '',
                dateDebut: dateDebutStr,
                dateFin: dateFinStr,
                nombreJours: formData.nombreJours || 0,
                adresse: formData.adresse || '',
                telephoneAdresse: formData.telephoneAdresse || '',
                motif: formData.motif || '',
                lieu: formData.lieu || '',
                statut: action,
                signatureInteresse: signatureInteresse || null,
                piecesJointes: formData.piecesJointes || { ...defaultPiecesJointes },
                createurId: user?.id,
                nomCreateur: user?.nom + ' ' + user?.prenom,
            };

            console.log('📤 Données envoyées:', dataToSubmit);

            const response = await congeService.createConge(dataToSubmit as CongeRequest);
            console.log('✅ Réponse du serveur:', response);

            toast.success(action === 'SOUMIS' ? '✅ Demande soumise avec succès' : '✅ Brouillon sauvegardé avec succès');
            onSuccess();
            onClose();
        } catch (err: any) {
            console.error('❌ Erreur détaillée:', err);
            console.error('📦 Réponse du serveur:', err.response?.data);
            console.error('📝 Stack trace:', err.stack);

            const errorMessage = err.response?.data?.message || err.message || 'Erreur lors de l\'enregistrement';
            setError(errorMessage);
            toast.error('❌ ' + errorMessage);
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            {/* Overlay */}
            <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" onClick={onClose}></div>

            {/* Modal */}
            <div className="flex min-h-full items-center justify-center p-4">
                <div className="relative bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                    {/* Header */}
                    <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-xl z-10">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900">📝 Nouvelle demande de congé</h2>
                                <p className="text-sm text-gray-500">Remplissez le formulaire pour faire une demande de congé</p>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Body */}
                    <div className="px-6 py-4">
                        {error && (
                            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                                {error}
                            </div>
                        )}

                        <form onSubmit={(e) => handleSubmit(e, 'BROUILLON')} className="space-y-6">
                            {/* Informations administratives - Pré-remplies et grisées */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="text-md font-semibold text-gray-800 mb-3">Informations administratives</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Ministère</label>
                                        <input
                                            type="text"
                                            name="ministere"
                                            value={DEFAULT_ADMIN_INFO.ministere}
                                            disabled
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Direction</label>
                                        <input
                                            type="text"
                                            name="direction"
                                            value={DEFAULT_ADMIN_INFO.direction}
                                            disabled
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Service</label>
                                        <input
                                            type="text"
                                            name="service"
                                            value={DEFAULT_ADMIN_INFO.service}
                                            disabled
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed text-sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Informations de l'agent */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="text-md font-semibold text-gray-800 mb-3">Informations de l'agent</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                                        <input
                                            type="text"
                                            name="nom"
                                            value={formData.nom || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Prénom *</label>
                                        <input
                                            type="text"
                                            name="prenom"
                                            value={formData.prenom || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Matricule *</label>
                                        <input
                                            type="text"
                                            name="matricule"
                                            value={formData.matricule || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Grade *</label>
                                        <input
                                            type="text"
                                            name="grade"
                                            value={formData.grade || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Fonction *</label>
                                        <input
                                            type="text"
                                            name="fonction"
                                            value={formData.fonction || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone *</label>
                                        <input
                                            type="tel"
                                            name="telephone"
                                            value={formData.telephone || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Nature du congé */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="text-md font-semibold text-gray-800 mb-3">Nature du congé</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Nature *</label>
                                        <select
                                            name="nature"
                                            value={formData.nature || 'ADMINISTRATIF'}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        >
                                            <option value="ADMINISTRATIF">Administratif</option>
                                            <option value="MATERNITE">Maternité</option>
                                            <option value="PATERNITE">Paternité</option>
                                            <option value="MALADIE">Maladie</option>
                                            <option value="CONVALESCENCE">Convalescence</option>
                                            <option value="AFFAIRES_PERSONNELLES">Affaires personnelles</option>
                                            <option value="EXAMEN">Examen</option>
                                            <option value="AUTRE">Autre</option>
                                        </select>
                                    </div>
                                    {formData.nature === 'AUTRE' && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Précisez</label>
                                            <input
                                                type="text"
                                                name="autreNature"
                                                value={formData.autreNature || ''}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Période demandée */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="text-md font-semibold text-gray-800 mb-3">Période demandée</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Date de début *</label>
                                        <input
                                            type="date"
                                            name="dateDebut"
                                            value={formData.dateDebut || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin *</label>
                                        <input
                                            type="date"
                                            name="dateFin"
                                            value={formData.dateFin || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de jours</label>
                                        <input
                                            type="number"
                                            name="nombreJours"
                                            value={formData.nombreJours || 0}
                                            readOnly
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Adresse et motif */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="text-md font-semibold text-gray-800 mb-3">Adresse et motif</h3>
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Adresse pendant le congé *</label>
                                        <input
                                            type="text"
                                            name="adresse"
                                            value={formData.adresse || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone (adresse) *</label>
                                        <input
                                            type="tel"
                                            name="telephoneAdresse"
                                            value={formData.telephoneAdresse || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Motif *</label>
                                        <textarea
                                            name="motif"
                                            value={formData.motif || ''}
                                            onChange={handleChange}
                                            rows={2}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Lieu *</label>
                                        <input
                                            type="text"
                                            name="lieu"
                                            value={formData.lieu || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Pièces jointes */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="text-md font-semibold text-gray-800 mb-3">Pièces jointes</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <label className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            name="acteNomination"
                                            checked={formData.piecesJointes?.acteNomination || false}
                                            onChange={handleChange}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-gray-700">Acte de nomination</span>
                                    </label>
                                    <label className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            name="attestationPremierePriseService"
                                            checked={formData.piecesJointes?.attestationPremierePriseService || false}
                                            onChange={handleChange}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-gray-700">Attestation 1ère prise de service</span>
                                    </label>
                                    <label className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            name="attestationDernierConge"
                                            checked={formData.piecesJointes?.attestationDernierConge || false}
                                            onChange={handleChange}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-gray-700">Attestation dernier congé</span>
                                    </label>
                                    <label className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            name="certificatMedical"
                                            checked={formData.piecesJointes?.certificatMedical || false}
                                            onChange={handleChange}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-gray-700">Certificat médical</span>
                                    </label>
                                    <div className="md:col-span-2 space-y-2">
                                        <label className="flex items-center space-x-2">
                                            <input
                                                type="checkbox"
                                                name="autre"
                                                checked={formData.piecesJointes?.autre || false}
                                                onChange={handleChange}
                                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-gray-700">Autre pièce</span>
                                        </label>
                                        {formData.piecesJointes?.autre && (
                                            <input
                                                type="text"
                                                placeholder="Description de la pièce"
                                                value={autrePiece}
                                                onChange={(e) => setAutrePiece(e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Signature */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="text-md font-semibold text-gray-800 mb-3">Signature</h3>
                                <div className="space-y-3">
                                    {signatureInteresse ? (
                                        <div className="flex items-center space-x-4">
                                            <div className="border rounded-lg p-2 bg-white">
                                                <img src={signatureInteresse} alt="Signature" className="h-12" />
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleSignatureClear}
                                                className="text-red-600 hover:text-red-800 text-sm"
                                            >
                                                Supprimer
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setShowSignaturePad(true)}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                                        >
                                            ✍️ Signer
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-gray-200">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 text-sm"
                                >
                                    {saving ? 'Enregistrement...' : '💾 Sauvegarder brouillon'}
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => handleSubmit(e, 'SOUMIS')}
                                    disabled={saving}
                                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 text-sm"
                                >
                                    {saving ? 'Soumission...' : '📤 Soumettre'}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Signature Pad Modal */}
                    {showSignaturePad && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                            <div className="bg-white rounded-lg p-6 max-w-md w-full">
                                <h3 className="text-lg font-semibold mb-4">Signature</h3>
                                <SignaturePad
                                    onSave={handleSignatureSave}
                                    onClear={handleSignatureClear}
                                />
                                <div className="mt-4 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setShowSignaturePad(false)}
                                        className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors"
                                    >
                                        Fermer
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}