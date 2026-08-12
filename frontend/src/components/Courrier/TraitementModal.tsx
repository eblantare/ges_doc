// frontend/src/components/Courrier/TraitementModal.tsx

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
    // DÉTECTION DES RÔLES - VERSION GÉNÉRIQUE
    // ============================================
    let isSecretariat = false;
    let isCoordinateur = false;
    let isAdmin = false;

    console.log('🔍 TraitementModal - Rôles bruts:', userRoles);

    const isSecretaryRole = (roleStr: string): boolean => {
        const roleUpper = roleStr.toUpperCase().trim();
        const secretaryPatterns = ['SECR', 'SECRET', 'SECRETARIAT', 'SECRETARY', 'SP', 'SR', 'SER', 'S'];
        for (const pattern of secretaryPatterns) {
            if (roleUpper === pattern || roleUpper === 'ROLE_' + pattern || roleUpper.includes(pattern)) {
                return true;
            }
        }
        return false;
    };

    const isCoordinatorRole = (roleStr: string): boolean => {
        const roleUpper = roleStr.toUpperCase().trim();
        const coordinatorPatterns = ['COORD', 'COORDINATEUR', 'COORDONATEUR', 'COORDONNATEUR', 'COORD'];
        for (const pattern of coordinatorPatterns) {
            if (roleUpper === pattern || roleUpper === 'ROLE_' + pattern || roleUpper.includes(pattern)) {
                return true;
            }
        }
        return false;
    };

    const isAdminRole = (roleStr: string): boolean => {
        const roleUpper = roleStr.toUpperCase().trim();
        return roleUpper === 'ADMIN' || roleUpper === 'ROLE_ADMIN' || roleUpper.includes('ADMIN');
    };

    userRoles.forEach(role => {
        if (role) {
            const roleStr = String(role).toUpperCase().trim();
            console.log('🔍 TraitementModal - Rôle détecté:', roleStr);

            if (isAdminRole(roleStr)) {
                isAdmin = true;
                isSecretariat = true;
                isCoordinateur = true;
            }

            if (isSecretaryRole(roleStr)) {
                isSecretariat = true;
                console.log('✅ Rôle SECRÉTARIAT détecté via pattern!');
            }

            if (isCoordinatorRole(roleStr)) {
                isCoordinateur = true;
            }
        }
    });

    if (!isSecretariat && !isCoordinateur && !isAdmin && user) {
        const userAny = user as { role?: string };
        if (userAny.role) {
            const roleStr = String(userAny.role).toUpperCase().trim();
            console.log('🔍 Rôle via user.role:', roleStr);

            if (isAdminRole(roleStr)) {
                isAdmin = true;
                isSecretariat = true;
                isCoordinateur = true;
            }
            if (isSecretaryRole(roleStr)) {
                isSecretariat = true;
            }
            if (isCoordinatorRole(roleStr)) {
                isCoordinateur = true;
            }
        }
    }

    if (user) {
        const allRoles = user.roles || [];
        const roleNames = allRoles.map((r: any) => String(r).toUpperCase());
        console.log('🔍 Tous les noms de rôles:', roleNames);

        if (roleNames.some(r => isAdminRole(r))) {
            isAdmin = true;
            isSecretariat = true;
            isCoordinateur = true;
        }

        if (roleNames.some(r => isSecretaryRole(r))) {
            isSecretariat = true;
        }

        if (roleNames.some(r => isCoordinatorRole(r))) {
            isCoordinateur = true;
        }
    }

    if (isAdmin) {
        isSecretariat = true;
        isCoordinateur = true;
    }

    console.log('👤 RÔLES DÉTECTÉS DANS TraitementModal:', { isSecretariat, isCoordinateur, isAdmin });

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

    const [showRetourFields, setShowRetourFields] = useState(false);
    const [motifRetour, setMotifRetour] = useState('');
    const [showRejetFields, setShowRejetFields] = useState(false);
    const [motifRejet, setMotifRejet] = useState('');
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
    // 🔥 RÉINITIALISATION DU FORMULAIRE À L'OUVERTURE
    // ============================================
    useEffect(() => {
        if (!isOpen || !courier) return;

        console.log('🔄 Réinitialisation du formulaire pour le courrier:', courier.id);

        // Réinitialiser toutes les données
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
        setMotifRetour('');
        setMotifRejet('');
        setDestinataire('');
        setShowRetourFields(false);
        setShowRejetFields(false);
        setShowTransfertFields(false);
        setIsInitialized(false);
        setSecretariatSubmitted(false);
        setCoordinateurSubmitted(false);
        setIsRetourne(false);
        setIsValide(false);
        setIsTransfere(false);
        setIsArchive(false);
        setIsRejete(false);
        setShowSignaturePad(false);
    }, [isOpen, courier]);

    // ============================================
    // CHARGEMENT DES DONNÉES
    // ============================================
    useEffect(() => {
        if (!isOpen || !courier) return;
        if (isInitialized) return;

        const loadData = async () => {
            try {
                console.log('📋 CHARGEMENT DES DONNÉES pour le courrier:', courier.id);
                const doc = await documentService.getDocumentById(courier.id);
                console.log('📋 Document chargé - statut:', doc.etat);

                let traitementData: TraitementData | null = null;
                if (doc.contenu) {
                    try {
                        console.log('📋 Contenu brut:', doc.contenu);

                        let parsed: any = null;
                        const trimmedContent = doc.contenu.trim();

                        if (trimmedContent.startsWith('{') || trimmedContent.startsWith('[')) {
                            parsed = JSON.parse(doc.contenu);
                            console.log('📋 Contenu parsé en JSON:', parsed);

                            if (parsed && typeof parsed === 'object') {
                                if (parsed.contenu && typeof parsed.contenu === 'string') {
                                    try {
                                        const nestedParsed = JSON.parse(parsed.contenu);
                                        traitementData = { ...parsed, ...nestedParsed } as TraitementData;
                                        console.log('📋 Contenu imbriqué parsé:', traitementData);
                                    } catch {
                                        traitementData = parsed as TraitementData;
                                    }
                                } else {
                                    traitementData = parsed as TraitementData;
                                }
                            }
                        } else if (trimmedContent.startsWith('<')) {
                            const parser = new DOMParser();
                            const htmlDoc = parser.parseFromString(doc.contenu, 'text/html');
                            const paragraphs = htmlDoc.querySelectorAll('p');
                            const data: Record<string, string> = {};
                            paragraphs.forEach(p => {
                                const text = p.textContent || '';
                                if (text.includes('Expéditeur:')) {
                                    data.expediteur = text.replace('Expéditeur:', '').trim();
                                } else if (text.includes('N° correspondance:')) {
                                    data.numeroCorrespondance = text.replace('N° correspondance:', '').trim();
                                } else if (text.includes('Objet:')) {
                                    data.objet = text.replace('Objet:', '').trim();
                                } else if (text.includes('Service:')) {
                                    data.serviceDestinataire = text.replace('Service:', '').trim();
                                }
                            });
                            traitementData = {
                                arriveLe: data.arriveLe || '',
                                numeroAffecte: data.numeroAffecte || '',
                                resume: data.resume || '',
                                affecteA: data.affecteA || '',
                                instructions: [],
                                commentaire: data.commentaire || '',
                                dateLome: data.dateLome || '',
                                signature: data.signature || ''
                            } as TraitementData;
                        }

                        if (traitementData && (traitementData.arriveLe || traitementData.numeroAffecte || traitementData.resume || traitementData.affecteA || traitementData.signature)) {
                            console.log('📋 Traitement trouvé:', traitementData);
                            setFormData(prev => ({
                                ...prev,
                                arriveLe: traitementData!.arriveLe || prev.arriveLe,
                                numeroAffecte: traitementData!.numeroAffecte || prev.numeroAffecte,
                                resume: traitementData!.resume || prev.resume,
                                affecteA: traitementData!.affecteA || prev.affecteA,
                                instructions: traitementData!.instructions || prev.instructions || [],
                                commentaire: traitementData!.commentaire || prev.commentaire,
                                dateLome: traitementData!.dateLome || prev.dateLome,
                                signature: traitementData!.signature || prev.signature
                            }));

                            if (traitementData.motifRetour) setMotifRetour(traitementData.motifRetour);
                            if (traitementData.motifRejet) setMotifRejet(traitementData.motifRejet);
                            if (traitementData.destinataire) setDestinataire(traitementData.destinataire);
                        } else {
                            console.log('📋 Aucun traitement trouvé dans le contenu');
                        }
                    } catch (e) {
                        console.error('📋 Erreur parsing contenu:', e);
                        console.log('📋 Contenu non parsable');
                    }
                }

                const statut = doc.etat?.toUpperCase() || 'BROUILLON';

                const isSoumis = statut === 'SOUMIS' || statut === 'EN_ATTENTE';
                const isValideStatut = statut === 'VALIDE';
                const isRetourneStatut = statut === 'RETOURNE';
                const isRejeteStatut = statut === 'REJETE';
                const isTransfereStatut = statut === 'TRANSFERE';
                const isArchiveStatut = statut === 'ARCHIVE';

                const hasSecretariatSubmitted = isSoumis || isValideStatut || isRetourneStatut || isRejeteStatut;
                const hasCoordinateurSubmitted = isValideStatut || isRejeteStatut;

                if (!traitementData) {
                    setFormData(prev => ({
                        ...prev,
                        arriveLe: prev.arriveLe || courier.dateArrivee || new Date().toISOString().split('T')[0],
                        numeroAffecte: prev.numeroAffecte || '',
                        resume: prev.resume || '',
                        affecteA: prev.affecteA || '',
                        instructions: prev.instructions || [],
                        commentaire: prev.commentaire || '',
                        dateLome: prev.dateLome || new Date().toISOString().split('T')[0],
                        signature: prev.signature || ''
                    }));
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

    useEffect(() => {
        if (!isOpen) {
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

        const canSecretariatModify = (isSecretariat || isAdmin) && (!secretariatSubmitted || isRetourne);

        if (secretariatFields.includes(name) && !canSecretariatModify) return;
        if (coordinateurFields.includes(name) && !isCoordinateur && !isAdmin) return;
        if (coordinateurFields.includes(name) && coordinateurSubmitted) return;

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleInstructionToggle = (instruction: string) => {
        if (!isCoordinateur && !isAdmin) return;
        if (coordinateurSubmitted) return;
        setFormData(prev => ({
            ...prev,
            instructions: prev.instructions.includes(instruction)
                ? prev.instructions.filter(i => i !== instruction)
                : [...prev.instructions, instruction]
        }));
    };

    const handleSignatureSave = (data: string) => {
        if (!isCoordinateur && !isAdmin) return;
        if (coordinateurSubmitted) return;
        console.log('✏️ Signature sauvegardée');
        setFormData(prev => ({ ...prev, signature: data }));
        setShowSignaturePad(false);
    };

    // ============================================
    // FONCTION UTILITAIRE POUR ENVOYER LES DONNÉES
    // ============================================
    const buildAndSendUpdate = async (etat: string, dataToSend: any): Promise<void> => {
        const jsonData = {
            titre: courier?.objet || 'Courrier',
            description: `${courier?.expediteur} - ${courier?.numeroCorrespondance}`,
            contenu: JSON.stringify(dataToSend, null, 2),
            categorie: 'COURRIER_ARRIVE',
            motCle: courier?.numeroCorrespondance || '',
            etat: etat
        };

        const formDataToSend = new FormData();
        formDataToSend.append('data', JSON.stringify(jsonData));

        console.log('📤 Envoi du statut:', etat);
        console.log('📤 JSON envoyé:', JSON.stringify(jsonData, null, 2));

        await documentService.updateDocument(courier!.id, formDataToSend);
        console.log('✅ Document mis à jour - statut:', etat);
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

            const dataToSend = {
                ...formData,
                _action: 'SOUMISSION_SECRETARIAT'
            };

            const jsonData = {
                titre: courier?.objet || 'Courrier',
                description: `${courier?.expediteur} - ${courier?.numeroCorrespondance}`,
                contenu: JSON.stringify(dataToSend, null, 2),
                categorie: 'COURRIER_ARRIVE',
                motCle: courier?.numeroCorrespondance || '',
                etat: 'SOUMIS'
            };

            const formDataToSend = new FormData();
            formDataToSend.append('data', JSON.stringify(jsonData));

            console.log('📤 Envoi du statut: SOUMIS');
            console.log('📤 JSON envoyé:', JSON.stringify(jsonData, null, 2));

            await documentService.updateDocument(courier!.id, formDataToSend);

            setSecretariatSubmitted(true);
            setIsRetourne(false);

            onSave(dataToSend as TraitementData);

            alert(isRetourne ? '✅ Document corrigé et resoumis au coordinateur !' : '✅ Secrétariat soumis ! Statut: SOUMIS');

            onClose();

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
            const dataToSend = {
                ...formData,
                motifRetour: undefined,
                motifRejet: undefined,
                _action: 'VALIDATION_COORDONATEUR'
            };

            await buildAndSendUpdate('VALIDE', dataToSend);

            setCoordinateurSubmitted(true);
            setIsValide(true);
            onSave(dataToSend as TraitementData);
            alert('✅ Document validé ! Statut: VALIDE');

            onClose();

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
            const dataToSend = {
                ...formData,
                motifRetour: motifRetour,
                motifRejet: undefined,
                _action: 'RETOURNER_DOCUMENT'
            };

            await buildAndSendUpdate('RETOURNE', dataToSend);

            setSecretariatSubmitted(false);
            setCoordinateurSubmitted(false);
            setIsRetourne(true);
            setShowRetourFields(false);
            setMotifRetour('');

            onSave(dataToSend as TraitementData);
            alert('↩️ Document retourné au secrétariat pour correction !');

            onClose();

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
            const dataToSend = {
                ...formData,
                motifRejet: motifRejet,
                motifRetour: undefined,
                _action: 'REJETER_DOCUMENT'
            };

            await buildAndSendUpdate('REJETE', dataToSend);

            setCoordinateurSubmitted(true);
            setIsRejete(true);
            setShowRejetFields(false);
            setMotifRejet('');

            onSave(dataToSend as TraitementData);
            alert('❌ Document rejeté définitivement !');

            onClose();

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
            const dataToSend = {
                ...formData,
                destinataire: destinataire,
                dateTransfert: new Date().toISOString(),
                _action: 'TRANSFERER_DOCUMENT'
            };

            await buildAndSendUpdate('TRANSFERE', dataToSend);

            setIsTransfere(true);
            setShowTransfertFields(false);

            onSave(dataToSend as TraitementData);
            alert(`📤 Document transféré à ${destinataire} !`);

            onClose();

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
            const dataToSend = {
                ...formData,
                dateArchivage: new Date().toISOString(),
                _action: 'ARCHIVER_DOCUMENT'
            };

            await buildAndSendUpdate('ARCHIVE', dataToSend);

            setIsArchive(true);

            onSave(dataToSend as TraitementData);
            alert('📦 Document archivé avec succès !');

            onClose();

        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors de l\'archivage du document');
        }
    };

    if (!isOpen || !courier) return null;

    // ============================================
    // RÈGLES D'AFFICHAGE
    // ============================================
    const secretariatDisabled = (!isSecretariat && !isAdmin) || (secretariatSubmitted && !isRetourne);
    const coordinateurDisabled = (!isCoordinateur && !isAdmin) || coordinateurSubmitted || !secretariatSubmitted || isRetourne || isValide || isRejete || isTransfere || isArchive;
    const showSecretariatSubmit = (isSecretariat || isAdmin) && (!secretariatSubmitted || isRetourne);
    const showCoordinateurSubmit = (isCoordinateur || isAdmin) && !coordinateurSubmitted && secretariatSubmitted && !isRetourne && !isValide;
    const canCoordinateurAct = (isCoordinateur || isAdmin) && !coordinateurSubmitted && secretariatSubmitted && !isRetourne && !isValide;
    const canTransferer = (isSecretariat || isAdmin) && isValide && !isTransfere && !isArchive;
    const canArchiver = (isSecretariat || isAdmin) && isValide && !isArchive;

    console.log('🔍 AFFICHAGE FINAL (TraitementModal):');
    console.log('  - isSecretariat:', isSecretariat);
    console.log('  - isCoordinateur:', isCoordinateur);
    console.log('  - isAdmin:', isAdmin);
    console.log('  - secretariatSubmitted:', secretariatSubmitted);
    console.log('  - coordinateurSubmitted:', coordinateurSubmitted);
    console.log('  - isRetourne:', isRetourne);
    console.log('  - isValide:', isValide);
    console.log('  - isTransfere:', isTransfere);
    console.log('  - isArchive:', isArchive);
    console.log('  - isRejete:', isRejete);
    console.log('  - showSecretariatSubmit:', showSecretariatSubmit);
    console.log('  - showCoordinateurSubmit:', showCoordinateurSubmit);
    console.log('  - canCoordinateurAct:', canCoordinateurAct);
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
                            {isAdmin && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">👑 Mode Administrateur</span>}
                            {isSecretariat && !isAdmin && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">🔵 Mode Secrétariat</span>}
                            {isCoordinateur && !isAdmin && <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">🟣 Mode Coordinateur</span>}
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
                                {isAdmin && <span className="text-xs text-red-600 font-medium">👑 Accès ADMIN</span>}
                                {secretariatDisabled && !isRetourne && !isAdmin && <span className="text-xs text-gray-500">(Lecture seule)</span>}
                                {isRetourne && <span className="text-xs text-orange-600 font-medium">✏️ Correction requise</span>}
                                {secretariatSubmitted && !isRetourne && !isValide && <span className="text-xs text-yellow-600 font-medium">⏳ En attente</span>}
                                {isValide && <span className="text-xs text-green-600 font-medium">✅ Validé</span>}
                                {isTransfere && <span className="text-xs text-blue-600 font-medium">📤 Transféré</span>}
                                {isArchive && <span className="text-xs text-gray-600 font-medium">📦 Archivé</span>}
                            </div>
                            {(isSecretariat || isAdmin) && !secretariatSubmitted && !isRetourne && <span className="text-xs text-blue-600 font-medium">À remplir</span>}
                            {(isSecretariat || isAdmin) && isRetourne && <span className="text-xs text-orange-600 font-medium">↩️ Corriger et resoumettre</span>}
                            {isCoordinateur && !isAdmin && !secretariatSubmitted && <span className="text-xs text-orange-600 font-medium">⏳ En attente</span>}
                            {isCoordinateur && !isAdmin && secretariatSubmitted && !isRetourne && <span className="text-xs text-green-600 font-medium">✓ Soumis</span>}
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
                                    disabled={secretariatDisabled && !isRetourne && !isAdmin}
                                    className={`w-full px-3 py-1 border rounded ${secretariatDisabled && !isRetourne && !isAdmin ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">N° affecté</label>
                                <input
                                    type="text"
                                    name="numeroAffecte"
                                    value={formData.numeroAffecte}
                                    onChange={handleChange}
                                    disabled={secretariatDisabled && !isRetourne && !isAdmin}
                                    placeholder="N° d'affectation"
                                    className={`w-full px-3 py-1 border rounded ${secretariatDisabled && !isRetourne && !isAdmin ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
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
                                disabled={secretariatDisabled && !isRetourne && !isAdmin}
                                rows={3}
                                placeholder="Résumé du contenu du courrier..."
                                className={`w-full px-4 py-2.5 border rounded-xl ${secretariatDisabled && !isRetourne && !isAdmin ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                            />
                        </div>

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
                    <div className={`rounded-xl p-4 ${coordinateurDisabled && !isAdmin ? 'bg-gray-100' : 'bg-purple-50 border border-purple-200'}`}>
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-semibold text-gray-700">✍️ SECTION COORDONNATEUR</h3>
                                {isAdmin && <span className="text-xs text-red-600 font-medium">👑 Accès ADMIN</span>}
                                {coordinateurDisabled && !isAdmin && <span className="text-xs text-gray-500">(Lecture seule)</span>}
                                {coordinateurSubmitted && <span className="text-xs text-green-600 font-medium">✓ Traité</span>}
                            </div>
                            {(isCoordinateur || isAdmin) && !coordinateurSubmitted && secretariatSubmitted && !isRetourne && !isValide && <span className="text-xs text-purple-600 font-medium">À traiter</span>}
                            {(isCoordinateur || isAdmin) && !secretariatSubmitted && <span className="text-xs text-orange-600 font-medium">⏳ En attente du secrétariat</span>}
                            {(isCoordinateur || isAdmin) && isRetourne && <span className="text-xs text-orange-600 font-medium">⏳ En attente de correction</span>}
                            {(isCoordinateur || isAdmin) && isValide && <span className="text-xs text-green-600 font-medium">✅ Document validé</span>}
                            {isSecretariat && !isAdmin && coordinateurSubmitted && <span className="text-xs text-green-600 font-medium">✓ Traité</span>}
                            {isSecretariat && !isAdmin && isValide && <span className="text-xs text-green-600 font-medium">✅ Document validé</span>}
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Affecté à</label>
                            <input
                                type="text"
                                name="affecteA"
                                value={formData.affecteA}
                                onChange={handleChange}
                                disabled={coordinateurDisabled && !isAdmin}
                                placeholder="Nom du responsable"
                                className={`w-full px-4 py-2.5 border rounded-xl ${coordinateurDisabled && !isAdmin ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                            />
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Pour :</label>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {instructionOptions.map((instruction) => (
                                    <label key={instruction} className={`flex items-center space-x-2 ${coordinateurDisabled && !isAdmin ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                                        <input
                                            type="checkbox"
                                            checked={formData.instructions.includes(instruction)}
                                            onChange={() => handleInstructionToggle(instruction)}
                                            disabled={coordinateurDisabled && !isAdmin}
                                            className={`w-4 h-4 rounded ${coordinateurDisabled && !isAdmin ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                                        />
                                        <span className={`text-sm ${coordinateurDisabled && !isAdmin ? 'text-gray-500' : 'text-gray-700'}`}>{instruction}</span>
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
                                disabled={coordinateurDisabled && !isAdmin}
                                rows={3}
                                placeholder="Commentaires supplémentaires..."
                                className={`w-full px-4 py-2.5 border rounded-xl ${coordinateurDisabled && !isAdmin ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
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
                                    disabled={coordinateurDisabled && !isAdmin}
                                    className={`w-full px-4 py-2.5 border rounded-xl ${coordinateurDisabled && !isAdmin ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Signature du coordinateur</label>
                                {formData.signature ? (
                                    <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-xl border border-gray-200">
                                        <img src={formData.signature} alt="Signature" className="h-12 w-auto object-contain" />
                                        {!coordinateurDisabled && (isCoordinateur || isAdmin) && (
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

                        {showSignaturePad && !coordinateurDisabled && secretariatSubmitted && !isRetourne && (isCoordinateur || isAdmin) && (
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

                        {(isSecretariat || isAdmin) && isValide && !isArchive && (
                            <div className="mt-4 border-t pt-4">
                                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span className="text-sm font-semibold text-green-700">✅ Document validé</span>
                                    </div>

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
                            {isAdmin && <span>👑 Vous êtes en mode Administrateur - Vous avez tous les droits.</span>}
                            {!isAdmin && isSecretariat && !secretariatSubmitted && !isRetourne && <span>📌 Remplissez la partie supérieure et cliquez sur <strong>Soumettre au coordinateur</strong>.</span>}
                            {!isAdmin && isSecretariat && isRetourne && <span>📌 Le document a été retourné par le coordinateur. <strong>Corrigez</strong> puis <strong>resoumettez</strong>.</span>}
                            {!isAdmin && isSecretariat && secretariatSubmitted && !isRetourne && !isValide && <span>✅ En attente du coordinateur.</span>}
                            {!isAdmin && isSecretariat && isValide && <span>✅ Document validé. Vous pouvez <strong>transférer</strong> ou <strong>archiver</strong>.</span>}
                            {!isAdmin && isSecretariat && isTransfere && <span>📤 Document transféré au service.</span>}
                            {!isAdmin && isSecretariat && isArchive && <span>📦 Document archivé définitivement.</span>}
                            {!isAdmin && isCoordinateur && !secretariatSubmitted && <span>⏳ En attente du secrétariat.</span>}
                            {!isAdmin && isCoordinateur && isRetourne && <span>⏳ Le document a été retourné, en attente de correction.</span>}
                            {!isAdmin && isCoordinateur && secretariatSubmitted && !isRetourne && !coordinateurSubmitted && !isValide && <span>📌 Remplissez la partie, signez et choisissez une action : <strong>Valider</strong>, <strong>Retourner</strong> ou <strong>Rejeter</strong>.</span>}
                            {!isAdmin && isCoordinateur && coordinateurSubmitted && <span>✅ Vous avez déjà traité ce document.</span>}
                            {!isAdmin && isCoordinateur && isValide && <span>✅ Document validé.</span>}
                            {!isAdmin && isCoordinateur && isRejete && <span>❌ Document rejeté.</span>}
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