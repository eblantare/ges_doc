import { useState, useEffect, useCallback } from 'react';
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
    // 🔥 Détection des rôles
    const userRoles = user?.roles || [];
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

    console.log('👤 RÔLES PAGE PRINCIPALE:', { isSecretariat, isCoordinateur });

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

    // Filtres
    const [searchExpediteur, setSearchExpediteur] = useState('');
    const [searchObjet, setSearchObjet] = useState('');
    const [searchStatut, setSearchStatut] = useState('');
    const [searchMois, setSearchMois] = useState('');
    const [searchAnnee, setSearchAnnee] = useState('');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const loadCouriers = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            let data: Document[] = [];

            try {
                data = await documentService.getAllDocuments();
            } catch (_error) {
                console.error('❌ Erreur de chargement:', _error);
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
                            const parsed = JSON.parse(doc.contenu);
                            if (parsed.arriveLe || parsed.numeroAffecte || parsed.resume || parsed.affecteA || parsed.signature) {
                                traitement = parsed;
                                traitementState = {
                                    secretariatSubmitted: true,
                                    coordinateurSubmitted: parsed.signature ? true : false,
                                    isRetourne: doc.etat?.toUpperCase() === 'RETOURNE',
                                    isRejected: doc.etat?.toUpperCase() === 'REJETE'
                                };
                            }
                        } catch (_error) {
                            console.error('Erreur parsing traitement:', _error);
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
        } catch (_error) {
            console.error('❌ Erreur de chargement:', _error);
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
        const resetPage = () => {
            setCurrentPage(1);
        };
        resetPage();
    }, [searchExpediteur, searchObjet, searchStatut, searchMois, searchAnnee]);

    const handleViewDetail = async (id: number) => {
        try {
            const doc = await documentService.getDocumentById(id);
            setSelectedDocument(doc);
            setShowDetailModal(true);
        } catch (err) {
            console.error('Erreur de chargement:', err);
            alert('❌ Erreur lors du chargement du document');
        }
    };

    const handleEdit = async (id: number) => {
        try {
            const doc = await documentService.getDocumentById(id);
            setSelectedDocument(doc);
            setShowEditModal(true);
        } catch (err) {
            console.error('Erreur de chargement:', err);
            alert('❌ Erreur lors du chargement du document');
        }
    };

    const handleSave = async (data: CourierFormData) => {
        try {
            const formData = new FormData();
            formData.append('titre', data.objet || 'Courrier arrivé');
            formData.append('description', `${data.expediteur} - ${data.numeroCorrespondance}`);
            formData.append('contenu', `<p>Expéditeur: ${data.expediteur}</p><p>N° correspondance: ${data.numeroCorrespondance}</p><p>Objet: ${data.objet}</p><p>Service: ${data.serviceDestinataire}</p>`);
            formData.append('categorie', 'COURRIER_ARRIVE');
            formData.append('motCle', data.numeroCorrespondance);
            if (data.fichier) formData.append('fichier', data.fichier);

            let newDoc;
            if (editingCourier) {
                newDoc = await documentService.updateDocument(editingCourier.id, formData);
            } else {
                newDoc = await documentService.createDocument(formData);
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
        } catch (err) {
            console.error('Erreur d\'enregistrement:', err);
            setError('❌ Erreur lors de l\'enregistrement.');
            alert('❌ Erreur lors de l\'enregistrement.');
        }
    };

    const handleDelete = async (id: number) => {
        const courier = couriers.find(c => c.id === id);
        if (!courier) {
            alert('❌ Courrier non trouvé');
            return;
        }

        if (!isSecretariat) {
            alert('❌ Vous n\'avez pas les droits pour supprimer un courrier.');
            return;
        }

        if (courier.statut !== 'BROUILLON') {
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
        } catch (err) {
            console.error('Erreur de suppression:', err);
            setError('❌ Erreur lors de la suppression');
            alert('❌ Erreur lors de la suppression.');
        }
    };

    const handleTraiter = (courier: CourierArrive) => {
        setSelectedCourier(courier);
        setShowTraitementModal(true);
    };

    const handleSaveTraitement = async (data: TraitementData) => {
        try {
            if (!selectedCourier) return;

            const dataWithAction = data as TraitementData & { _action?: string };
            const action = dataWithAction._action || '';

            console.log('========================================');
            console.log('📤 SAVE TRAITEMENT');
            console.log('  - ID:', selectedCourier.id);
            console.log('  - Statut actuel:', selectedCourier.statut);
            console.log('  - Action reçue:', action);
            console.log('  - Signature:', data.signature ? 'PRÉSENTE' : 'ABSENTE');
            console.log('  - Motif retour:', data.motifRetour || 'Aucun');
            console.log('  - Motif rejet:', data.motifRejet || 'Aucun');
            console.log('========================================');

            let nouveauStatut: CourierStatut = selectedCourier.statut;

            if (action === 'VALIDATION_COORDONATEUR') {
                nouveauStatut = 'VALIDE';
            } else if (action === 'REJETER_DOCUMENT') {
                nouveauStatut = 'REJETE';
            } else if (action === 'RETOURNER_DOCUMENT') {
                nouveauStatut = 'RETOURNE';
            } else if (action === 'SOUMISSION_SECRETARIAT') {
                nouveauStatut = 'SOUMIS';
            } else if (action === 'TRANSFERER_DOCUMENT') {
                nouveauStatut = 'TRANSFERE';
            } else if (action === 'ARCHIVER_DOCUMENT') {
                nouveauStatut = 'ARCHIVE';
            } else if (selectedCourier.statut === 'BROUILLON' || selectedCourier.statut === 'RETOURNE') {
                nouveauStatut = 'SOUMIS';
            }

            console.log('📊 NOUVEAU STATUT DÉTERMINÉ:', nouveauStatut);

            if (nouveauStatut === selectedCourier.statut) {
                console.log('⚠️ Statut inchangé, pas de mise à jour nécessaire');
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
                return;
            }

            const formData = new FormData();
            formData.append('titre', selectedCourier.objet || 'Sans titre');
            formData.append('description', `${selectedCourier.expediteur} - ${selectedCourier.numeroCorrespondance}`);
            formData.append('contenu', JSON.stringify(data, null, 2));
            formData.append('categorie', 'COURRIER_ARRIVE');
            formData.append('motCle', selectedCourier.numeroCorrespondance || '');
            formData.append('etat', nouveauStatut);

            const updatedDoc = await documentService.updateDocument(selectedCourier.id, formData);

            console.log('✅ Document mis à jour - nouveau statut:', updatedDoc.etat);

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
            else if (nouveauStatut === 'SOUMIS') message = '📤 Document soumis au coordinateur !';
            else if (nouveauStatut === 'TRANSFERE') message = '📤 Document transféré au service !';
            else if (nouveauStatut === 'ARCHIVE') message = '📦 Document archivé avec succès !';
            else message = '✅ Traitement effectué avec succès !';

            alert(message);
            setShowTraitementModal(false);

        } catch (err) {
            console.error('❌ Erreur:', err);
            alert('❌ Erreur lors de l\'enregistrement');
        }
    };

    const getStatutBadge = (statut: string) => {
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-800 border-gray-200',
            'RECU': 'bg-blue-100 text-blue-800 border-blue-200',
            'SOUMIS': 'bg-purple-100 text-purple-800 border-purple-200',
            'VALIDE': 'bg-green-100 text-green-800 border-green-200',
            'EN_ATTENTE': 'bg-yellow-100 text-yellow-800 border-yellow-200',
            'EN_TRAITEMENT': 'bg-orange-100 text-orange-800 border-orange-200',
            'ARCHIVE': 'bg-gray-100 text-gray-800 border-gray-200',
            'REJETE': 'bg-red-100 text-red-800 border-red-200',
            'RETOURNE': 'bg-orange-100 text-orange-800 border-orange-200',
            'TRANSFERE': 'bg-blue-100 text-blue-800 border-blue-200'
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
            <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${colors[statut] || 'bg-gray-100'}`}>
                {labels[statut] || statut}
            </span>
        );
    };

    const isDocumentPending = (statut: string): boolean => {
        return statut === 'SOUMIS';
    };

    const canEdit = (statut: string): boolean => {
        return isSecretariat && (statut === 'BROUILLON' || statut === 'RETOURNE');
    };

    const canDelete = (statut: string): boolean => {
        return isSecretariat && statut === 'BROUILLON';
    };

    const canTreat = (statut: string): boolean => {
        if (isSecretariat) {
            return statut === 'BROUILLON' || statut === 'RETOURNE';
        }
        if (isCoordinateur) {
            return statut === 'SOUMIS';
        }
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
        if (isSecretariat) {
            // 🔥 Cacher les ARCHIVE et TRANSFERE
            matchRole = c.statut !== 'ARCHIVE' && c.statut !== 'TRANSFERE';
        }
        if (isCoordinateur) {
            // 🔥 Cacher les ARCHIVE, TRANSFERE et BROUILLON
            matchRole = c.statut !== 'ARCHIVE' && c.statut !== 'TRANSFERE' && c.statut !== 'BROUILLON';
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

            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Registre - Courriers arrivés</h1>
                        <p className="text-sm text-gray-500">Gestion des courriers reçus</p>
                    </div>
                    {!isCoordinateur && (
                        <button onClick={() => { setEditingCourier(null); setShowModal(true); }}
                                className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-105"
                                title="Nouveau courrier">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                        </button>
                    )}
                </div>

                {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">{error}</div>}

                <div className="bg-white rounded-xl shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Expéditeur</label>
                            <input type="text" placeholder="Rechercher..." value={searchExpediteur}
                                   onChange={(e) => setSearchExpediteur(e.target.value)}
                                   className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Objet</label>
                            <input type="text" placeholder="Rechercher..." value={searchObjet}
                                   onChange={(e) => setSearchObjet(e.target.value)}
                                   className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Statut</label>
                            <select
                                value={searchStatut}
                                onChange={(e) => setSearchStatut(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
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
                            <label className="block text-xs font-medium text-gray-700 mb-1">Mois</label>
                            <select value={searchMois} onChange={(e) => setSearchMois(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500">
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
                            <label className="block text-xs font-medium text-gray-700 mb-1">Année</label>
                            <select value={searchAnnee} onChange={(e) => setSearchAnnee(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500">
                                <option value="">Toutes</option>
                                {anneeOptions.map((annee) => <option key={annee} value={annee}>{annee}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Chargement des courriers...</p>
                    </div>
                ) : filteredCouriers.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-xl shadow">
                        <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-gray-500">
                            {isSecretariat ? 'Aucun courrier à traiter.' :
                                isCoordinateur ? 'Aucun courrier soumis pour validation.' :
                                    'Aucun courrier enregistré'}
                        </p>
                        {!isCoordinateur && (
                            <button onClick={() => setShowModal(true)} className="mt-4 text-blue-600 hover:text-blue-800">
                                Enregistrer un nouveau courrier
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-xl shadow overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gradient-to-r from-blue-700 to-indigo-700">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">N° Correspondance</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Date arrivée</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Expéditeur</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Objet</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Service</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Statut</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                {paginatedCouriers.map((courier: CourierArrive) => (
                                    <tr key={courier.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">{courier.numeroCorrespondance}</td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">{new Date(courier.dateArrivee).toLocaleDateString('fr-FR')}</td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-800">{courier.expediteur}</td>
                                        <td className="px-4 py-4 text-sm text-gray-700 max-w-xs truncate">{courier.objet}</td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">{courier.serviceDestinataire}</td>
                                        <td className="px-4 py-4 whitespace-nowrap">{getStatutBadge(courier.statut)}</td>
                                        <td className="px-4 py-4 whitespace-nowrap text-right text-sm">
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => handleViewDetail(courier.id)} className="text-blue-600 hover:text-blue-800" title="Voir">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                </button>

                                                {canTreat(courier.statut) && (
                                                    <button
                                                        onClick={() => handleTraiter(courier)}
                                                        className="text-purple-600 hover:text-purple-800 transition-colors relative"
                                                        title="Traiter"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                        {isDocumentPending(courier.statut) && (
                                                            <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                                                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                                                            </span>
                                                        )}
                                                    </button>
                                                )}

                                                {canEdit(courier.statut) && (
                                                    <button onClick={() => handleEdit(courier.id)} className="text-green-600 hover:text-green-800 transition-colors" title="Modifier">
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                        </svg>
                                                    </button>
                                                )}

                                                {canDelete(courier.statut) && (
                                                    <button onClick={() => handleDelete(courier.id)} className="text-red-600 hover:text-red-800 transition-colors" title="Supprimer">
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                        <Pagination currentPage={currentPage} totalItems={totalItems} itemsPerPage={itemsPerPage}
                                    onPageChange={setCurrentPage} onItemsPerPageChange={setItemsPerPage} />
                    </>
                )}
            </main>

            <Footer />

            <CourierModal isOpen={showModal} onClose={() => { setShowModal(false); setEditingCourier(null); }}
                          onSave={handleSave} editingCourier={editingCourier} />

            <TraitementModal isOpen={showTraitementModal} onClose={() => { setShowTraitementModal(false); setSelectedCourier(null); }}
                             courier={selectedCourier} onSave={handleSaveTraitement} />
            <DocumentDetailModalWrapper
                isOpen={showDetailModal}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedDocument(null);
                }}
                document={selectedDocument}
                isSecretariat={isSecretariat}
                onUpdate={() => {
                    loadCouriers();
                }}
            />

            <DocumentEditModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedDocument(null); }}
                               document={selectedDocument} onSave={() => { loadCouriers(); setShowEditModal(false); setSelectedDocument(null); alert('✅ Document modifié avec succès !'); }} />
        </div>
    );
}