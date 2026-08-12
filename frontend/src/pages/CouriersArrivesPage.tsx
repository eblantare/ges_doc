// frontend/src/pages/CouriersArrivesPage.tsx

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { documentService, Document } from '@services/document.service';
import Pagination from '@components/Table/Pagination';
import DocumentDetailModal from '@components/Modal/DocumentDetailModal';
import DocumentEditModal from '@components/Modal/DocumentEditModal';
import { TraitementModal } from '@components/Courrier/TraitementModal';
import { CourierModal } from '@components/Courrier/CourierModal';
import { CourierArrive, CourierArriveWithTraitement, CourierFormData, TraitementData, CourierStatut } from '@components/Courrier/types';
import api from '@services/api.ts';

export default function CouriersArrivesPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();

    const DocumentDetailModalWrapper = DocumentDetailModal as React.FC<{
        isOpen: boolean;
        onClose: () => void;
        document: Document | null;
        onUpdate?: () => void;
        isSecretariat?: boolean;
    }>;

    // ============================================
    // DÉTECTION DES RÔLES — VERSION GÉNÉRIQUE
    // ============================================
    const { isSecretariat, isCoordinateur, isAdmin } = useMemo(() => {
        let secr = false;
        let coord = false;
        let admin = false;

        const userRoles = user?.roles || [];
        console.log('🔍 CouriersArrivesPage - Rôles bruts:', userRoles);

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
            const coordinatorPatterns = ['COORD', 'COORDINATEUR', 'COORDONATEUR', 'COORDONNATEUR', 'COORDO', 'COOR', 'COO', 'CO'];
            for (const pattern of coordinatorPatterns) {
                if (roleUpper === pattern || roleUpper === 'ROLE_' + pattern || roleUpper.startsWith(pattern) ||
                    (roleUpper.length >= pattern.length && roleUpper.substring(0, pattern.length) === pattern)) {
                    return true;
                }
            }
            if (roleUpper.includes('COORD')) {
                return true;
            }
            return false;
        };

        const isAdminRole = (roleStr: string): boolean => {
            const roleUpper = roleStr.toUpperCase().trim();
            return roleUpper === 'ADMIN' || roleUpper === 'ROLE_ADMIN' || roleUpper.includes('ADMIN');
        };

        userRoles.forEach(role => {
            if (!role) return;
            const roleStr = String(role).toUpperCase().trim();
            console.log('🔍 Rôle détecté:', roleStr);

            if (isAdminRole(roleStr)) {
                admin = true;
            }
            if (isSecretaryRole(roleStr)) {
                secr = true;
                console.log('✅ Rôle SECRÉTARIAT détecté!');
            }
            if (isCoordinatorRole(roleStr)) {
                coord = true;
                console.log('✅ Rôle COORDINATEUR détecté!');
            }
        });

        if (!secr && !coord && user) {
            const userAny = user as { role?: string };
            if (userAny.role) {
                const roleStr = String(userAny.role).toUpperCase().trim();
                console.log('🔍 Rôle via user.role:', roleStr);
                if (isAdminRole(roleStr)) admin = true;
                if (isSecretaryRole(roleStr)) secr = true;
                if (isCoordinatorRole(roleStr)) coord = true;
            }
        }

        if (admin) { secr = true; coord = true; }

        console.log('👤 RÔLES FINAUX CouriersArrivesPage:', { secr, coord, admin });

        return { isSecretariat: secr, isCoordinateur: coord, isAdmin: admin };
    }, [user]);

    // ============================================
    // ÉTATS
    // ============================================
    const [couriers, setCouriers] = useState<CourierArrive[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [showTraitementModal, setShowTraitementModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingCourier, setEditingCourier] = useState<CourierArrive | null>(null);
    const [selectedCourier, setSelectedCourier] = useState<CourierArrive | null>(null);
    const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // Filtres
    const [searchExpediteur, setSearchExpediteur] = useState('');
    const [searchObjet, setSearchObjet] = useState('');
    const [searchStatut, setSearchStatut] = useState('');
    const [searchMois, setSearchMois] = useState('');
    const [searchAnnee, setSearchAnnee] = useState('');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // ============================================
    // CHARGEMENT DES COURRIERS
    // ============================================
    const loadCouriers = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            let data: Document[] = [];

            try {
                data = await documentService.getAllDocuments();
            } catch {
                data = [];
            }

            if (data.length === 0) {
                try {
                    const response = await api.get('/documents/recherche?categorie=COURRIER_ARRIVE');
                    if (response.data && response.data.data) data = response.data.data;
                } catch { /* ignore */ }
            }

            if (data.length > 0) {
                const couriersData = data.map((doc: Document) => {
                    let traitement = undefined;
                    let traitementState = undefined;

                    if (doc.contenu) {
                        try {
                            let parsed = null;
                            const trimmedContent = doc.contenu.trim();
                            if (trimmedContent.startsWith('{') || trimmedContent.startsWith('[')) {
                                parsed = JSON.parse(doc.contenu);
                            } else if (trimmedContent.startsWith('<')) {
                                const parser = new DOMParser();
                                const htmlDoc = parser.parseFromString(doc.contenu, 'text/html');
                                const paragraphs = htmlDoc.querySelectorAll('p');
                                const dataMap: Record<string, string> = {};
                                paragraphs.forEach(p => {
                                    const text = p.textContent || '';
                                    if (text.includes('Expéditeur:')) {
                                        dataMap.expediteur = text.replace('Expéditeur:', '').trim();
                                    } else if (text.includes('N° correspondance:')) {
                                        dataMap.numeroCorrespondance = text.replace('N° correspondance:', '').trim();
                                    } else if (text.includes('Objet:')) {
                                        dataMap.objet = text.replace('Objet:', '').trim();
                                    } else if (text.includes('Service:')) {
                                        dataMap.serviceDestinataire = text.replace('Service:', '').trim();
                                    }
                                });
                                parsed = dataMap;
                            }

                            if (parsed && (parsed.arriveLe || parsed.numeroAffecte || parsed.resume || parsed.affecteA || parsed.signature)) {
                                traitement = parsed;
                                traitementState = {
                                    secretariatSubmitted: true,
                                    coordinateurSubmitted: parsed.signature ? true : false,
                                    isRetourne: doc.etat?.toUpperCase() === 'RETOURNE',
                                    isRejected: doc.etat?.toUpperCase() === 'REJETE'
                                };
                            }
                        } catch {
                            // contenu non parsable, ignoré silencieusement
                        }
                    }

                    const etat = doc.etat?.toUpperCase() || 'BROUILLON';
                    let statut: CourierStatut = 'BROUILLON';

                    if (etat === 'BROUILLON') statut = 'BROUILLON';
                    else if (etat === 'RECU') statut = 'RECU';
                    else if (etat === 'SOUMIS') statut = 'SOUMIS';
                    else if (etat === 'VALIDE') statut = 'VALIDE';
                    else if (etat === 'ARCHIVE') statut = 'ARCHIVE';
                    else if (etat === 'REJETE') statut = 'REJETE';
                    else if (etat === 'RETOURNE') statut = 'RETOURNE';
                    else if (etat === 'TRANSFERE') statut = 'TRANSFERE';
                    else if (etat === 'EN_ATTENTE') statut = 'EN_ATTENTE';
                    else if (etat === 'EN_TRAITEMENT') statut = 'EN_TRAITEMENT';

                    return {
                        id: doc.id,
                        dateArrivee: doc.dateCreation?.split('T')[0] || '',
                        dateCorrespondance: doc.dateCreation?.split('T')[0] || '',
                        numeroCorrespondance: doc.motCle || doc.reference || doc.id.toString(),
                        expediteur: doc.description?.split(' - ')[0] || 'Non renseigné',
                        objet: doc.titre || 'Sans objet',
                        serviceDestinataire: doc.categorie || 'PNLP',
                        statut: statut,
                        dateCreation: doc.dateCreation || '',
                        categorie: doc.categorie,
                        cheminFichierOriginal: doc.cheminFichierOriginal,
                        traitement: traitement,
                        traitementState: traitementState,
                        motifRetour: traitement?.motifRetour,
                        motifRejet: traitement?.motifRejet
                    } as CourierArriveWithTraitement;
                });
                setCouriers(couriersData);
            } else {
                setCouriers([]);
            }
            setError('');
        } catch {
            setError('❌ Erreur lors du chargement des courriers.');
            setCouriers([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        loadCouriers();
    }, [isAuthenticated, navigate, loadCouriers]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchExpediteur, searchObjet, searchStatut, searchMois, searchAnnee]);

    // ============================================
    // GESTIONNAIRES D'ACTIONS
    // ============================================
    const handleViewDetail = async (id: number) => {
        try {
            const doc = await documentService.getDocumentById(id);
            setSelectedDocument(doc);
            setShowDetailModal(true);
        } catch {
            alert('❌ Erreur lors du chargement du document');
        }
    };

    const handleEdit = async (id: number) => {
        try {
            const doc = await documentService.getDocumentById(id);
            setSelectedDocument(doc);
            setShowEditModal(true);
        } catch {
            alert('❌ Erreur lors du chargement du document');
        }
    };

    const handleSave = async (data: CourierFormData) => {
        if (isSaving) return;
        setIsSaving(true);

        try {
            // 🔥 Vérifier l'unicité du N° de correspondance
            const existingCourier = couriers.find(c =>
                c.numeroCorrespondance === data.numeroCorrespondance &&
                c.id !== (editingCourier?.id || 0)
            );
            if (existingCourier) {
                alert('❌ Un courrier avec ce numéro de correspondance existe déjà !');
                setIsSaving(false);
                return;
            }

            const formData = new FormData();
            formData.append('titre', data.objet || 'Courrier arrivé');
            formData.append('description', `${data.expediteur} - ${data.numeroCorrespondance}`);
            formData.append('contenu', `<p>Expéditeur: ${data.expediteur}</p><p>N° correspondance: ${data.numeroCorrespondance}</p><p>Objet: ${data.objet}</p><p>Service: ${data.serviceDestinataire}</p>`);
            formData.append('categorie', 'COURRIER_ARRIVE');
            formData.append('motCle', data.numeroCorrespondance);
            if (data.fichier) formData.append('file', data.fichier);

            let newDoc;
            if (editingCourier) {
                newDoc = await documentService.updateDocument(editingCourier.id, formData);
            } else {
                newDoc = await documentService.createGenericDocument(formData);
            }

            const newCourier: CourierArrive = {
                id: newDoc.id,
                dateArrivee: data.dateArrivee,
                dateCorrespondance: data.dateCorrespondance,
                numeroCorrespondance: data.numeroCorrespondance,
                expediteur: data.expediteur,
                objet: data.objet,
                serviceDestinataire: data.serviceDestinataire,
                statut: 'BROUILLON',
                categorie: 'COURRIER_ARRIVE',
                dateCreation: new Date().toISOString(),
                cheminFichierOriginal: newDoc.cheminFichierOriginal
            };

            setCouriers(prev => {
                if (editingCourier) {
                    return prev.map(c => c.id === editingCourier.id ? newCourier : c);
                }
                return [newCourier, ...prev];
            });

            setShowModal(false);
            setEditingCourier(null);
            await loadCouriers();
            alert('✅ Courrier enregistré avec succès !');
        } catch {
            setError('❌ Erreur lors de l\'enregistrement.');
            alert('❌ Erreur lors de l\'enregistrement.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        const courier = couriers.find(c => c.id === id);
        if (!courier) {
            alert('❌ Courrier non trouvé');
            return;
        }

        // 🔥 Seul le secrétariat ou admin peut supprimer
        if (!isSecretariat && !isAdmin) {
            alert('❌ Vous n\'avez pas les droits pour supprimer un courrier.');
            return;
        }

        // 🔥 Uniquement les BROUILLON peuvent être supprimés
        if (courier.statut !== 'BROUILLON' && !isAdmin) {
            alert('❌ Seuls les courriers en brouillon peuvent être supprimés.');
            return;
        }

        if (!window.confirm(`Voulez-vous vraiment supprimer le courrier "${courier.objet}" ?`)) {
            return;
        }

        try {
            await documentService.deleteDocument(id);
            await loadCouriers();
            alert('✅ Courrier supprimé avec succès !');
        } catch {
            setError('❌ Erreur lors de la suppression');
            alert('❌ Erreur lors de la suppression.');
        }
    };

    const handleTraiter = (courier: CourierArrive) => {
        setSelectedCourier(courier);
        setShowTraitementModal(true);
    };

    // CouriersArrivesPage.tsx - handleSaveTraitement corrigé

    const handleSaveTraitement = async (data: TraitementData) => {
        try {
            if (!selectedCourier) return;

            const dataWithAction = data as TraitementData & { _action?: string };
            const action = dataWithAction._action || '';

            let nouveauStatut: CourierStatut = selectedCourier.statut;

            if (action === 'VALIDATION_COORDONATEUR') nouveauStatut = 'VALIDE';
            else if (action === 'REJETER_DOCUMENT') nouveauStatut = 'REJETE';
            else if (action === 'RETOURNER_DOCUMENT') nouveauStatut = 'RETOURNE';
            else if (action === 'SOUMISSION_SECRETARIAT') nouveauStatut = 'SOUMIS';
            else if (action === 'TRANSFERER_DOCUMENT') nouveauStatut = 'TRANSFERE';
            else if (action === 'ARCHIVER_DOCUMENT') nouveauStatut = 'ARCHIVE';
            else if (selectedCourier.statut === 'BROUILLON' || selectedCourier.statut === 'RETOURNE') nouveauStatut = 'SOUMIS';

            // 🔥 Si le statut ne change pas OU si l'action a déjà été traitée par le modal
            // Ne pas refaire d'update pour ces actions car le modal l'a déjà fait
            const actionsAlreadyHandled = ['SOUMISSION_SECRETARIAT', 'VALIDATION_COORDONATEUR', 'RETOURNER_DOCUMENT', 'REJETER_DOCUMENT', 'TRANSFERER_DOCUMENT', 'ARCHIVER_DOCUMENT'];

            if (nouveauStatut === selectedCourier.statut || actionsAlreadyHandled.includes(action)) {
                // Mettre à jour localement
                const updatedCourier: CourierArriveWithTraitement = {
                    ...selectedCourier,
                    traitement: data,
                    statut: nouveauStatut,
                    traitementState: {
                        secretariatSubmitted: true,
                        coordinateurSubmitted: data.signature ? true : false,
                        isRetourne: nouveauStatut === 'RETOURNE',
                        isRejected: nouveauStatut === 'REJETE'
                    },
                    motifRetour: data.motifRetour,
                    motifRejet: data.motifRejet,
                    destinataire: data.destinataire
                };
                setCouriers(prev => prev.map(c => c.id === updatedCourier.id ? updatedCourier : c));
                setSelectedCourier(updatedCourier);
                await loadCouriers();
                setShowTraitementModal(false);
                return;
            }

            // 🔥 Pour les autres actions (si jamais il y en a)
            const formData = new FormData();
            formData.append('titre', selectedCourier.objet || 'Sans titre');
            formData.append('description', `${selectedCourier.expediteur} - ${selectedCourier.numeroCorrespondance}`);
            formData.append('contenu', JSON.stringify(data, null, 2));
            formData.append('categorie', 'COURRIER_ARRIVE');
            formData.append('motCle', selectedCourier.numeroCorrespondance || '');
            formData.append('etat', nouveauStatut);

            await documentService.updateDocument(selectedCourier.id, formData);

            const updatedCourier: CourierArriveWithTraitement = {
                ...selectedCourier,
                traitement: data,
                statut: nouveauStatut,
                traitementState: {
                    secretariatSubmitted: true,
                    coordinateurSubmitted: data.signature ? true : false,
                    isRetourne: nouveauStatut === 'RETOURNE',
                    isRejected: nouveauStatut === 'REJETE'
                },
                motifRetour: data.motifRetour,
                motifRejet: data.motifRejet,
                destinataire: data.destinataire
            };

            setCouriers(prev => prev.map(c => c.id === updatedCourier.id ? updatedCourier : c));
            setSelectedCourier(updatedCourier);
            await loadCouriers();

            let message = '';
            if (nouveauStatut === 'REJETE') message = '❌ Document rejeté définitivement !';
            else if (nouveauStatut === 'RETOURNE') message = '↩️ Document retourné pour correction !';
            else if (nouveauStatut === 'VALIDE') message = '✅ Document validé ! Statut: VALIDE';
            else if (nouveauStatut === 'TRANSFERE') message = '📤 Document transféré au service !';
            else if (nouveauStatut === 'ARCHIVE') message = '📦 Document archivé avec succès !';
            else message = '✅ Traitement effectué avec succès !';

            alert(message);
            setShowTraitementModal(false);

        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors de l\'enregistrement');
            setShowTraitementModal(false);
        }
    };

    // ============================================
    // AFFICHAGE
    // ============================================
    const getStatutBadge = (statut: string) => {
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-700 ring-1 ring-gray-200',
            'RECU': 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
            'SOUMIS': 'bg-purple-50 text-purple-700 ring-1 ring-purple-200',
            'VALIDE': 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
            'EN_ATTENTE': 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
            'EN_TRAITEMENT': 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
            'ARCHIVE': 'bg-gray-100 text-gray-700 ring-1 ring-gray-200',
            'REJETE': 'bg-red-50 text-red-700 ring-1 ring-red-200',
            'RETOURNE': 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
            'TRANSFERE': 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
        };
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'RECU': 'Reçu',
            'SOUMIS': 'Soumis',
            'VALIDE': 'Validé',
            'EN_ATTENTE': 'En attente',
            'EN_TRAITEMENT': 'En traitement',
            'ARCHIVE': 'Archivé',
            'REJETE': 'Rejeté',
            'RETOURNE': 'Retourné',
            'TRANSFERE': 'Transféré'
        };
        return (
            <span className={`px-2.5 py-0.5 inline-flex text-xs font-semibold rounded-full ${colors[statut] || 'bg-gray-100 text-gray-700'}`}>
                {labels[statut] || statut}
            </span>
        );
    };

    const isDocumentPending = (statut: string): boolean => statut === 'SOUMIS';

    // 🔥 FONCTIONS D'AFFICHAGE - Les boutons Edit et Delete disparaissent après soumission
    const canEdit = (statut: string): boolean => {
        if (isAdmin) return true;
        // 🔥 Seul le secrétariat peut modifier les BROUILLON et RETOURNE
        return isSecretariat && (statut === 'BROUILLON' || statut === 'RETOURNE');
    };

    const canDelete = (statut: string): boolean => {
        if (isAdmin) return true;
        // 🔥 Seul le secrétariat peut supprimer les BROUILLON
        return isSecretariat && statut === 'BROUILLON';
    };

    const canTreat = (statut: string): boolean => {
        if (isAdmin) return true;
        if (isSecretariat) return statut === 'BROUILLON' || statut === 'RETOURNE';
        if (isCoordinateur) return statut === 'SOUMIS';
        return false;
    };

    const filteredCouriers = couriers.filter((c: CourierArrive) => {
        const matchExpediteur = c.expediteur.toLowerCase().includes(searchExpediteur.toLowerCase());
        const matchObjet = c.objet.toLowerCase().includes(searchObjet.toLowerCase());
        const matchStatut = !searchStatut || c.statut === searchStatut;

        let matchDate = true;
        if (searchMois || searchAnnee) {
            const date = new Date(c.dateArrivee);
            const mois = String(date.getMonth() + 1).padStart(2, '0');
            const annee = String(date.getFullYear());
            if (searchMois && mois !== searchMois) matchDate = false;
            if (searchAnnee && annee !== searchAnnee) matchDate = false;
        }

        let matchRole = true;
        if (isAdmin) {
            matchRole = true;
        } else if (isSecretariat) {
            matchRole = c.statut !== 'ARCHIVE' && c.statut !== 'TRANSFERE';
        } else if (isCoordinateur) {
            matchRole = c.statut !== 'BROUILLON' && c.statut !== 'ARCHIVE' && c.statut !== 'TRANSFERE';
        }

        return matchExpediteur && matchObjet && matchStatut && matchDate && matchRole;
    });

    const totalItems = filteredCouriers.length;
    const paginatedCouriers = filteredCouriers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const statutOptions = [...new Set(couriers.map((c: CourierArrive) => c.statut))];
    const moisOptions = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
    const anneeOptions = [...new Set(couriers.map((c: CourierArrive) => new Date(c.dateArrivee).getFullYear().toString()))];

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-5 w-full">

                {/* En-tête de page */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-lg">
                            📬
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-gray-900 leading-tight">Registre — Courriers arrivés</h1>
                            <p className="text-xs text-gray-500">{totalItems} courrier(s) trouvé(s)</p>
                        </div>
                    </div>
                    {(!isCoordinateur || isAdmin) && (
                        <button
                            onClick={() => { setEditingCourier(null); setShowModal(true); }}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg flex items-center gap-1.5 text-sm font-medium shadow-sm transition-colors"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Nouveau courrier
                        </button>
                    )}
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-2.5 rounded-r-lg text-sm flex items-center gap-2">
                        <span>⚠️</span>
                        {error}
                    </div>
                )}

                {/* Filtres */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Expéditeur</label>
                            <input
                                type="text"
                                placeholder="Rechercher..."
                                value={searchExpediteur}
                                onChange={(e) => setSearchExpediteur(e.target.value)}
                                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 focus:bg-white outline-none transition-colors"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Objet</label>
                            <input
                                type="text"
                                placeholder="Rechercher..."
                                value={searchObjet}
                                onChange={(e) => setSearchObjet(e.target.value)}
                                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 focus:bg-white outline-none transition-colors"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Statut</label>
                            <select
                                value={searchStatut}
                                onChange={(e) => setSearchStatut(e.target.value)}
                                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 focus:bg-white outline-none transition-colors cursor-pointer"
                            >
                                <option value="">Tous</option>
                                {statutOptions.map((statut) => (
                                    <option key={statut} value={statut}>
                                        {statut === 'BROUILLON' ? 'Brouillon' :
                                            statut === 'RECU' ? 'Reçu' :
                                                statut === 'SOUMIS' ? 'Soumis' :
                                                    statut === 'VALIDE' ? 'Validé' :
                                                        statut === 'EN_ATTENTE' ? 'En attente' :
                                                            statut === 'EN_TRAITEMENT' ? 'En traitement' :
                                                                statut === 'ARCHIVE' ? 'Archivé' :
                                                                    statut === 'REJETE' ? 'Rejeté' :
                                                                        statut === 'RETOURNE' ? 'Retourné' :
                                                                            statut === 'TRANSFERE' ? 'Transféré' : statut}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Mois</label>
                            <select
                                value={searchMois}
                                onChange={(e) => setSearchMois(e.target.value)}
                                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 focus:bg-white outline-none transition-colors cursor-pointer"
                            >
                                <option value="">Tous</option>
                                {moisOptions.map((mois) => (
                                    <option key={mois} value={mois}>
                                        {mois === '01' ? 'Janvier' : mois === '02' ? 'Février' : mois === '03' ? 'Mars' :
                                            mois === '04' ? 'Avril' : mois === '05' ? 'Mai' : mois === '06' ? 'Juin' :
                                                mois === '07' ? 'Juillet' : mois === '08' ? 'Août' : mois === '09' ? 'Septembre' :
                                                    mois === '10' ? 'Octobre' : mois === '11' ? 'Novembre' : 'Décembre'}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Année</label>
                            <select
                                value={searchAnnee}
                                onChange={(e) => setSearchAnnee(e.target.value)}
                                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 focus:bg-white outline-none transition-colors cursor-pointer"
                            >
                                <option value="">Toutes</option>
                                {anneeOptions.map((annee) => <option key={annee} value={annee}>{annee}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
                        <p className="text-gray-500 text-sm font-medium">Chargement des courriers...</p>
                    </div>
                ) : filteredCouriers.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
                        <div className="bg-gray-50 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
                            <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <p className="text-sm font-semibold text-gray-700">
                            {isSecretariat ? 'Aucun courrier à traiter.' :
                                isCoordinateur ? 'Aucun courrier soumis pour validation.' :
                                    'Aucun courrier enregistré'}
                        </p>
                        {(!isCoordinateur || isAdmin) && (
                            <button onClick={() => setShowModal(true)} className="mt-2 text-blue-600 hover:text-blue-800 font-medium text-sm hover:underline">
                                Enregistrer un nouveau courrier
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full border-collapse">
                                    <thead>
                                    <tr className="bg-blue-50 border-b border-gray-200">
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-blue-100 whitespace-nowrap">N° Correspondance</th>
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-blue-100 whitespace-nowrap">Date arrivée</th>
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-blue-100 whitespace-nowrap">Expéditeur</th>
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-blue-100">Objet</th>
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-blue-100 whitespace-nowrap">Service</th>
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-blue-100 whitespace-nowrap">Statut</th>
                                        <th className="px-4 py-2.5 text-right text-[11px] font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Actions</th>
                                    </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                    {paginatedCouriers.map((courier: CourierArrive, idx) => (
                                        <tr
                                            key={courier.id}
                                            className={`hover:bg-blue-50/40 transition-colors ${idx % 2 === 1 ? 'bg-gray-50/60' : 'bg-white'}`}
                                        >
                                            <td className="px-4 py-2.5 whitespace-nowrap text-sm font-medium text-gray-900 border-r border-gray-100">
                                                {courier.numeroCorrespondance}
                                            </td>
                                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-500 border-r border-gray-100">
                                                {new Date(courier.dateArrivee).toLocaleDateString('fr-FR')}
                                            </td>
                                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700 border-r border-gray-100">
                                                {courier.expediteur}
                                            </td>
                                            <td className="px-4 py-2.5 text-sm text-gray-700 border-r border-gray-100 max-w-xs truncate">
                                                {courier.objet}
                                            </td>
                                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-500 border-r border-gray-100">
                                                {courier.serviceDestinataire}
                                            </td>
                                            <td className="px-4 py-2.5 whitespace-nowrap border-r border-gray-100">
                                                {getStatutBadge(courier.statut)}
                                            </td>
                                            <td className="px-4 py-2.5 whitespace-nowrap text-right text-sm">
                                                <div className="flex justify-end gap-1">
                                                    {/* 🔥 Bouton Voir - toujours visible */}
                                                    <button
                                                        onClick={() => handleViewDetail(courier.id)}
                                                        className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Voir"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    </button>

                                                    {/* 🔥 Bouton Traiter - visible pour SECR (BROUILLON/RETOURNE) et COORD (SOUMIS) */}
                                                    {canTreat(courier.statut) && (
                                                        <button
                                                            onClick={() => handleTraiter(courier)}
                                                            className="p-1.5 text-purple-600 hover:text-purple-800 hover:bg-purple-50 rounded-lg transition-colors relative"
                                                            title="Traiter"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                            </svg>
                                                            {isDocumentPending(courier.statut) && (
                                                                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                                                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                                                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                                                                </span>
                                                            )}
                                                        </button>
                                                    )}

                                                    {/* 🔥 Bouton Modifier - visible UNIQUEMENT pour BROUILLON et RETOURNE */}
                                                    {canEdit(courier.statut) && (
                                                        <button
                                                            onClick={() => handleEdit(courier.id)}
                                                            className="p-1.5 text-green-600 hover:text-green-800 hover:bg-green-50 rounded-lg transition-colors"
                                                            title="Modifier"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                            </svg>
                                                        </button>
                                                    )}

                                                    {/* 🔥 Bouton Supprimer - visible UNIQUEMENT pour BROUILLON */}
                                                    {canDelete(courier.statut) && (
                                                        <button
                                                            onClick={() => handleDelete(courier.id)}
                                                            className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                                                            title="Supprimer"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div className="mt-3">
                            <Pagination
                                currentPage={currentPage}
                                totalItems={totalItems}
                                itemsPerPage={itemsPerPage}
                                onPageChange={setCurrentPage}
                                onItemsPerPageChange={setItemsPerPage}
                            />
                        </div>
                    </>
                )}
            </main>

            <Footer />

            <CourierModal
                isOpen={showModal}
                onClose={() => { setShowModal(false); setEditingCourier(null); }}
                onSave={handleSave}
                editingCourier={editingCourier}
            />

            <TraitementModal
                isOpen={showTraitementModal}
                onClose={() => { setShowTraitementModal(false); setSelectedCourier(null); }}
                courier={selectedCourier}
                onSave={handleSaveTraitement}
            />

            <DocumentDetailModalWrapper
                isOpen={showDetailModal}
                onClose={() => { setShowDetailModal(false); setSelectedDocument(null); }}
                document={selectedDocument}
                isSecretariat={isSecretariat}
                onUpdate={() => loadCouriers()}
            />

            <DocumentEditModal
                isOpen={showEditModal}
                onClose={() => { setShowEditModal(false); setSelectedDocument(null); }}
                document={selectedDocument}
                onSave={() => {
                    loadCouriers();
                    setShowEditModal(false);
                    setSelectedDocument(null);
                    alert('✅ Document modifié avec succès !');
                }}
            />
        </div>
    );
}