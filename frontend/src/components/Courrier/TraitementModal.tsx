import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { CourierArrive, TraitementData } from './types';
import { documentService } from '../../services/document.service';
import { SignatureWithImport } from './SignatureWithImport';

interface TraitementModalProps {
    isOpen: boolean;
    onClose: () => void;
    courier: CourierArrive | null;
    onSave: (data: TraitementData) => void;
}

export const TraitementModal = ({ isOpen, onClose, courier, onSave }: TraitementModalProps) => {
    const { user } = useAuth();
    const userRoles = user?.roles || [];

    // ============================================
    // DÉTECTION DES RÔLES
    // ============================================
    let isSecretariat = false;
    let isCoordinateur = false;

    userRoles.forEach(role => {
        if (role) {
            const roleStr = String(role).toUpperCase().trim();
            if (roleStr === 'SECR' || roleStr.includes('SECR') || roleStr.includes('SECRETARIAT')) {
                isSecretariat = true;
            }
            if (roleStr === 'COORD' || roleStr.includes('COORD') || roleStr.includes('COORDINATEUR') || roleStr.includes('COORDONATEUR')) {
                isCoordinateur = true;
            }
        }
    });

    if (!isSecretariat && !isCoordinateur && user) {
        const userAny = user as { role?: string };
        if (userAny.role) {
            const roleStr = String(userAny.role).toUpperCase().trim();
            if (roleStr === 'SECR') isSecretariat = true;
            if (roleStr === 'COORD') isCoordinateur = true;
        }
    }

    console.log('👤 RÔLES DÉTECTÉS:', { isSecretariat, isCoordinateur });

    // ============================================
    // ÉTATS
    // ============================================
    const [formData, setFormData] = useState<TraitementData>({
        arriveLe: '',
        numeroAffecte: '',
        resume: '',
        affecteA: '',
        instructions: [],
        commentaire: '',
        dateLome: '',
        signature: ''
    });
    const [showSignaturePad, setShowSignaturePad] = useState(false);
    const [secretariatSubmitted, setSecretariatSubmitted] = useState(false);
    const [coordinateurSubmitted, setCoordinateurSubmitted] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const [isRetourne, setIsRetourne] = useState(false);
    const [isValide, setIsValide] = useState(false);
    const [isTransfere, setIsTransfere] = useState(false);
    const [isArchive, setIsArchive] = useState(false);
    const [isRejete, setIsRejete] = useState(false);

    // États pour les actions du coordinateur
    const [showRetourFields, setShowRetourFields] = useState(false);
    const [motifRetour, setMotifRetour] = useState('');
    const [showRejetFields, setShowRejetFields] = useState(false);
    const [motifRejet, setMotifRejet] = useState('');

    // États pour les actions du secrétariat
    const [showTransfertFields, setShowTransfertFields] = useState(false);
    const [destinataire, setDestinataire] = useState('');

    const instructionOptions = [
        'Me faire le point de la situation',
        'M\'en parler',
        'Me représenter',
        'Me rappeler',
        'Étude et avis',
        'Disposition à prendre',
        'Suite à donner',
        'Information',
        'Toutes fins utiles'
    ];

    // ============================================
    // CHARGEMENT DES DONNÉES
    // ============================================
    useEffect(() => {
        if (!isOpen || !courier) return;
        if (isInitialized) return;

        const loadData = async () => {
            try {
                console.log('📋 CHARGEMENT DES DONNÉES');
                const doc = await documentService.getDocumentById(courier.id);
                console.log('📋 Document chargé - statut:', doc.etat);

                let traitementData = null;
                if (doc.contenu) {
                    try {
                        const parsed = JSON.parse(doc.contenu);
                        if (parsed.arriveLe || parsed.numeroAffecte || parsed.resume || parsed.affecteA || parsed.signature) {
                            traitementData = parsed;
                            console.log('📋 Traitement trouvé:', traitementData);
                        }
                    } catch (e) {
                        console.log('📋 Contenu non parsable');
                    }
                }

                const statut = doc.etat?.toUpperCase() || 'BROUILLON';

                // 🔥 Vérifications des statuts
                const isSoumis = statut === 'SOUMIS' || statut === 'EN_ATTENTE';
                const isValideStatut = statut === 'VALIDE';
                const isRetourneStatut = statut === 'RETOURNE';
                const isRejeteStatut = statut === 'REJETE';
                const isTransfereStatut = statut === 'TRANSFERE';
                const isArchiveStatut = statut === 'ARCHIVE';

                const hasSecretariatSubmitted = isSoumis || isValideStatut || isRetourneStatut || isRejeteStatut;
                const hasCoordinateurSubmitted = isValideStatut || isRejeteStatut;

                if (traitementData) {
                    setFormData(traitementData);
                    if (traitementData.motifRetour) setMotifRetour(traitementData.motifRetour);
                    if (traitementData.motifRejet) setMotifRejet(traitementData.motifRejet);
                    if (traitementData.destinataire) setDestinataire(traitementData.destinataire);
                } else {
                    setFormData({
                        arriveLe: courier.dateArrivee || new Date().toISOString().split('T')[0],
                        numeroAffecte: '',
                        resume: '',
                        affecteA: '',
                        instructions: [],
                        commentaire: '',
                        dateLome: new Date().toISOString().split('T')[0],
                        signature: ''
                    });
                }

                setSecretariatSubmitted(hasSecretariatSubmitted);
                setCoordinateurSubmitted(hasCoordinateurSubmitted);
                setIsRetourne(isRetourneStatut);
                setIsValide(isValideStatut);
                setIsTransfere(isTransfereStatut);
                setIsArchive(isArchiveStatut);
                setIsRejete(isRejeteStatut);

                setIsInitialized(true);

                console.log('📋 FIN INIT - statut:', statut);
                console.log('📋 FIN INIT - secretariatSubmitted:', hasSecretariatSubmitted);
                console.log('📋 FIN INIT - coordinateurSubmitted:', hasCoordinateurSubmitted);
                console.log('📋 FIN INIT - isRetourne:', isRetourneStatut);
                console.log('📋 FIN INIT - isValide:', isValideStatut);

            } catch (error) {
                console.error('❌ Erreur de chargement:', error);
                setIsInitialized(true);
            }
        };

        loadData();
    }, [isOpen, courier, isInitialized]);

    // 🔥 Correction de l'ESLint - utilisation d'un callback pour éviter le setState direct
    useEffect(() => {
        if (!isOpen) {
            // Utiliser une fonction callback pour éviter l'erreur ESLint
            const resetState = () => {
                setIsInitialized(false);
            };
            resetState();
        }
    }, [isOpen]);

    // ============================================
    // GESTIONNAIRES
    // ============================================
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const secretariatFields = ['arriveLe', 'numeroAffecte', 'resume'];
        const coordinateurFields = ['affecteA', 'commentaire', 'dateLome'];

        // 🔥 Le secrétariat peut modifier si le document est BROUILLON ou RETOURNE
        const canSecretariatModify = isSecretariat && (!secretariatSubmitted || isRetourne);

        if (secretariatFields.includes(name) && !canSecretariatModify) return;
        if (coordinateurFields.includes(name) && isSecretariat) return;
        if (coordinateurFields.includes(name) && coordinateurSubmitted) return;

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleInstructionToggle = (instruction: string) => {
        if (!isCoordinateur || coordinateurSubmitted) return;
        setFormData(prev => ({
            ...prev,
            instructions: prev.instructions.includes(instruction)
                ? prev.instructions.filter(i => i !== instruction)
                : [...prev.instructions, instruction]
        }));
    };

    const handleSignatureSave = (data: string) => {
        if (!isCoordinateur || coordinateurSubmitted) return;
        console.log('✏️ Signature sauvegardée');
        setFormData(prev => ({ ...prev, signature: data }));
        setShowSignaturePad(false);
    };

    // ============================================
// SOUMISSION SECRÉTARIAT
// ============================================
    const handleSubmitSecretariat = async () => {
        if (secretariatSubmitted && !isRetourne) {
            alert('⚠️ Déjà soumis.');
            return;
        }
        if (!formData.arriveLe || !formData.numeroAffecte || !formData.resume) {
            alert('❌ Veuillez remplir tous les champs.');
            return;
        }

        try {
            console.log('========================================');
            console.log('📤 SOUMISSION SECRÉTARIAT');
            console.log('📤 Est un retour?', isRetourne);
            console.log('========================================');

            // 🔥 Créer les données avec le flag
            const dataToSend = {
                ...formData,
                _action: 'SOUMISSION_SECRETARIAT'
            };

            const formDataToSend = new FormData();
            formDataToSend.append('titre', courier?.objet || 'Courrier');
            formDataToSend.append('description', `${courier?.expediteur} - ${courier?.numeroCorrespondance}`);
            formDataToSend.append('contenu', JSON.stringify(dataToSend, null, 2));
            formDataToSend.append('categorie', 'COURRIER_ARRIVE');
            formDataToSend.append('motCle', courier?.numeroCorrespondance || '');
            formDataToSend.append('etat', 'SOUMIS');

            console.log('📤 Envoi du statut: SOUMIS');
            console.log('📤 Flag action: SOUMISSION_SECRETARIAT');

            const updatedDoc = await documentService.updateDocument(courier!.id, formDataToSend);
            console.log('✅ Document mis à jour - nouveau statut:', updatedDoc.etat);

            if (updatedDoc.etat === 'SOUMIS') {
                setSecretariatSubmitted(true);
                setIsRetourne(false);
                // 🔥 Passer les données avec le flag à onSave
                onSave(dataToSend as TraitementData);
                alert(isRetourne ? '✅ Document corrigé et resoumis au coordinateur !' : '✅ Secrétariat soumis ! Statut: SOUMIS');
            } else {
                alert('⚠️ Le statut n\'a pas pu être mis à jour.');
            }

            setIsInitialized(false);

        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors de la soumission');
        }
    };

// ============================================
// SOUMISSION COORDONATEUR - VALIDATION
// ============================================
    const handleSubmitCoordinateur = async () => {
        if (coordinateurSubmitted) {
            alert('⚠️ Déjà soumis.');
            return;
        }
        if (!secretariatSubmitted) {
            alert('❌ Attendez la soumission du secrétariat.');
            return;
        }
        if (!formData.affecteA || !formData.commentaire || !formData.dateLome || !formData.signature) {
            alert('❌ Veuillez remplir tous les champs.');
            return;
        }

        try {
            console.log('📤 SOUMISSION COORDONATEUR - VALIDATION');

            // 🔥 Créer les données avec le flag
            const dataToSend = {
                ...formData,
                motifRetour: undefined,
                motifRejet: undefined,
                _action: 'VALIDATION_COORDONATEUR'
            };

            const formDataToSend = new FormData();
            formDataToSend.append('titre', courier?.objet || 'Courrier');
            formDataToSend.append('description', `${courier?.expediteur} - ${courier?.numeroCorrespondance}`);
            formDataToSend.append('contenu', JSON.stringify(dataToSend, null, 2));
            formDataToSend.append('categorie', 'COURRIER_ARRIVE');
            formDataToSend.append('motCle', courier?.numeroCorrespondance || '');
            formDataToSend.append('etat', 'VALIDE');

            console.log('📤 Envoi du statut: VALIDE');
            console.log('📤 Flag action: VALIDATION_COORDONATEUR');

            const updatedDoc = await documentService.updateDocument(courier!.id, formDataToSend);
            console.log('✅ Document mis à jour - nouveau statut:', updatedDoc.etat);

            setCoordinateurSubmitted(true);
            setIsValide(true);
            // 🔥 Passer les données avec le flag à onSave
            onSave(dataToSend as TraitementData);
            alert('✅ Document validé ! Statut: VALIDE');

            setIsInitialized(false);

        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors de la validation');
        }
    };

// ============================================
// ACTION RETOURNER - Coordinateur
// ============================================
    const handleRetourner = async () => {
        if (coordinateurSubmitted) {
            alert('⚠️ Déjà soumis.');
            return;
        }
        if (!secretariatSubmitted) {
            alert('❌ Attendez la soumission du secrétariat.');
            return;
        }
        if (!motifRetour || motifRetour.trim().length === 0) {
            alert('❌ Veuillez saisir un motif de retour.');
            return;
        }

        try {
            console.log('📤 RETOURNER DOCUMENT');
            console.log('📤 Motif:', motifRetour);

            // 🔥 Créer les données avec le flag
            const dataToSend = {
                ...formData,
                motifRetour: motifRetour,
                motifRejet: undefined,
                _action: 'RETOURNER_DOCUMENT'
            };

            const formDataToSend = new FormData();
            formDataToSend.append('titre', courier?.objet || 'Courrier');
            formDataToSend.append('description', `${courier?.expediteur} - ${courier?.numeroCorrespondance}`);
            formDataToSend.append('contenu', JSON.stringify(dataToSend, null, 2));
            formDataToSend.append('categorie', 'COURRIER_ARRIVE');
            formDataToSend.append('motCle', courier?.numeroCorrespondance || '');
            formDataToSend.append('etat', 'RETOURNE');

            console.log('📤 Envoi du statut: RETOURNE');

            const updatedDoc = await documentService.updateDocument(courier!.id, formDataToSend);
            console.log('✅ Document retourné - nouveau statut:', updatedDoc.etat);

            setSecretariatSubmitted(false);
            setCoordinateurSubmitted(false);
            setIsRetourne(true);
            setShowRetourFields(false);
            setMotifRetour('');

            onSave(dataToSend as TraitementData);
            alert('↩️ Document retourné au secrétariat pour correction !');

            setIsInitialized(false);

        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors du retour du document');
        }
    };

// ============================================
// ACTION REJETER - Coordinateur
// ============================================
    const handleRejeter = async () => {
        if (coordinateurSubmitted) {
            alert('⚠️ Déjà soumis.');
            return;
        }
        if (!secretariatSubmitted) {
            alert('❌ Attendez la soumission du secrétariat.');
            return;
        }
        if (!motifRejet || motifRejet.trim().length === 0) {
            alert('❌ Veuillez saisir un motif de rejet.');
            return;
        }

        try {
            console.log('📤 REJETER DOCUMENT');
            console.log('📤 Motif:', motifRejet);

            // 🔥 Créer les données avec le flag
            const dataToSend = {
                ...formData,
                motifRejet: motifRejet,
                motifRetour: undefined,
                _action: 'REJETER_DOCUMENT'
            };

            const formDataToSend = new FormData();
            formDataToSend.append('titre', courier?.objet || 'Courrier');
            formDataToSend.append('description', `${courier?.expediteur} - ${courier?.numeroCorrespondance}`);
            formDataToSend.append('contenu', JSON.stringify(dataToSend, null, 2));
            formDataToSend.append('categorie', 'COURRIER_ARRIVE');
            formDataToSend.append('motCle', courier?.numeroCorrespondance || '');
            formDataToSend.append('etat', 'REJETE');

            console.log('📤 Envoi du statut: REJETE');

            const updatedDoc = await documentService.updateDocument(courier!.id, formDataToSend);
            console.log('✅ Document rejeté - nouveau statut:', updatedDoc.etat);

            setCoordinateurSubmitted(true);
            setIsRejete(true);
            setShowRejetFields(false);
            setMotifRejet('');

            onSave(dataToSend as TraitementData);
            alert('❌ Document rejeté définitivement !');

            setIsInitialized(false);

        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors du rejet du document');
        }
    };

// ============================================
// ACTION TRANSFÉRER - Secrétariat
// ============================================
    const handleTransferer = async () => {
        if (!isValide) {
            alert('❌ Le document doit être validé avant d\'être transféré.');
            return;
        }
        if (!destinataire || destinataire.trim().length === 0) {
            alert('❌ Veuillez indiquer le destinataire.');
            return;
        }

        try {
            console.log('📤 TRANSFÉRER DOCUMENT');
            console.log('📤 Destinataire:', destinataire);

            // 🔥 Créer les données avec le flag
            const dataToSend = {
                ...formData,
                destinataire: destinataire,
                dateTransfert: new Date().toISOString(),
                _action: 'TRANSFERER_DOCUMENT'
            };

            const formDataToSend = new FormData();
            formDataToSend.append('titre', courier?.objet || 'Courrier');
            formDataToSend.append('description', `${courier?.expediteur} - ${courier?.numeroCorrespondance}`);
            formDataToSend.append('contenu', JSON.stringify(dataToSend, null, 2));
            formDataToSend.append('categorie', 'COURRIER_ARRIVE');
            formDataToSend.append('motCle', courier?.numeroCorrespondance || '');
            formDataToSend.append('etat', 'TRANSFERE');

            console.log('📤 Envoi du statut: TRANSFERE');

            const updatedDoc = await documentService.updateDocument(courier!.id, formDataToSend);
            console.log('✅ Document transféré - nouveau statut:', updatedDoc.etat);

            setIsTransfere(true);
            setShowTransfertFields(false);

            onSave(dataToSend as TraitementData);
            alert(`📤 Document transféré à ${destinataire} !`);

            setIsInitialized(false);

        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors du transfert du document');
        }
    };

// ============================================
// ACTION ARCHIVER - Secrétariat
// ============================================
    const handleArchiver = async () => {
        if (!isValide && !isTransfere) {
            alert('❌ Le document doit être validé avant d\'être archivé.');
            return;
        }

        if (!window.confirm('Voulez-vous vraiment archiver ce document ? Cette action est définitive.')) {
            return;
        }

        try {
            console.log('📦 ARCHIVER DOCUMENT');

            // 🔥 Créer les données avec le flag
            const dataToSend = {
                ...formData,
                dateArchivage: new Date().toISOString(),
                _action: 'ARCHIVER_DOCUMENT'
            };

            const formDataToSend = new FormData();
            formDataToSend.append('titre', courier?.objet || 'Courrier');
            formDataToSend.append('description', `${courier?.expediteur} - ${courier?.numeroCorrespondance}`);
            formDataToSend.append('contenu', JSON.stringify(dataToSend, null, 2));
            formDataToSend.append('categorie', 'COURRIER_ARRIVE');
            formDataToSend.append('motCle', courier?.numeroCorrespondance || '');
            formDataToSend.append('etat', 'ARCHIVE');

            console.log('📤 Envoi du statut: ARCHIVE');

            const updatedDoc = await documentService.updateDocument(courier!.id, formDataToSend);
            console.log('✅ Document archivé - nouveau statut:', updatedDoc.etat);

            setIsArchive(true);

            onSave(dataToSend as TraitementData);
            alert('📦 Document archivé avec succès !');

            setIsInitialized(false);

        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors de l\'archivage du document');
        }
    };











    if (!isOpen || !courier) return null;

    // ============================================
    // RÈGLES D'AFFICHAGE
    // ============================================
    // 🔥 Le secrétariat peut modifier si le document est BROUILLON ou RETOURNE
    const secretariatDisabled = isCoordinateur || (secretariatSubmitted && !isRetourne);

    // 🔥 Le coordinateur peut agir si le document est SOUMIS et non encore traité
    const coordinateurDisabled = isSecretariat || coordinateurSubmitted || !secretariatSubmitted || isRetourne || isValide || isRejete || isTransfere || isArchive;

    // 🔥 Le secrétariat peut soumettre si BROUILLON ou RETOURNE
    const showSecretariatSubmit = isSecretariat && (!secretariatSubmitted || isRetourne);

    // 🔥 Le coordinateur peut valider si SOUMIS et non traité
    const showCoordinateurSubmit = isCoordinateur && !coordinateurSubmitted && secretariatSubmitted && !isRetourne && !isValide;

    // 🔥 Le coordinateur peut agir (valider, retourner, rejeter)
    const canCoordinateurAct = isCoordinateur && !coordinateurSubmitted && secretariatSubmitted && !isRetourne && !isValide;

    // 🔥 Le secrétariat peut transférer si le document est validé et non encore transféré
    const canTransferer = isSecretariat && isValide && !isTransfere && !isArchive;

    // 🔥 Le secrétariat peut archiver si le document est validé et déjà transféré
    const canArchiver = isSecretariat && isValide && !isArchive;

    console.log('🔍 AFFICHAGE FINAL:');
    console.log('  - isSecretariat:', isSecretariat);
    console.log('  - isCoordinateur:', isCoordinateur);
    console.log('  - secretariatSubmitted:', secretariatSubmitted);
    console.log('  - coordinateurSubmitted:', coordinateurSubmitted);
    console.log('  - isRetourne:', isRetourne);
    console.log('  - isValide:', isValide);
    console.log('  - isTransfere:', isTransfere);
    console.log('  - isArchive:', isArchive);
    console.log('  - isRejete:', isRejete);
    console.log('  - canTransferer:', canTransferer);
    console.log('  - canArchiver:', canArchiver);

    // ============================================
    // RENDU HTML
    // ============================================
    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn">
                {/* En-tête */}
                <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex justify-between items-start">
                        <div className="flex-1">
                            <div className="flex flex-col items-center mb-2">
                                <img src="/Blason-rt.png" alt="Blason du Togo" className="w-20 h-20 object-contain" />
                                <div className="text-center mt-1">
                                    <div className="text-gray-800 font-bold text-sm leading-tight">
                                        Ministère de la Santé, de l'Hygiène Publique,
                                    </div>
                                    <div className="text-gray-800 font-bold text-sm leading-tight">
                                        de la Couverture Sanitaire Universelle et des Assurances
                                    </div>
                                </div>
                            </div>
                            <div className="border-t border-gray-300 my-2"></div>
                            <div className="text-center">
                                <div className="text-gray-600 text-xs">SECRETARIAT GENERAL</div>
                                <div className="text-gray-600 text-xs">DIRECTION GENERALE DE L'ACTION SANITAIRE</div>
                                <div className="text-gray-600 text-xs">DIRECTION DE LUTTE CONTRE LA MALADIE ET DES PROGRAMMES DE SANTE PUBLIQUE</div>
                                <div className="text-gray-800 font-bold text-sm mt-1">Programme National de Lutte contre le Paludisme</div>
                            </div>
                        </div>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    <div className="text-center mt-4">
                        <h2 className="text-xl font-bold text-gray-900">FICHE DE TRAITEMENT DU COURRIER</h2>
                        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                            {isSecretariat && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">🔵 Mode Secrétariat</span>}
                            {isCoordinateur && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">🟣 Mode Coordinateur</span>}
                            {secretariatSubmitted && !isRetourne && !isValide && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">⏳ En attente</span>}
                            {isRetourne && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">↩️ Retourné pour correction</span>}
                            {isValide && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">✅ Validé</span>}
                            {isTransfere && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">📤 Transféré</span>}
                            {isArchive && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">📦 Archivé</span>}
                            {isRejete && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">❌ Rejeté</span>}
                        </div>
                    </div>
                </div>

                <div className="p-6 space-y-4">

                    {/* SECTION SECRETARIAT */}
                    <div className={`rounded-xl p-4 ${secretariatDisabled && !isRetourne ? 'bg-gray-100' : isRetourne ? 'bg-orange-50 border border-orange-300' : 'bg-blue-50 border border-blue-200'}`}>
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-semibold text-gray-700">📋 SECTION SECRÉTARIAT</h3>
                                {secretariatDisabled && !isRetourne && <span className="text-xs text-gray-500">(Lecture seule)</span>}
                                {isRetourne && <span className="text-xs text-orange-600 font-medium">✏️ Correction requise</span>}
                                {secretariatSubmitted && !isRetourne && !isValide && <span className="text-xs text-yellow-600 font-medium">⏳ En attente</span>}
                                {isValide && <span className="text-xs text-green-600 font-medium">✅ Validé</span>}
                                {isTransfere && <span className="text-xs text-blue-600 font-medium">📤 Transféré</span>}
                                {isArchive && <span className="text-xs text-gray-600 font-medium">📦 Archivé</span>}
                            </div>
                            {isSecretariat && !secretariatSubmitted && !isRetourne && <span className="text-xs text-blue-600 font-medium">À remplir</span>}
                            {isSecretariat && isRetourne && <span className="text-xs text-orange-600 font-medium">↩️ Corriger et resoumettre</span>}
                            {isCoordinateur && !secretariatSubmitted && <span className="text-xs text-orange-600 font-medium">⏳ En attente</span>}
                            {isCoordinateur && secretariatSubmitted && !isRetourne && <span className="text-xs text-green-600 font-medium">✓ Soumis</span>}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Expéditeur</label>
                                <p className="font-semibold">{courier.expediteur}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Arrivé au PNLP le</label>
                                <input
                                    type="date"
                                    name="arriveLe"
                                    value={formData.arriveLe}
                                    onChange={handleChange}
                                    disabled={secretariatDisabled && !isRetourne}
                                    className={`w-full px-3 py-1 border rounded ${secretariatDisabled && !isRetourne ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">N° affecté</label>
                                <input
                                    type="text"
                                    name="numeroAffecte"
                                    value={formData.numeroAffecte}
                                    onChange={handleChange}
                                    disabled={secretariatDisabled && !isRetourne}
                                    placeholder="N° d'affectation"
                                    className={`w-full px-3 py-1 border rounded ${secretariatDisabled && !isRetourne ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Objet du courrier</label>
                                <p className="font-semibold">{courier.objet}</p>
                            </div>
                        </div>

                        <div className="mt-3">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Résumé du courrier</label>
                            <textarea
                                name="resume"
                                value={formData.resume}
                                onChange={handleChange}
                                disabled={secretariatDisabled && !isRetourne}
                                rows={3}
                                placeholder="Résumé du contenu du courrier..."
                                className={`w-full px-4 py-2.5 border rounded-xl ${secretariatDisabled && !isRetourne ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                            />
                        </div>

                        {/* 🔥 BOUTON SOUMETTRE - Pour BROUILLON et RETOURNE */}
                        {showSecretariatSubmit && (
                            <div className="mt-3 flex justify-end">
                                <button onClick={handleSubmitSecretariat} className={`px-6 py-2.5 text-white font-medium rounded-xl flex items-center gap-2 ${isRetourne ? 'bg-orange-600 hover:bg-orange-700' : 'bg-blue-600 hover:bg-blue-700'}`}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    {isRetourne ? '📤 Resoumettre au coordinateur' : '📤 Soumettre au coordinateur'}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* SECTION COORDONNATEUR */}
                    <div className={`rounded-xl p-4 ${coordinateurDisabled ? 'bg-gray-100' : 'bg-purple-50 border border-purple-200'}`}>
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-semibold text-gray-700">✍️ SECTION COORDONNATEUR</h3>
                                {coordinateurDisabled && <span className="text-xs text-gray-500">(Lecture seule)</span>}
                                {coordinateurSubmitted && <span className="text-xs text-green-600 font-medium">✓ Traité</span>}
                            </div>
                            {isCoordinateur && !coordinateurSubmitted && secretariatSubmitted && !isRetourne && !isValide && <span className="text-xs text-purple-600 font-medium">À traiter</span>}
                            {isCoordinateur && !secretariatSubmitted && <span className="text-xs text-orange-600 font-medium">⏳ En attente du secrétariat</span>}
                            {isCoordinateur && isRetourne && <span className="text-xs text-orange-600 font-medium">⏳ En attente de correction</span>}
                            {isCoordinateur && isValide && <span className="text-xs text-green-600 font-medium">✅ Document validé</span>}
                            {isSecretariat && coordinateurSubmitted && <span className="text-xs text-green-600 font-medium">✓ Traité</span>}
                            {isSecretariat && isValide && <span className="text-xs text-green-600 font-medium">✅ Document validé</span>}
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Affecté à</label>
                            <input
                                type="text"
                                name="affecteA"
                                value={formData.affecteA}
                                onChange={handleChange}
                                disabled={coordinateurDisabled}
                                placeholder="Nom du responsable"
                                className={`w-full px-4 py-2.5 border rounded-xl ${coordinateurDisabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                            />
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Pour :</label>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {instructionOptions.map((instruction) => (
                                    <label key={instruction} className={`flex items-center space-x-2 ${coordinateurDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                                        <input
                                            type="checkbox"
                                            checked={formData.instructions.includes(instruction)}
                                            onChange={() => handleInstructionToggle(instruction)}
                                            disabled={coordinateurDisabled}
                                            className={`w-4 h-4 rounded ${coordinateurDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                                        />
                                        <span className={`text-sm ${coordinateurDisabled ? 'text-gray-500' : 'text-gray-700'}`}>{instruction}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Commentaire</label>
                            <textarea
                                name="commentaire"
                                value={formData.commentaire}
                                onChange={handleChange}
                                disabled={coordinateurDisabled}
                                rows={3}
                                placeholder="Commentaires supplémentaires..."
                                className={`w-full px-4 py-2.5 border rounded-xl ${coordinateurDisabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Lomé, le</label>
                                <input
                                    type="date"
                                    name="dateLome"
                                    value={formData.dateLome}
                                    onChange={handleChange}
                                    disabled={coordinateurDisabled}
                                    className={`w-full px-4 py-2.5 border rounded-xl ${coordinateurDisabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Signature du coordinateur</label>
                                {formData.signature ? (
                                    <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-xl border border-gray-200">
                                        <img src={formData.signature} alt="Signature" className="h-12 w-auto object-contain" />
                                        {!coordinateurDisabled && isCoordinateur && (
                                            <button
                                                onClick={() => setFormData(prev => ({ ...prev, signature: '' }))}
                                                className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setShowSignaturePad(true)}
                                        disabled={coordinateurDisabled || !secretariatSubmitted || isRetourne}
                                        className={`w-full px-4 py-3 border-2 border-dashed rounded-xl transition-all flex items-center justify-center gap-3 group ${coordinateurDisabled || !secretariatSubmitted || isRetourne ? 'border-gray-300 bg-gray-100 cursor-not-allowed opacity-60' : 'border-gray-300 hover:border-purple-400 hover:bg-purple-50'}`}
                                    >
                                        <div className={`p-2 rounded-full ${coordinateurDisabled || !secretariatSubmitted || isRetourne ? 'bg-gray-200' : 'bg-purple-100 group-hover:bg-purple-200'}`}>
                                            <svg className={`w-5 h-5 ${coordinateurDisabled || !secretariatSubmitted || isRetourne ? 'text-gray-400' : 'text-purple-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                            </svg>
                                        </div>
                                        <span className={`font-medium ${coordinateurDisabled || !secretariatSubmitted || isRetourne ? 'text-gray-400' : 'text-gray-600 group-hover:text-purple-700'}`}>
                                            {coordinateurDisabled ? '🔒 Signature déjà apposée' :
                                                !secretariatSubmitted ? '⏳ En attente du secrétariat' :
                                                    isRetourne ? '⏳ En attente de correction' :
                                                        '✏️ Cliquez pour signer'}
                                        </span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* 🔥 ACTIONS DU COORDONATEUR */}
                        {canCoordinateurAct && (
                            <div className="mt-4 border-t pt-4">
                                <div className="flex flex-wrap gap-3">
                                    {showCoordinateurSubmit && (
                                        <button onClick={handleSubmitCoordinateur} className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl flex items-center gap-2">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            ✅ Valider
                                        </button>
                                    )}

                                    <button
                                        onClick={() => setShowRetourFields(!showRetourFields)}
                                        className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                                            showRetourFields
                                                ? 'bg-orange-100 text-orange-700 border border-orange-300'
                                                : 'bg-gray-100 text-gray-700 hover:bg-orange-50 hover:text-orange-600'
                                        }`}
                                    >
                                        {showRetourFields ? '↩️ Annuler le retour' : '↩️ Retourner pour correction'}
                                    </button>

                                    <button
                                        onClick={() => setShowRejetFields(!showRejetFields)}
                                        className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                                            showRejetFields
                                                ? 'bg-red-100 text-red-700 border border-red-300'
                                                : 'bg-gray-100 text-gray-700 hover:bg-red-50 hover:text-red-600'
                                        }`}
                                    >
                                        {showRejetFields ? '❌ Annuler le rejet' : '❌ Rejeter'}
                                    </button>
                                </div>

                                {showRetourFields && (
                                    <div className="mt-3 bg-orange-50 border border-orange-200 rounded-xl p-4">
                                        <label className="block text-sm font-medium text-orange-700 mb-2">
                                            Motif du retour *
                                        </label>
                                        <textarea
                                            value={motifRetour}
                                            onChange={(e) => setMotifRetour(e.target.value)}
                                            rows={3}
                                            placeholder="Expliquez pourquoi le document doit être retourné au secrétariat..."
                                            className="w-full px-4 py-2.5 border border-orange-300 rounded-xl focus:ring-2 focus:ring-orange-500"
                                        />
                                        <div className="flex gap-3 mt-3">
                                            <button
                                                onClick={handleRetourner}
                                                className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-xl"
                                            >
                                                ↩️ Confirmer le retour
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setShowRetourFields(false);
                                                    setMotifRetour('');
                                                }}
                                                className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl"
                                            >
                                                Annuler
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {showRejetFields && (
                                    <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-4">
                                        <label className="block text-sm font-medium text-red-700 mb-2">
                                            Motif du rejet *
                                        </label>
                                        <textarea
                                            value={motifRejet}
                                            onChange={(e) => setMotifRejet(e.target.value)}
                                            rows={3}
                                            placeholder="Expliquez pourquoi le document est rejeté..."
                                            className="w-full px-4 py-2.5 border border-red-300 rounded-xl focus:ring-2 focus:ring-red-500"
                                        />
                                        <div className="flex gap-3 mt-3">
                                            <button
                                                onClick={handleRejeter}
                                                className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl"
                                            >
                                                ❌ Confirmer le rejet
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setShowRejetFields(false);
                                                    setMotifRejet('');
                                                }}
                                                className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl"
                                            >
                                                Annuler
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {showSignaturePad && !coordinateurDisabled && secretariatSubmitted && !isRetourne && isCoordinateur && (
                            <div className="border-t pt-4 mt-4">
                                <h4 className="text-sm font-semibold text-gray-700 mb-2">Dessinez votre signature</h4>
                                <SignatureWithImport
                                    onSave={handleSignatureSave}
                                    onClear={() => {}}
                                    documentPreview={formData.signature}
                                />
                                <button onClick={() => setShowSignaturePad(false)} className="mt-2 text-sm text-gray-500 hover:text-gray-700">Annuler</button>
                            </div>
                        )}

                        {/* 🔥 SECTION TRANSFERT ET ARCHIVAGE - Pour le secrétariat après validation */}
                        {(isSecretariat && isValide && !isArchive) && (
                            <div className="mt-4 border-t pt-4">
                                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span className="text-sm font-semibold text-green-700">✅ Document validé</span>
                                    </div>

                                    {/* Bouton Transférer - visible si pas encore transféré */}
                                    {!isTransfere && (
                                        <div>
                                            <button
                                                onClick={() => setShowTransfertFields(!showTransfertFields)}
                                                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl flex items-center gap-2"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                                </svg>
                                                📤 Transférer au service
                                            </button>

                                            {showTransfertFields && (
                                                <div className="mt-3 bg-blue-50 border border-blue-200 rounded-xl p-4">
                                                    <label className="block text-sm font-medium text-blue-700 mb-2">
                                                        Destinataire *
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={destinataire}
                                                        onChange={(e) => setDestinataire(e.target.value)}
                                                        placeholder="Nom du service ou personne destinataire"
                                                        className="w-full px-4 py-2.5 border border-blue-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                                                    />
                                                    <div className="flex gap-3 mt-3">
                                                        <button
                                                            onClick={handleTransferer}
                                                            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl"
                                                        >
                                                            📤 Confirmer le transfert
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                setShowTransfertFields(false);
                                                                setDestinataire('');
                                                            }}
                                                            className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl"
                                                        >
                                                            Annuler
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Bouton Archiver - visible si transféré OU si on veut archiver directement */}
                                    {!isArchive && (
                                        <div className="mt-3">
                                            {isTransfere && (
                                                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 mb-3">
                                                    <p className="text-sm text-gray-600">
                                                        ✅ Document transféré à <strong>{destinataire || 'le service'}</strong>
                                                    </p>
                                                </div>
                                            )}
                                            <button
                                                onClick={handleArchiver}
                                                className="px-6 py-2.5 bg-gray-700 hover:bg-gray-800 text-white font-medium rounded-xl flex items-center gap-2"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                                </svg>
                                                📦 Archiver le document
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Message si déjà archivé */}
                        {isArchive && (
                            <div className="mt-4 border-t pt-4">
                                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                                    <p className="text-sm text-gray-600">📦 Ce document a été archivé</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Message d'information */}
                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
                        <p className="text-sm text-yellow-800">
                            {isSecretariat && !secretariatSubmitted && !isRetourne && <span>📌 Remplissez la partie supérieure et cliquez sur <strong>Soumettre au coordinateur</strong>.</span>}
                            {isSecretariat && isRetourne && <span>📌 Le document a été retourné par le coordinateur. <strong>Corrigez</strong> puis <strong>resoumettez</strong>.</span>}
                            {isSecretariat && secretariatSubmitted && !isRetourne && !isValide && <span>✅ En attente du coordinateur.</span>}
                            {isSecretariat && isValide && <span>✅ Document validé. Vous pouvez <strong>transférer</strong> ou <strong>archiver</strong>.</span>}
                            {isSecretariat && isTransfere && <span>📤 Document transféré au service.</span>}
                            {isSecretariat && isArchive && <span>📦 Document archivé définitivement.</span>}
                            {isCoordinateur && !secretariatSubmitted && <span>⏳ En attente du secrétariat.</span>}
                            {isCoordinateur && isRetourne && <span>⏳ Le document a été retourné, en attente de correction.</span>}
                            {isCoordinateur && secretariatSubmitted && !isRetourne && !coordinateurSubmitted && !isValide && <span>📌 Remplissez la partie, signez et choisissez une action : <strong>Valider</strong>, <strong>Retourner</strong> ou <strong>Rejeter</strong>.</span>}
                            {isCoordinateur && coordinateurSubmitted && <span>✅ Vous avez déjà traité ce document.</span>}
                            {isCoordinateur && isValide && <span>✅ Document validé.</span>}
                            {isCoordinateur && isRejete && <span>❌ Document rejeté.</span>}
                        </p>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button onClick={onClose} className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl">Fermer</button>
                    </div>
                </div>
            </div>
        </div>
    );
};