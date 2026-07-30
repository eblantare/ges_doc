// frontend/src/pages/conges/DemandeCongePage.tsx

import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { CongeRequest } from '@/types/conges.types';
import { congeService } from '@/services/conge.service';
import { SignaturePad } from '@/components/Courrier/SignaturePad';
import { toast } from 'react-hot-toast';

// Interface pour les pièces jointes
interface PiecesJointes {
    acteNomination: boolean;
    attestationPremierePriseService: boolean;
    attestationDernierConge: boolean;
    certificatMedical: boolean;
    autre: boolean;
    autreDescription?: string;
}

// Interface pour les erreurs API
interface ApiError {
    response?: {
        data?: {
            message?: string;
        };
    };
    message?: string;
}

// Valeurs par défaut pour les informations administratives
const DEFAULT_ADMIN_INFO = {
    ministere: 'MSHPCUA',
    direction: 'DLMPSP',
    service: 'PNLP'
};

// 🔥 Fonction pour formater les dates pour les inputs
const formatDateForInput = (dateStr: string | undefined): string => {
    if (!dateStr) return '';
    if (dateStr.includes('T')) {
        return dateStr.split('T')[0];
    }
    return dateStr;
};

export default function DemandeCongePage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user, isAuthenticated } = useAuth();
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [congeId, setCongeId] = useState<number | null>(null);

    // États pour les signatures
    const [signatureInteresse, setSignatureInteresse] = useState<string | null>(null);
    const [signatureChef, setSignatureChef] = useState<string | null>(null);
    const [signatureDirecteur, setSignatureDirecteur] = useState<string | null>(null);
    const [signatureAutorite, setSignatureAutorite] = useState<string | null>(null);
    const [cachetAutorite, setCachetAutorite] = useState<string | null>(null);

    const [showSignaturePad, setShowSignaturePad] = useState<'interesse' | 'chef' | 'directeur' | 'autorite' | null>(null);

    const [soumisAuChef, setSoumisAuChef] = useState(false);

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

    // Chargement des données en mode édition
    const loadConge = useCallback(async (id: number) => {
        try {
            setLoading(true);
            const data = await congeService.getCongeById(id);

            // S'assurer que toutes les propriétés requises sont présentes
            const piecesJointes = data.piecesJointes || { ...defaultPiecesJointes };

            setFormData({
                ministere: data.ministere || DEFAULT_ADMIN_INFO.ministere,
                direction: data.direction || DEFAULT_ADMIN_INFO.direction,
                service: data.service || DEFAULT_ADMIN_INFO.service,
                nom: data.nom || '',
                prenom: data.prenom || '',
                matricule: data.matricule || '',
                grade: data.grade || '',
                fonction: data.fonction || '',
                telephone: data.telephone || '',
                nature: data.nature || 'ADMINISTRATIF',
                autreNature: data.autreNature || '',
                // 🔥 CORRECTION : Formater les dates pour les inputs
                dateDebut: formatDateForInput(data.dateDebut),
                dateFin: formatDateForInput(data.dateFin),
                nombreJours: data.nombreJours || 0,
                adresse: data.adresse || '',
                telephoneAdresse: data.telephoneAdresse || '',
                motif: data.motif || '',
                piecesJointes: piecesJointes,
                lieu: data.lieu || '',
                dateDemande: data.dateDemande || new Date().toISOString().split('T')[0],
                statut: data.statut || 'BROUILLON'
            });

            if (data.signatureInteresse) setSignatureInteresse(data.signatureInteresse);
            if (data.signatureChef) setSignatureChef(data.signatureChef);
            if (data.signatureDirecteur) setSignatureDirecteur(data.signatureDirecteur);
            if (data.signatureAutorite) setSignatureAutorite(data.signatureAutorite);
            if (data.cachetAutorite) setCachetAutorite(data.cachetAutorite);
            if (data.statut === 'SOUMIS' || data.statut === 'EN_ATTENTE') {
                setSoumisAuChef(true);
            }
        } catch (err) {
            console.error('Erreur:', err);
            setError('Erreur lors du chargement de la demande');
            toast.error('❌ Erreur lors du chargement');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const id = searchParams.get('id');
        console.log('🔍 ID récupéré:', id);

        if (id) {
            setIsEditing(true);
            setCongeId(parseInt(id));
            loadConge(parseInt(id));
        } else {
            setIsEditing(false);
            setCongeId(null);
            // Réinitialiser le formulaire pour une nouvelle demande
            setFormData(prev => ({
                ...prev,
                ministere: DEFAULT_ADMIN_INFO.ministere,
                direction: DEFAULT_ADMIN_INFO.direction,
                service: DEFAULT_ADMIN_INFO.service,
                nom: user?.nom || '',
                prenom: user?.prenom || '',
                telephone: user?.telephone || '',
                matricule: user?.matricule || '',
                fonction: user?.fonction || '',
                grade: user?.grade || '',
                dateDemande: new Date().toISOString().split('T')[0],
                statut: 'BROUILLON',
                piecesJointes: { ...defaultPiecesJointes }
            }));
            setSignatureInteresse(null);
        }
    }, [searchParams, loadConge, user]);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
        }
    }, [isAuthenticated, navigate]);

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

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, key: string) => {
        const file = e.target.files?.[0] || null;
        setFormData(prev => {
            const currentPieces = prev.piecesJointes || { ...defaultPiecesJointes };
            return {
                ...prev,
                piecesJointes: {
                    ...currentPieces,
                    [key]: !!file
                }
            };
        });
    };

    const handleSignatureSave = (signatureData: string) => {
        const signer = showSignaturePad;
        if (!signer) return;

        switch (signer) {
            case 'interesse':
                setSignatureInteresse(signatureData);
                setFormData(prev => ({ ...prev, signatureInteresse: signatureData }));
                break;
            case 'chef':
                setSignatureChef(signatureData);
                setFormData(prev => ({ ...prev, signatureChef: signatureData }));
                break;
            case 'directeur':
                setSignatureDirecteur(signatureData);
                setFormData(prev => ({ ...prev, signatureDirecteur: signatureData }));
                break;
            case 'autorite':
                setSignatureAutorite(signatureData);
                setFormData(prev => ({ ...prev, signatureAutorite: signatureData }));
                break;
        }
        setShowSignaturePad(null);
    };

    const handleSignatureClear = () => {
        const signer = showSignaturePad;
        if (!signer) return;

        switch (signer) {
            case 'interesse':
                setSignatureInteresse(null);
                setFormData(prev => ({ ...prev, signatureInteresse: undefined }));
                break;
            case 'chef':
                setSignatureChef(null);
                setFormData(prev => ({ ...prev, signatureChef: undefined }));
                break;
            case 'directeur':
                setSignatureDirecteur(null);
                setFormData(prev => ({ ...prev, signatureDirecteur: undefined }));
                break;
            case 'autorite':
                setSignatureAutorite(null);
                setFormData(prev => ({ ...prev, signatureAutorite: undefined }));
                break;
        }
    };

    // 🔥 CORRECTION : handleSubmit avec formatage des dates
    const handleSubmit = async (e: React.FormEvent, action: 'BROUILLON' | 'SOUMIS' = 'BROUILLON') => {
        e.preventDefault();
        setError('');

        // Validation
        if (!formData.nom || !formData.prenom || !formData.dateDebut || !formData.dateFin) {
            setError('Veuillez remplir tous les champs obligatoires');
            return;
        }

        try {
            setSaving(true);

            // 🔥 Ajouter T00:00:00 aux dates pour le backend
            const dateDebutStr = formData.dateDebut + 'T00:00:00';
            const dateFinStr = formData.dateFin + 'T00:00:00';

            const dataToSubmit = {
                ministere: DEFAULT_ADMIN_INFO.ministere,
                direction: DEFAULT_ADMIN_INFO.direction,
                service: DEFAULT_ADMIN_INFO.service,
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
                piecesJointes: formData.piecesJointes || { ...defaultPiecesJointes },
                lieu: formData.lieu || '',
                dateDemande: formData.dateDemande || new Date().toISOString().split('T')[0],
                statut: action,
                signatureInteresse: signatureInteresse || undefined,
                signatureChef: signatureChef || undefined,
                signatureDirecteur: signatureDirecteur || undefined,
                signatureAutorite: signatureAutorite || undefined,
                cachetAutorite: cachetAutorite || undefined,
                createurId: user?.id,
                nomCreateur: user?.nom + ' ' + user?.prenom,
            };

            console.log('📤 Données à sauvegarder:', dataToSubmit);

            if (isEditing && congeId) {
                console.log('🔄 Mise à jour du congé ID:', congeId);
                await congeService.updateConge(congeId, dataToSubmit as CongeRequest);
                toast.success('✅ Demande modifiée avec succès');
            } else {
                console.log('📝 Création d\'un nouveau congé');
                await congeService.createConge(dataToSubmit as CongeRequest);
                toast.success('✅ Demande créée avec succès');
            }

            if (action === 'SOUMIS') {
                setSoumisAuChef(true);
                toast.success('✅ Demande soumise avec succès');
            }

            navigate('/documents/conges');
        } catch (err) {
            const apiError = err as ApiError;
            console.error('❌ Erreur détaillée:', err);
            console.error('📦 Réponse du serveur:', apiError.response?.data);
            setError(apiError.response?.data?.message || 'Erreur lors de l\'enregistrement');
            toast.error('❌ Erreur lors de l\'enregistrement');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-gray-50">
                <Header user={user} />
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Chargement de la demande...</p>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-4xl mx-auto px-4 py-6 w-full">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            {isEditing ? '✏️ Modifier la demande de congé' : '📝 Nouvelle demande de congé'}
                        </h1>
                        <p className="text-sm text-gray-500">
                            {isEditing ? 'Modifiez les informations de votre demande' : 'Remplissez le formulaire pour faire une demande de congé'}
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/documents/conges')}
                        className="px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        Retour
                    </button>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                <form onSubmit={(e) => handleSubmit(e, 'BROUILLON')} className="space-y-6">
                    {/* Informations administratives - Pré-remplies et grisées */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">Informations administratives</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ministère</label>
                                <input
                                    type="text"
                                    name="ministere"
                                    value={DEFAULT_ADMIN_INFO.ministere}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Direction</label>
                                <input
                                    type="text"
                                    name="direction"
                                    value={DEFAULT_ADMIN_INFO.direction}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Service</label>
                                <input
                                    type="text"
                                    name="service"
                                    value={DEFAULT_ADMIN_INFO.service}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Informations de l'agent */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">Informations de l'agent</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                                <input
                                    type="text"
                                    name="nom"
                                    value={formData.nom || ''}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    {/* Nature du congé */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">Nature du congé</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nature *</label>
                                <select
                                    name="nature"
                                    value={formData.nature || 'ADMINISTRATIF'}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Période demandée */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">Période demandée</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Date de début *</label>
                                <input
                                    type="date"
                                    name="dateDebut"
                                    value={formData.dateDebut || ''}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Adresse et motif */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">Adresse et motif</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Adresse pendant le congé *</label>
                                <input
                                    type="text"
                                    name="adresse"
                                    value={formData.adresse || ''}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Motif *</label>
                                <textarea
                                    name="motif"
                                    value={formData.motif || ''}
                                    onChange={handleChange}
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    {/* Pièces jointes */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">Pièces jointes</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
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
                                {formData.piecesJointes?.acteNomination && (
                                    <input
                                        type="file"
                                        onChange={(e) => handleFileChange(e, 'acteNomination')}
                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    />
                                )}
                            </div>
                            <div className="space-y-2">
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
                                {formData.piecesJointes?.attestationPremierePriseService && (
                                    <input
                                        type="file"
                                        onChange={(e) => handleFileChange(e, 'attestationPremierePriseService')}
                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    />
                                )}
                            </div>
                            <div className="space-y-2">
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
                                {formData.piecesJointes?.attestationDernierConge && (
                                    <input
                                        type="file"
                                        onChange={(e) => handleFileChange(e, 'attestationDernierConge')}
                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    />
                                )}
                            </div>
                            <div className="space-y-2">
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
                                {formData.piecesJointes?.certificatMedical && (
                                    <input
                                        type="file"
                                        onChange={(e) => handleFileChange(e, 'certificatMedical')}
                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    />
                                )}
                            </div>
                            <div className="space-y-2 md:col-span-2">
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
                                    <>
                                        <input
                                            type="text"
                                            placeholder="Description de la pièce"
                                            value={autrePiece}
                                            onChange={(e) => setAutrePiece(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        />
                                        <input
                                            type="file"
                                            onChange={(e) => handleFileChange(e, 'autre')}
                                            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                        />
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Signature de l'intéressé */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">Signature de l'intéressé</h2>
                        <div className="space-y-4">
                            {signatureInteresse ? (
                                <div className="flex items-center space-x-4">
                                    <div className="border rounded-lg p-2">
                                        <img src={signatureInteresse} alt="Signature" className="h-16" />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSignatureInteresse(null);
                                            setFormData(prev => ({ ...prev, signatureInteresse: undefined }));
                                        }}
                                        className="text-red-600 hover:text-red-800 text-sm"
                                    >
                                        Supprimer
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setShowSignaturePad('interesse')}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                    Signer
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Boutons d'action */}
                    <div className="flex flex-col sm:flex-row justify-between gap-4">
                        <div className="flex gap-3">
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
                            >
                                {saving ? 'Enregistrement...' : '💾 Sauvegarder brouillon'}
                            </button>
                            <button
                                type="button"
                                onClick={(e) => handleSubmit(e, 'SOUMIS')}
                                disabled={saving || soumisAuChef}
                                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                            >
                                {saving ? 'Soumission...' : '📤 Soumettre au chef'}
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate('/documents/conges')}
                            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            Annuler
                        </button>
                    </div>
                </form>
            </main>

            <Footer />

            {/* Modale de signature */}
            {showSignaturePad && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg max-w-md w-full p-6">
                        <h3 className="text-lg font-semibold mb-4">Signature</h3>
                        <SignaturePad
                            onSave={handleSignatureSave}
                            onClear={handleSignatureClear}
                            existingSignature={
                                showSignaturePad === 'interesse' ? signatureInteresse || undefined :
                                    showSignaturePad === 'chef' ? signatureChef || undefined :
                                        showSignaturePad === 'directeur' ? signatureDirecteur || undefined :
                                            showSignaturePad === 'autorite' ? signatureAutorite || undefined :
                                                undefined
                            }
                        />
                        <div className="mt-4 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setShowSignaturePad(null)}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors"
                            >
                                Fermer
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}