// frontend/src/pages/permissions/DemandePermissionPage.tsx

import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { PermissionRequest } from '@/types/permission.types';
import { permissionService } from '@/services/permission.service';
import { SignaturePad } from '@/components/Courrier/SignaturePad';

export default function DemandePermissionPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user, isAuthenticated } = useAuth();
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [permissionId, setPermissionId] = useState<number | null>(null);

    // États pour les pièces jointes
    const [fichiers, setFichiers] = useState<{ [key: string]: File | null }>({
        certificatMedical: null,
        acteMariage: null,
        acteNaissance: null,
        acteDeces: null,
        convocation: null,
        autre: null,
    });

    // États pour l'avis du supérieur
    const [avisSuperieur, setAvisSuperieur] = useState<'FAVORABLE' | 'DEFAVORABLE' | null>(null);
    const [observationsSuperieur, setObservationsSuperieur] = useState('');
    const [nomSuperieur, setNomSuperieur] = useState('');
    const [dateAvis, setDateAvis] = useState('');

    // États pour la décision
    const [decisionAutorite, setDecisionAutorite] = useState<'ACCORDEE' | 'REFUSEE' | null>(null);
    const [dureeAccordee, setDureeAccordee] = useState('');
    const [nomAutorite, setNomAutorite] = useState('');
    const [qualiteAutorite, setQualiteAutorite] = useState('');
    const [dateDecision, setDateDecision] = useState('');

    // États pour les signatures
    const [signatureDemandeur, setSignatureDemandeur] = useState<string | null>(null);
    const [signatureSuperieur, setSignatureSuperieur] = useState<string | null>(null);
    const [signatureAutorite, setSignatureAutorite] = useState<string | null>(null);
    const [cachetAutorite, setCachetAutorite] = useState<string | null>(null);

    // État pour contrôler l'affichage des pads de signature
    const [showSignaturePad, setShowSignaturePad] = useState<'demandeur' | 'superieur' | 'autorite' | null>(null);

    // 🔥 État pour désactiver les sections - La section supérieur est toujours désactivée pour le demandeur
    const [sectionActive, setSectionActive] = useState<'demandeur' | 'superieur' | 'autorite'>('demandeur');

    // 🔥 État pour savoir si la demande a été soumise
    const [soumisAuSuperieur, setSoumisAuSuperieur] = useState(false);

    // Initialisation du formulaire
    const initialFormData: Partial<PermissionRequest> = {
        nom: '',
        prenom: '',
        matricule: '',
        fonction: '',
        telephone: '',
        dateDepart: '',
        heureDepart: '',
        dateRetour: '',
        heureReprise: '',
        motif: '',
        piecesJustificatives: {
            certificatMedical: false,
            acteMariage: false,
            acteNaissance: false,
            acteDeces: false,
            convocation: false,
            autre: false,
        },
        lieu: '',
        dateDemande: new Date().toISOString().split('T')[0],
        statut: 'BROUILLON'
    };

    const [formData, setFormData] = useState<Partial<PermissionRequest>>(initialFormData);
    const [autreJustificatif, setAutreJustificatif] = useState('');

    // Fonction loadPermission
    const loadPermission = useCallback(async (id: number) => {
        try {
            setLoading(true);
            const data = await permissionService.getPermissionById(id);
            setFormData(data);

            if (data.avisSuperieur) setAvisSuperieur(data.avisSuperieur);
            if (data.observationsSuperieur) setObservationsSuperieur(data.observationsSuperieur || '');
            if (data.nomSuperieur) setNomSuperieur(data.nomSuperieur);
            if (data.dateAvis) setDateAvis(data.dateAvis);
            if (data.decisionAutorite) setDecisionAutorite(data.decisionAutorite);
            if (data.dureeAccordee) setDureeAccordee(data.dureeAccordee);
            if (data.nomAutorite) setNomAutorite(data.nomAutorite);
            if (data.qualiteAutorite) setQualiteAutorite(data.qualiteAutorite);
            if (data.dateDecision) setDateDecision(data.dateDecision);
            if (data.signatureDemandeur) setSignatureDemandeur(data.signatureDemandeur);
            if (data.signatureSuperieur) setSignatureSuperieur(data.signatureSuperieur);
            if (data.signatureAutorite) setSignatureAutorite(data.signatureAutorite);
            if (data.cachetAutorite) setCachetAutorite(data.cachetAutorite);

            if (data.piecesJustificatives?.autreDescription) {
                setAutreJustificatif(data.piecesJustificatives.autreDescription);
            }

            // Si la demande est déjà soumise, marquer comme telle
            if (data.statut === 'SOUMIS' || data.statut === 'EN_ATTENTE') {
                setSoumisAuSuperieur(true);
            }
        } catch (err) {
            console.error('Erreur:', err);
            setError('Erreur lors du chargement de la demande');
        } finally {
            setLoading(false);
        }
    }, []);

    // Vérifier si on est en mode édition
    useEffect(() => {
        const id = searchParams.get('id');
        if (id) {
            setIsEditing(true);
            setPermissionId(parseInt(id));
            loadPermission(parseInt(id));
        }
    }, [searchParams, loadPermission]);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
        }
    }, [isAuthenticated, navigate]);

    // Mise à jour des données utilisateur
    useEffect(() => {
        if (user && !isEditing) {
            setFormData(prev => ({
                ...prev,
                nom: user.nom || '',
                prenom: user.prenom || '',
                telephone: user.telephone || '',
                matricule: user.matricule || '',
                fonction: user.fonction || '',
            }));
        }
    }, [user, isEditing]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;

        if (type === 'checkbox') {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData(prev => {
                const currentPieces = prev.piecesJustificatives || {
                    certificatMedical: false,
                    acteMariage: false,
                    acteNaissance: false,
                    acteDeces: false,
                    convocation: false,
                    autre: false,
                };

                return {
                    ...prev,
                    piecesJustificatives: {
                        ...currentPieces,
                        [name]: checked
                    }
                };
            });
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
        if (e.target.files && e.target.files[0]) {
            setFichiers(prev => ({
                ...prev,
                [type]: e.target.files![0]
            }));
        }
    };

    // Gestionnaires des signatures
    const handleSignatureSave = (data: string) => {
        if (showSignaturePad === 'demandeur') {
            setSignatureDemandeur(data);
            setSectionActive('demandeur'); // Reste sur la section demandeur car le supérieur n'est pas accessible
            alert('✅ Signature du demandeur enregistrée');
        } else if (showSignaturePad === 'superieur') {
            setSignatureSuperieur(data);
            alert('✅ Signature du supérieur enregistrée');
        } else if (showSignaturePad === 'autorite') {
            setSignatureAutorite(data);
            alert('✅ Signature de l\'autorité enregistrée');
        }
        setShowSignaturePad(null);
    };

    const handleSignatureClear = () => {
        // Géré par le composant SignaturePad
    };

    // 🔥 Cette fonction n'est plus utilisée par le demandeur - elle est désactivée
    const handleSubmitAvis = () => {
        // Cette fonction est désactivée pour le demandeur
        alert('⚠️ Cette section est réservée au supérieur hiérarchique.');
    };

    const handleSubmitDecision = () => {
        if (!decisionAutorite) {
            alert('Veuillez choisir une décision (Accordée ou Refusée)');
            return;
        }
        if (!nomAutorite) {
            alert('Veuillez indiquer votre nom');
            return;
        }
        if (!qualiteAutorite) {
            alert('Veuillez indiquer votre qualité');
            return;
        }

        setFormData(prev => ({
            ...prev,
            decisionAutorite: decisionAutorite,
            dureeAccordee: dureeAccordee,
            nomAutorite: nomAutorite,
            qualiteAutorite: qualiteAutorite,
            dateDecision: dateDecision || new Date().toISOString().split('T')[0],
        }));

        alert('✅ Décision enregistrée');
    };

    // Ajouter un cachet
    const handleAjouterCachet = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 120;
        canvas.height = 120;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#dbeafe';
            ctx.fillRect(0, 0, 120, 120);
            ctx.strokeStyle = '#1e40af';
            ctx.lineWidth = 3;
            ctx.strokeRect(8, 8, 104, 104);
            ctx.font = 'bold 16px Arial';
            ctx.fillStyle = '#1e40af';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('RÉPUBLIQUE', 60, 40);
            ctx.font = 'bold 14px Arial';
            ctx.fillText('TOGOLAISE', 60, 65);
            ctx.font = '12px Arial';
            ctx.fillText('CACHET OFFICIEL', 60, 90);
            ctx.font = '20px Arial';
            ctx.fillText('★', 60, 25);

            const dataUrl = canvas.toDataURL('image/png');
            setCachetAutorite(dataUrl);
            alert('✅ Cachet ajouté avec succès');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError('');

        if (!formData.nom || !formData.prenom || !formData.matricule) {
            setError('Veuillez remplir tous les champs obligatoires.');
            setSaving(false);
            return;
        }

        if (!formData.dateDepart || !formData.dateRetour) {
            setError('Veuillez indiquer les dates de départ et de retour.');
            setSaving(false);
            return;
        }

        try {
            const dataToSend = {
                ...formData,
                signatureDemandeur: signatureDemandeur || undefined,
                signatureSuperieur: signatureSuperieur || undefined,
                signatureAutorite: signatureAutorite || undefined,
                cachetAutorite: cachetAutorite || undefined,
                piecesJustificatives: {
                    ...(formData.piecesJustificatives || {}),
                    autreDescription: formData.piecesJustificatives?.autre ? autreJustificatif : undefined
                },
                // 🔥 Le statut devient SOUMIS car la demande est envoyée au supérieur
                statut: 'SOUMIS'
            };

            let result;
            if (isEditing && permissionId) {
                result = await permissionService.updatePermission(permissionId, dataToSend as PermissionRequest);
            } else {
                result = await permissionService.createPermission(dataToSend as PermissionRequest);
            }

            console.log('✅ Demande sauvegardée:', result);

            // 🔥 Marquer comme soumis au supérieur
            setSoumisAuSuperieur(true);

            alert('✅ Votre demande de permission a été soumise au supérieur hiérarchique !');
            navigate('/documents/permissions');
        } catch (err) {
            console.error('Erreur:', err);
            setError('Une erreur est survenue lors de la sauvegarde.');
        } finally {
            setSaving(false);
        }
    };

    if (!user) return null;

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-gray-50">
                <Header user={user} />
                <main className="flex-1 max-w-4xl mx-auto px-4 py-12 w-full">
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Chargement...</p>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-4xl mx-auto px-4 py-6 w-full">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            {isEditing ? '✏️ Modifier la demande de permission' : '📝 Demande de permission d\'absence'}
                        </h1>
                        <p className="text-sm text-gray-500">
                            {isEditing ? 'Modifiez les informations de la demande' : 'Remplissez le formulaire ci-dessous'}
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/documents/permissions')}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        Retour
                    </button>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg overflow-hidden">
                    {/* En-tête du formulaire */}
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4">
                        <div className="text-center">
                            <h2 className="text-xl font-bold text-white">RÉPUBLIQUE TOGOLAISE</h2>
                            <p className="text-white/80 text-sm">Travail – Liberté – Patrie</p>
                            <h3 className="text-lg font-semibold text-white mt-2">FORMULAIRE DE DEMANDE DE PERMISSION D'ABSENCE</h3>
                        </div>
                    </div>

                    <div className="p-6 space-y-6">
                        {/* Identification de l'agent */}
                        <div>
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Identification de l'agent</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Nom et prénom(s) <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="nom"
                                        value={formData.nom || ''}
                                        onChange={handleChange}
                                        placeholder="Nom et prénom"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Prénom <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="prenom"
                                        value={formData.prenom || ''}
                                        onChange={handleChange}
                                        placeholder="Prénom"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Matricule <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="matricule"
                                        value={formData.matricule || ''}
                                        onChange={handleChange}
                                        placeholder="Ex: 2024-001"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Fonction
                                    </label>
                                    <input
                                        type="text"
                                        name="fonction"
                                        value={formData.fonction || ''}
                                        onChange={handleChange}
                                        placeholder="Ex: Chef de service"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Téléphone <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="tel"
                                        name="telephone"
                                        value={formData.telephone || ''}
                                        onChange={handleChange}
                                        placeholder="Ex: 90 01 02 03"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        <hr className="border-gray-200" />

                        {/* Objet de la demande */}
                        <div>
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Objet de la demande</h3>
                            <p className="text-sm text-gray-600 mb-3">Je sollicite une permission d'absence.</p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Date de départ <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="dateDepart"
                                        value={formData.dateDepart || ''}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Heure de départ <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="time"
                                        name="heureDepart"
                                        value={formData.heureDepart || ''}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Date de retour <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="dateRetour"
                                        value={formData.dateRetour || ''}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Heure de reprise <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="time"
                                        name="heureReprise"
                                        value={formData.heureReprise || ''}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        <hr className="border-gray-200" />

                        {/* Motif */}
                        <div>
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Motif</h3>
                            <textarea
                                name="motif"
                                value={formData.motif || ''}
                                onChange={handleChange}
                                rows={4}
                                placeholder="Expliquez le motif de votre demande de permission..."
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>

                        <hr className="border-gray-200" />

                        {/* Pièces justificatives */}
                        <div>
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Pièces justificatives (le cas échéant)</h3>
                            <div className="space-y-3">
                                {[
                                    { key: 'certificatMedical', label: 'Certificat médical' },
                                    { key: 'acteMariage', label: 'Acte de mariage' },
                                    { key: 'acteNaissance', label: 'Acte de naissance' },
                                    { key: 'acteDeces', label: 'Acte de décès' },
                                    { key: 'convocation', label: 'Convocation' },
                                ].map((item) => (
                                    <div key={item.key} className="flex flex-wrap items-center gap-4">
                                        <label className="flex items-center space-x-2 min-w-[180px]">
                                            <input
                                                type="checkbox"
                                                name={item.key}
                                                checked={!!formData.piecesJustificatives?.[item.key as keyof typeof formData.piecesJustificatives]}
                                                onChange={handleChange}
                                                className="w-4 h-4 text-blue-600 rounded"
                                            />
                                            <span className="text-sm">{item.label}</span>
                                        </label>
                                        {formData.piecesJustificatives?.[item.key as keyof typeof formData.piecesJustificatives] && (
                                            <input
                                                type="file"
                                                onChange={(e) => handleFileChange(e, item.key)}
                                                className="text-sm text-gray-500 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                            />
                                        )}
                                        {fichiers[item.key] && (
                                            <span className="text-xs text-green-600">✓ {fichiers[item.key]?.name}</span>
                                        )}
                                    </div>
                                ))}
                                <div className="flex flex-wrap items-center gap-4">
                                    <label className="flex items-center space-x-2 min-w-[180px]">
                                        <input
                                            type="checkbox"
                                            name="autre"
                                            checked={!!formData.piecesJustificatives?.autre}
                                            onChange={handleChange}
                                            className="w-4 h-4 text-blue-600 rounded"
                                        />
                                        <span className="text-sm">Autres</span>
                                    </label>
                                    {formData.piecesJustificatives?.autre && (
                                        <div className="flex flex-wrap gap-2">
                                            <input
                                                type="text"
                                                value={autreJustificatif}
                                                onChange={(e) => setAutreJustificatif(e.target.value)}
                                                placeholder="Précisez..."
                                                className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                            />
                                            <input
                                                type="file"
                                                onChange={(e) => handleFileChange(e, 'autre')}
                                                className="text-sm text-gray-500 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                            />
                                        </div>
                                    )}
                                    {fichiers.autre && (
                                        <span className="text-xs text-green-600">✓ {fichiers.autre?.name}</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <hr className="border-gray-200" />

                        {/* Lieu et date */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Lieu <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="lieu"
                                    value={formData.lieu || ''}
                                    onChange={handleChange}
                                    placeholder="Ex: Lomé"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Date <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    name="dateDemande"
                                    value={formData.dateDemande || ''}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                            </div>
                        </div>

                        {/* 🔥 Signature du demandeur - ACTIVE */}
                        <div className={`rounded-lg p-4 border-2 ${sectionActive === 'demandeur' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-gray-100 opacity-60'}`}>
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                                Signature du demandeur
                                {sectionActive === 'demandeur' && <span className="text-xs text-blue-600 ml-2">(À remplir)</span>}
                                {signatureDemandeur && <span className="text-xs text-green-600 ml-2">✓ Signé</span>}
                            </h3>

                            {signatureDemandeur ? (
                                <div className="flex items-center gap-4">
                                    <img src={signatureDemandeur} alt="Signature du demandeur" className="h-16 w-auto border rounded p-1" />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSignatureDemandeur(null);
                                            setSectionActive('demandeur');
                                        }}
                                        className="text-sm text-red-600 hover:text-red-800"
                                    >
                                        Supprimer
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setShowSignaturePad('demandeur')}
                                    disabled={sectionActive !== 'demandeur'}
                                    className={`w-full px-4 py-3 border-2 border-dashed rounded-lg transition-all flex items-center justify-center gap-3 ${
                                        sectionActive === 'demandeur'
                                            ? 'border-blue-300 hover:border-blue-500 hover:bg-blue-100'
                                            : 'border-gray-300 cursor-not-allowed'
                                    }`}
                                >
                                    <span className="text-gray-600">✍️ Cliquez pour signer</span>
                                    <span className="text-xs text-gray-400 ml-1">(Dessiner ou importer)</span>
                                </button>
                            )}
                        </div>

                        <hr className="border-gray-200" />

                        {/* 🔥 Avis du supérieur hiérarchique - TOUJOURS GRISÉ pour le demandeur */}
                        <div className="rounded-lg p-4 border-2 border-gray-200 bg-gray-100 opacity-60">
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                                Avis du supérieur hiérarchique
                                <span className="text-xs text-gray-400 ml-2">(Réservé au supérieur)</span>
                                {soumisAuSuperieur && <span className="text-xs text-green-600 ml-2">✓ Soumis</span>}
                            </h3>

                            {/* 🔥 Tous les champs sont désactivés pour le demandeur */}
                            <div className="space-y-3 pointer-events-none">
                                <div className="flex gap-4">
                                    <label className="flex items-center space-x-2">
                                        <input
                                            type="radio"
                                            name="avis"
                                            value="FAVORABLE"
                                            checked={avisSuperieur === 'FAVORABLE'}
                                            disabled={true}
                                            className="w-4 h-4 text-green-600"
                                        />
                                        <span className="text-sm font-medium text-gray-400">☐ Favorable</span>
                                    </label>
                                    <label className="flex items-center space-x-2">
                                        <input
                                            type="radio"
                                            name="avis"
                                            value="DEFAVORABLE"
                                            checked={avisSuperieur === 'DEFAVORABLE'}
                                            disabled={true}
                                            className="w-4 h-4 text-red-600"
                                        />
                                        <span className="text-sm font-medium text-gray-400">☐ Défavorable</span>
                                    </label>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Observations</label>
                                    <textarea
                                        value={observationsSuperieur}
                                        onChange={() => {}}
                                        disabled={true}
                                        rows={2}
                                        placeholder="Cette section sera remplie par le supérieur"
                                        className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-400"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-400 mb-1">Nom</label>
                                        <input
                                            type="text"
                                            value={nomSuperieur}
                                            onChange={() => {}}
                                            disabled={true}
                                            placeholder="Nom du supérieur"
                                            className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-400"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-400 mb-1">Date</label>
                                        <input
                                            type="date"
                                            value={dateAvis}
                                            onChange={() => {}}
                                            disabled={true}
                                            className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-400"
                                        />
                                    </div>
                                </div>

                                <div className="border-2 border-dashed border-gray-200 rounded-lg p-3 text-center">
                                    <p className="text-gray-400 text-sm">Signature du supérieur</p>
                                </div>

                                <button
                                    type="button"
                                    disabled={true}
                                    className="px-4 py-2 bg-gray-300 text-gray-500 rounded-lg transition-colors cursor-not-allowed"
                                >
                                    Enregistrer l'avis
                                </button>
                            </div>

                            {/* Message informatif */}
                            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                <p className="text-sm text-blue-700">
                                    ℹ️ Cette section sera remplie par votre supérieur hiérarchique après soumission de la demande.
                                </p>
                            </div>
                        </div>

                        <hr className="border-gray-200" />

                        {/* Décision de l'autorité compétente - Active après avis du supérieur */}
                        <div className={`rounded-lg p-4 border-2 ${sectionActive === 'autorite' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-gray-100 opacity-60'}`}>
                            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                                Décision de l'autorité compétente
                                {sectionActive === 'autorite' && <span className="text-xs text-blue-600 ml-2">(À remplir)</span>}
                                {formData.decisionAutorite && <span className="text-xs text-green-600 ml-2">✓ Rempli</span>}
                            </h3>

                            <div className="space-y-3">
                                <div className="flex gap-4">
                                    <label className="flex items-center space-x-2">
                                        <input
                                            type="radio"
                                            name="decision"
                                            value="ACCORDEE"
                                            checked={decisionAutorite === 'ACCORDEE'}
                                            onChange={(e) => setDecisionAutorite(e.target.value as 'ACCORDEE')}
                                            disabled={sectionActive !== 'autorite'}
                                            className="w-4 h-4 text-green-600"
                                        />
                                        <span className={`text-sm font-medium ${sectionActive === 'autorite' ? 'text-green-700' : 'text-gray-400'}`}>☐ Accordée</span>
                                    </label>
                                    <label className="flex items-center space-x-2">
                                        <input
                                            type="radio"
                                            name="decision"
                                            value="REFUSEE"
                                            checked={decisionAutorite === 'REFUSEE'}
                                            onChange={(e) => setDecisionAutorite(e.target.value as 'REFUSEE')}
                                            disabled={sectionActive !== 'autorite'}
                                            className="w-4 h-4 text-red-600"
                                        />
                                        <span className={`text-sm font-medium ${sectionActive === 'autorite' ? 'text-red-700' : 'text-gray-400'}`}>☐ Refusée</span>
                                    </label>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Durée accordée</label>
                                    <input
                                        type="text"
                                        value={dureeAccordee}
                                        onChange={(e) => setDureeAccordee(e.target.value)}
                                        disabled={sectionActive !== 'autorite'}
                                        placeholder="Ex: 2 jours"
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${sectionActive === 'autorite' ? 'border-gray-300 focus:ring-blue-500' : 'border-gray-200 bg-gray-50'}`}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                                        <input
                                            type="text"
                                            value={nomAutorite}
                                            onChange={(e) => setNomAutorite(e.target.value)}
                                            disabled={sectionActive !== 'autorite'}
                                            placeholder="Nom de l'autorité"
                                            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${sectionActive === 'autorite' ? 'border-gray-300 focus:ring-blue-500' : 'border-gray-200 bg-gray-50'}`}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Qualité</label>
                                        <input
                                            type="text"
                                            value={qualiteAutorite}
                                            onChange={(e) => setQualiteAutorite(e.target.value)}
                                            disabled={sectionActive !== 'autorite'}
                                            placeholder="Ex: Directeur"
                                            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${sectionActive === 'autorite' ? 'border-gray-300 focus:ring-blue-500' : 'border-gray-200 bg-gray-50'}`}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                                    <input
                                        type="date"
                                        value={dateDecision}
                                        onChange={(e) => setDateDecision(e.target.value)}
                                        disabled={sectionActive !== 'autorite'}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${sectionActive === 'autorite' ? 'border-gray-300 focus:ring-blue-500' : 'border-gray-200 bg-gray-50'}`}
                                    />
                                </div>

                                {/* Signature de l'autorité */}
                                {signatureAutorite ? (
                                    <div className="flex items-center gap-4">
                                        <img src={signatureAutorite} alt="Signature de l'autorité" className="h-12 w-auto border rounded p-1" />
                                        <button
                                            type="button"
                                            onClick={() => setSignatureAutorite(null)}
                                            className="text-sm text-red-600 hover:text-red-800"
                                        >
                                            Supprimer
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setShowSignaturePad('autorite')}
                                        disabled={sectionActive !== 'autorite'}
                                        className={`w-full px-4 py-2 border-2 border-dashed rounded-lg transition-all flex items-center justify-center gap-3 ${
                                            sectionActive === 'autorite'
                                                ? 'border-blue-300 hover:border-blue-500 hover:bg-blue-100'
                                                : 'border-gray-300 cursor-not-allowed'
                                        }`}
                                    >
                                        <span className="text-gray-600">✍️ Signature de l'autorité</span>
                                    </button>
                                )}

                                {/* Cachet */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Cachet</label>
                                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-3 text-center">
                                        {cachetAutorite ? (
                                            <div className="flex items-center gap-4 justify-center">
                                                <img src={cachetAutorite} alt="Cachet" className="h-16 w-auto border rounded p-1" />
                                                <button
                                                    type="button"
                                                    onClick={() => setCachetAutorite(null)}
                                                    className="text-sm text-red-600 hover:text-red-800"
                                                >
                                                    Supprimer
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={handleAjouterCachet}
                                                disabled={sectionActive !== 'autorite'}
                                                className={`w-full px-4 py-2 border-2 border-dashed rounded-lg transition-all ${
                                                    sectionActive === 'autorite'
                                                        ? 'border-blue-300 hover:border-blue-500 hover:bg-blue-50'
                                                        : 'border-gray-300 cursor-not-allowed'
                                                }`}
                                            >
                                                <span className="text-gray-600">🖊️ Ajouter un cachet</span>
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleSubmitDecision}
                                    disabled={sectionActive !== 'autorite'}
                                    className={`px-4 py-2 rounded-lg transition-colors ${
                                        sectionActive === 'autorite'
                                            ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    }`}
                                >
                                    Enregistrer la décision
                                </button>
                            </div>
                        </div>

                        {/* Boutons */}
                        <div className="flex justify-end gap-3 pt-4 border-t">
                            <button
                                type="button"
                                onClick={() => navigate('/documents/permissions')}
                                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2"
                            >
                                {saving ? (
                                    <>
                                        <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Sauvegarde...
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        {isEditing ? 'Modifier la demande' : 'Soumettre la demande'}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </main>

            <Footer />

            {/* Signature Pad Modal */}
            {showSignaturePad && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">
                            {showSignaturePad === 'demandeur' && 'Signature du demandeur'}
                            {showSignaturePad === 'superieur' && 'Signature du supérieur hiérarchique'}
                            {showSignaturePad === 'autorite' && 'Signature de l\'autorité compétente'}
                        </h3>

                        <SignaturePad
                            onSave={handleSignatureSave}
                            onClear={handleSignatureClear}
                        />

                        <div className="mt-4 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setShowSignaturePad(null)}
                                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                ❌ Annuler
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}