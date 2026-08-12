// frontend/src/pages/TdrPage.tsx

import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Layout/Header';
import Footer from '../components/Layout/Footer';
import { tdrService } from '../services/tdr.service';
import { Tdr, TdrFiltres } from '../types/tdr.types';
import Pagination from '../components/Table/Pagination';
import TdrDocumentViewer from '../components/TDR/TdrDocumentViewer';
import { toast } from 'react-hot-toast';
import { AxiosError } from 'axios';

// Modal de création/édition
const TdrModal = ({
                      isOpen,
                      onClose,
                      onSave,
                      editingTdr,
                      loading
                  }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: FormData) => void;
    editingTdr?: Tdr | null;
    loading: boolean;
}) => {
    const [formData, setFormData] = useState({
        titre: '',
        numero: '',
        date: '',
        description: '',
        responsable: ''
    });
    const [documentFile, setDocumentFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // 🔥 Fonction de réinitialisation du formulaire
    const resetForm = () => {
        setFormData({
            titre: '',
            numero: '',
            date: new Date().toISOString().split('T')[0],
            description: '',
            responsable: ''
        });
        setDocumentFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // 🔥 Charger les données si édition, sinon réinitialiser
    useEffect(() => {
        if (editingTdr) {
            const dateStr = editingTdr.date ? editingTdr.date.split('T')[0] : '';
            setFormData({
                titre: editingTdr.titre || '',
                numero: editingTdr.numero || '',
                date: dateStr,
                description: editingTdr.description || '',
                responsable: editingTdr.responsable || ''
            });
        } else {
            resetForm();
        }
    }, [editingTdr]);

    // 🔥 Réinitialiser quand le modal s'ouvre (sans édition)
    useEffect(() => {
        if (isOpen && !editingTdr) {
            resetForm();
        }
    }, [isOpen, editingTdr]);

    // frontend/src/pages/TdrPage.tsx

// Dans TdrModal, modifiez handleSubmit :

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // 🔥 Vérifier qu'un document est sélectionné pour la création
        if (!editingTdr && !documentFile) {
            toast.error('⚠️ Veuillez sélectionner un document avant de créer le TDR');
            return;
        }

        const data = new FormData();
        data.append('titre', formData.titre);
        data.append('numero', formData.numero);
        data.append('date', formData.date);
        data.append('description', formData.description);
        data.append('responsable', formData.responsable);
        if (documentFile) {
            data.append('document', documentFile);
        }
        onSave(data);
        if (!editingTdr) {
            resetForm();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white">
                        {editingTdr ? 'Modifier le TDR' : 'Nouveau TDR'}
                    </h2>
                    <button type="button" onClick={onClose} className="text-white hover:text-gray-200">✕</button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Numéro *</label>
                            <input
                                type="text"
                                value={formData.numero}
                                onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="TDR-2024-001"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                            <input
                                type="date"
                                value={formData.date}
                                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Titre *</label>
                        <input
                            type="text"
                            value={formData.titre}
                            onChange={(e) => setFormData({ ...formData, titre: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Titre du TDR"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            rows={3}
                            placeholder="Description détaillée du TDR..."
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Responsable</label>
                        <input
                            type="text"
                            value={formData.responsable}
                            onChange={(e) => setFormData({ ...formData, responsable: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Nom du responsable"
                        />
                    </div>

                    <div className="border rounded-lg p-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Document scanné <span className="text-red-500">*</span>
                        </label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                            onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                setDocumentFile(file);
                                if (file) {
                                    toast.success(`📁 ${file.name} sélectionné`);
                                }
                            }}
                            className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                            required={!editingTdr} // 🔥 Rendre obligatoire pour la création
                        />
                        {documentFile && (
                            <div className="mt-2 text-sm text-green-600">
                                ✅ {documentFile.name} ({(documentFile.size / 1024).toFixed(1)} KB)
                            </div>
                        )}
                        {!documentFile && !editingTdr && (
                            <p className="mt-2 text-sm text-red-500">⚠️ Un document est obligatoire pour créer un TDR</p>
                        )}
                        {editingTdr?.documentUrl && (
                            <div className="mt-2">
                                <a
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';
                                        const fullUrl = editingTdr.documentUrl?.startsWith('http')
                                            ? editingTdr.documentUrl
                                            : `${API_BASE_URL}${editingTdr.documentUrl}`;
                                        window.open(fullUrl, '_blank');
                                    }}
                                    className="text-blue-600 hover:underline text-sm"
                                >
                                    📄 Voir le document actuel
                                </a>
                            </div>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                            Formats supportés : PDF, DOCX, DOC, XLSX, XLS, PPTX, PPT, PNG, JPG
                        </p>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button
                            type="button"
                            onClick={() => {
                                resetForm();
                                onClose();
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
                        >
                            {loading ? 'Enregistrement...' : (editingTdr ? 'Modifier' : 'Enregistrer')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default function TdrPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [tdrs, setTdrs] = useState<Tdr[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingTdr, setEditingTdr] = useState<Tdr | null>(null);

    // États pour le visualiseur
    const [showViewer, setShowViewer] = useState(false);
    const [selectedTdrForView, setSelectedTdrForView] = useState<Tdr | null>(null);

    // États pour le détail
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedTdrForDetail, setSelectedTdrForDetail] = useState<Tdr | null>(null);

    // États pour la soumission aux destinataires
    const [showSoumettreModal, setShowSoumettreModal] = useState(false);
    const [selectedTdrForSoumission, setSelectedTdrForSoumission] = useState<Tdr | null>(null);
    const [destinataires, setDestinataires] = useState<string[]>(['']);
    const [soumissionLoading, setSoumissionLoading] = useState(false);

    // États pour les emails manquants
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [missingEmails, setMissingEmails] = useState<Record<string, string>>({});
    const [currentDocIdForEmail, setCurrentDocIdForEmail] = useState<number | null>(null);

    // Filtres
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatut, setFilterStatut] = useState('');
    const [filterDate, setFilterDate] = useState('');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const loadTdrs = useCallback(async () => {
        try {
            setLoading(true);
            const filtres: TdrFiltres = {
                search: searchTerm || undefined,
                statut: filterStatut || undefined,
                date: filterDate || undefined
            };
            const data = await tdrService.getAllTdrs(filtres);
            setTdrs(data);
            setError('');
        } catch (err) {
            console.error('Erreur:', err);
            setError('Erreur lors du chargement des TDR');
            toast.error('❌ Erreur lors du chargement');
        } finally {
            setLoading(false);
        }
    }, [searchTerm, filterStatut, filterDate]);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        loadTdrs();
    }, [isAuthenticated, navigate, loadTdrs]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterStatut, filterDate]);

    const handleSave = async (data: FormData) => {
        try {
            setSaving(true);
            if (editingTdr) {
                await tdrService.updateTdr(editingTdr.id!, data);
                toast.success('✅ TDR modifié avec succès');
            } else {
                await tdrService.createTdr(data);
                toast.success('✅ TDR créé avec succès');
            }
            setShowModal(false);
            setEditingTdr(null);
            await loadTdrs();
        } catch (err) {
            console.error('Erreur:', err);
            toast.error('❌ Erreur lors de l\'enregistrement');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('⚠️ Voulez-vous vraiment supprimer ce TDR ?')) return;
        try {
            await tdrService.deleteTdr(id);
            toast.success('✅ TDR supprimé avec succès');
            await loadTdrs();
        } catch (err) {
            console.error('Erreur:', err);
            toast.error('❌ Erreur lors de la suppression');
        }
    };

    // frontend/src/pages/TdrPage.tsx
    const handleViewDocument = (tdr: Tdr) => {
        if (!tdr.documentUrl) {
            // 🔥 Message plus explicite avec suggestion
            toast.error('⚠️ Ce TDR n\'a pas de document associé. Veuillez le modifier pour ajouter un document.');
            return;
        }
        setSelectedTdrForView(tdr);
        setShowViewer(true);
    };

    // Ouvrir le détail du TDR
    const handleViewDetail = (tdr: Tdr) => {
        setSelectedTdrForDetail(tdr);
        setShowDetailModal(true);
    };

    // Sauvegarder la signature avec position
    const handleSignatureSave = async (signatureData: string, x: number, y: number, width: number, height: number) => {
        if (!selectedTdrForView?.id) return;
        try {
            await tdrService.addSignatureWithPosition(
                selectedTdrForView.id,
                signatureData,
                x,
                y,
                width,
                height
            );
            toast.success('✅ Signature positionnée avec succès');
            await loadTdrs();
            if (selectedTdrForView) {
                setSelectedTdrForView({
                    ...selectedTdrForView,
                    signature: signatureData,
                    signatureX: x,
                    signatureY: y,
                    signatureWidth: width,
                    signatureHeight: height
                });
            }
        } catch (err) {
            console.error('Erreur:', err);
            toast.error('❌ Erreur lors de la sauvegarde de la signature');
        }
    };

    // Sauvegarder le cachet avec position
    const handleCachetSave = async (cachetData: string, x: number, y: number, width: number, height: number) => {
        if (!selectedTdrForView?.id) return;
        try {
            await tdrService.addCachetWithPosition(
                selectedTdrForView.id,
                cachetData,
                x,
                y,
                width,
                height
            );
            toast.success('✅ Cachet positionné avec succès');
            await loadTdrs();
            if (selectedTdrForView) {
                setSelectedTdrForView({
                    ...selectedTdrForView,
                    cachet: cachetData,
                    cachetX: x,
                    cachetY: y,
                    cachetWidth: width,
                    cachetHeight: height
                });
            }
        } catch (err) {
            console.error('Erreur:', err);
            toast.error('❌ Erreur lors de la sauvegarde du cachet');
        }
    };

    // Finalise réellement la signature côté serveur
    const handleFinalizeSignature = async () => {
        if (!selectedTdrForView?.id) return;
        try {
            const updated = await tdrService.marquerCommeSigne(selectedTdrForView.id);
            setSelectedTdrForView(prev => prev ? { ...prev, statut: updated.statut } : prev);
            await loadTdrs();
        } catch (err) {
            console.error('Erreur finalisation signature:', err);
            toast.error('❌ Impossible de finaliser la signature');
            throw err;
        }
    };


    const addDestinataire = () => {
        setDestinataires([...destinataires, '']);
    };

    const removeDestinataire = (index: number) => {
        if (destinataires.length > 1) {
            const newDestinataires = destinataires.filter((_, i) => i !== index);
            setDestinataires(newDestinataires);
        }
    };

    const updateDestinataire = (index: number, value: string) => {
        const newDestinataires = [...destinataires];
        newDestinataires[index] = value;
        setDestinataires(newDestinataires);
    };

    // 🔥 Ajoutez un nouvel état pour sauvegarder les destinataires originaux
    const [destinatairesOriginaux, setDestinatairesOriginaux] = useState<string[]>([]);

// 🔥 Modifiez handleSoumettreTdr
    const handleSoumettreTdr = (tdr: Tdr) => {
        if (tdr.statut !== 'SIGNE') {
            toast.error('⚠️ Seuls les TDR signés peuvent être soumis');
            return;
        }
        setSelectedTdrForSoumission(tdr);
        setDestinataires(['']);
        setDestinatairesOriginaux([]);
        setShowSoumettreModal(true);
    };

// 🔥 Modifiez handleSoumettreAvecDestinataires
    const handleSoumettreAvecDestinataires = async () => {
        if (!selectedTdrForSoumission?.id) return;

        const nomsValides = destinataires.filter(nom => nom.trim() !== '');
        if (nomsValides.length === 0) {
            toast.error('⚠️ Veuillez saisir au moins un destinataire');
            return;
        }

        // 🔥 Sauvegarder les destinataires originaux
        setDestinatairesOriginaux([...nomsValides]);

        setSoumissionLoading(true);
        try {
            await tdrService.soumettreAvecDestinataires(selectedTdrForSoumission.id, nomsValides);
            toast.success('✅ TDR soumis avec succès aux destinataires');
            setShowSoumettreModal(false);
            setSelectedTdrForSoumission(null);
            setDestinataires(['']);
            await loadTdrs();
        } catch (err) {
            console.error('Erreur soumission:', err);

            if (err instanceof AxiosError && err.response?.status === 400) {
                const responseData = err.response?.data as { message?: string; data?: Record<string, string> };
                if (responseData?.message === 'EMAILS_MANQUANTS' && responseData?.data) {
                    const missingData = responseData.data;
                    if (Object.keys(missingData).length > 0) {
                        setMissingEmails(missingData);
                        setCurrentDocIdForEmail(selectedTdrForSoumission.id);
                        setShowEmailModal(true);
                        setShowSoumettreModal(false);
                        toast.success('📧 Veuillez saisir les emails manquants');
                        setSoumissionLoading(false);
                        return;
                    }
                }
            }
            toast.error('❌ Erreur lors de la soumission du TDR');
        } finally {
            setSoumissionLoading(false);
        }
    };

// 🔥 Modifiez handleEmailModalSubmit
    const handleEmailModalSubmit = async (emails: Record<string, string>) => {
        if (currentDocIdForEmail === null) return;

        // 🔥 Utiliser les destinataires originaux sauvegardés
        const nomsOriginaux = destinatairesOriginaux.length > 0
            ? destinatairesOriginaux
            : destinataires.filter(nom => nom.trim() !== '');

        // 🔥 Créer la liste complète des destinataires
        const tousLesDestinataires: string[] = [];
        const emailValues = Object.values(emails)
            .filter(email => email && email.trim() !== '')
            .map(email => email.trim());

        // 🔥 Parcourir les noms originaux
        let emailIndex = 0;
        for (const nom of nomsOriginaux) {
            const key = `destinataire_${emailIndex}`;
            if (emails[key] && emails[key].trim()) {
                // L'email a été saisi, on l'utilise directement
                tousLesDestinataires.push(emails[key].trim());
            } else {
                // Sinon, on garde le nom pour que le backend le recherche
                tousLesDestinataires.push(nom);
            }
            emailIndex++;
        }

        // 🔥 Ajouter les emails supplémentaires
        for (const email of emailValues) {
            if (!tousLesDestinataires.includes(email)) {
                tousLesDestinataires.push(email);
            }
        }

        if (tousLesDestinataires.length === 0) {
            toast.error('⚠️ Veuillez saisir au moins un destinataire');
            return;
        }

        setShowEmailModal(false);
        setSoumissionLoading(true);

        try {
            // 🔥 Envoyer TOUS les destinataires (noms + emails saisis)
            await tdrService.soumettreAvecDestinataires(currentDocIdForEmail, tousLesDestinataires);
            toast.success('✅ TDR soumis avec succès !');
            setCurrentDocIdForEmail(null);
            setMissingEmails({});
            setDestinataires(['']);
            setDestinatairesOriginaux([]);
            await loadTdrs();
        } catch (err) {
            console.error('Erreur soumission:', err);
            toast.error('❌ Erreur lors de la soumission');
        } finally {
            setSoumissionLoading(false);
        }
    };

    const getStatutBadge = (statut: string) => {
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-800',
            'EN_COURS': 'bg-blue-100 text-blue-800',
            'VALIDE': 'bg-green-100 text-green-800',
            'SIGNE': 'bg-green-600 text-white',
            'CLOTURE': 'bg-purple-100 text-purple-800'
        };
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'EN_COURS': 'En cours',
            'VALIDE': 'Validé',
            'SIGNE': 'Signé',
            'CLOTURE': 'Clôturé'
        };
        return (
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${colors[statut] || 'bg-gray-100'}`}>
                {labels[statut] || statut}
            </span>
        );
    };

    const filteredTdrs = tdrs.filter(t => {
        const matchSearch = t.titre.toLowerCase().includes(searchTerm.toLowerCase()) ||
            t.numero.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (t.responsable && t.responsable.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchStatut = !filterStatut || t.statut === filterStatut;
        return matchSearch && matchStatut;
    });

    const totalItems = filteredTdrs.length;
    const paginatedTdrs = filteredTdrs.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const statutOptions = ['BROUILLON', 'EN_COURS', 'VALIDE', 'SIGNE', 'CLOTURE'];

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">📋 TDR - Termes de Référence</h1>
                        <p className="text-sm text-gray-500">{totalItems} TDR trouvé(s)</p>
                    </div>
                    <button
                        onClick={() => { setEditingTdr(null); setShowModal(true); }}
                        className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-105"
                        title="Nouveau TDR"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {/* Filtres */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Recherche</label>
                            <input
                                type="text"
                                placeholder="Titre, numéro, responsable..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Statut</label>
                            <select
                                value={filterStatut}
                                onChange={(e) => setFilterStatut(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Tous</option>
                                {statutOptions.map((s) => (
                                    <option key={s} value={s}>
                                        {s === 'BROUILLON' ? 'Brouillon' :
                                            s === 'EN_COURS' ? 'En cours' :
                                                s === 'VALIDE' ? 'Validé' :
                                                    s === 'SIGNE' ? 'Signé' : 'Clôturé'}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Date</label>
                            <input
                                type="date"
                                value={filterDate}
                                onChange={(e) => setFilterDate(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                    <div className="flex justify-end mt-4">
                        <button
                            onClick={() => {
                                setSearchTerm('');
                                setFilterStatut('');
                                setFilterDate('');
                            }}
                            className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg"
                        >
                            🔄 Réinitialiser les filtres
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Chargement des TDR...</p>
                    </div>
                ) : filteredTdrs.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow">
                        <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-gray-500">Aucun TDR trouvé</p>
                        <button onClick={() => { setEditingTdr(null); setShowModal(true); }} className="mt-4 text-blue-600 hover:text-blue-800">
                            + Créer un TDR
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">N°</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Titre</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Responsable</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                    </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                    {paginatedTdrs.map((tdr) => (
                                        <tr key={tdr.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                                                {tdr.numero}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                                                {tdr.titre}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(tdr.date).toLocaleDateString('fr-FR')}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {tdr.responsable || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {getStatutBadge(tdr.statut)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                                <div className="flex justify-end gap-2">
                                                    {/* Détail - Toujours visible */}
                                                    <button
                                                        onClick={() => handleViewDetail(tdr)}
                                                        className="text-blue-600 hover:text-blue-800 p-1 rounded-full hover:bg-blue-50"
                                                        title="Détails"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    </button>

                                                    {/* Prévisualiser - Toujours visible */}
                                                    <button
                                                        onClick={() => handleViewDocument(tdr)}
                                                        className="text-indigo-600 hover:text-indigo-800 p-1 rounded-full hover:bg-indigo-50"
                                                        title="Prévisualiser le document"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                    </button>

                                                    {/* Modifier - UNIQUEMENT si le statut est BROUILLON */}
                                                    {tdr.statut === 'BROUILLON' && (
                                                        <button
                                                            onClick={() => { setEditingTdr(tdr); setShowModal(true); }}
                                                            className="text-green-600 hover:text-green-800 p-1 rounded-full hover:bg-green-50"
                                                            title="Modifier"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                            </svg>
                                                        </button>
                                                    )}

                                                    {/* Supprimer - UNIQUEMENT si le statut est BROUILLON */}
                                                    {tdr.statut === 'BROUILLON' && (
                                                        <button
                                                            onClick={() => handleDelete(tdr.id!)}
                                                            className="text-red-600 hover:text-red-800 p-1 rounded-full hover:bg-red-50"
                                                            title="Supprimer"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    )}

                                                    {/* Soumettre - UNIQUEMENT si le statut est SIGNE */}
                                                    {tdr.statut === 'SIGNE' && (
                                                        <button
                                                            onClick={() => handleSoumettreTdr(tdr)}
                                                            className="text-purple-600 hover:text-purple-800 p-1 rounded-full hover:bg-purple-50"
                                                            title="Soumettre aux destinataires"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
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

                        <Pagination
                            currentPage={currentPage}
                            totalItems={totalItems}
                            itemsPerPage={itemsPerPage}
                            onPageChange={setCurrentPage}
                            onItemsPerPageChange={setItemsPerPage}
                        />
                    </>
                )}
            </main>

            <Footer />

            {/* Modal de création/édition */}
            <TdrModal
                isOpen={showModal}
                onClose={() => { setShowModal(false); setEditingTdr(null); }}
                onSave={handleSave}
                editingTdr={editingTdr}
                loading={saving}
            />

            {/* Modal de Détail */}
            {showDetailModal && selectedTdrForDetail && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center rounded-t-xl">
                            <h2 className="text-xl font-bold text-white">📄 Détails du TDR</h2>
                            <button onClick={() => setShowDetailModal(false)} className="text-white hover:text-gray-200">✕</button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-500">Numéro</label>
                                    <p className="text-lg font-semibold">{selectedTdrForDetail.numero}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-500">Date</label>
                                    <p className="text-lg font-semibold">{new Date(selectedTdrForDetail.date).toLocaleDateString('fr-FR')}</p>
                                </div>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Titre</label>
                                <p className="text-lg font-semibold">{selectedTdrForDetail.titre}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Description</label>
                                <p className="text-gray-700">{selectedTdrForDetail.description || '-'}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Responsable</label>
                                <p className="text-lg font-semibold">{selectedTdrForDetail.responsable || '-'}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Statut</label>
                                {getStatutBadge(selectedTdrForDetail.statut)}
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Document</label>
                                {selectedTdrForDetail.documentUrl ? (
                                    <button
                                        onClick={() => {
                                            setShowDetailModal(false);
                                            handleViewDocument(selectedTdrForDetail);
                                        }}
                                        className="text-blue-600 hover:text-blue-800 font-medium"
                                    >
                                        📄 Voir le document
                                    </button>
                                ) : (
                                    <p className="text-gray-400">Aucun document</p>
                                )}
                            </div>
                            <div className="flex justify-end pt-4 border-t">
                                <button
                                    onClick={() => setShowDetailModal(false)}
                                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                                >
                                    Fermer
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de soumission aux destinataires */}
            {showSoumettreModal && selectedTdrForSoumission && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-indigo-700 px-6 py-4 flex justify-between items-center rounded-t-xl">
                            <h2 className="text-xl font-bold text-white">📧 Soumettre le TDR</h2>
                            <button onClick={() => setShowSoumettreModal(false)} className="text-white hover:text-gray-200">✕</button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Document</label>
                                <p className="text-gray-900 font-medium">{selectedTdrForSoumission.titre}</p>
                                <p className="text-sm text-gray-500">Réf: {selectedTdrForSoumission.numero}</p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Destinataires <span className="text-red-500">*</span>
                                </label>
                                <p className="text-xs text-gray-500 mb-2">
                                    Saisissez les noms des destinataires au format : <strong>NOM Prénom</strong> (ex: EKPE Cina)
                                </p>
                                <div className="space-y-2">
                                    {destinataires.map((nom, index) => (
                                        <div key={index} className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={nom}
                                                onChange={(e) => updateDestinataire(index, e.target.value)}
                                                placeholder="Ex: EKPE Cina"
                                                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                                            />
                                            {destinataires.length > 1 && (
                                                <button
                                                    onClick={() => removeDestinataire(index)}
                                                    className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                                                    title="Supprimer ce destinataire"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <button
                                    onClick={addDestinataire}
                                    className="mt-2 text-sm text-purple-600 hover:text-purple-800 font-medium flex items-center gap-1"
                                >
                                    <span className="text-lg">+</span> Ajouter un destinataire
                                </button>
                            </div>

                            <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-700">
                                <p className="font-medium">ℹ️ Information</p>
                                <p>Saisissez les noms des destinataires (format: <strong>NOM Prénom</strong>).</p>
                                <p>Les emails seront automatiquement recherchés dans la base de données.</p>
                                <p className="mt-1 text-xs text-blue-600">Si un email n'est pas trouvé, vous serez invité à le saisir.</p>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t">
                                <button
                                    onClick={() => setShowSoumettreModal(false)}
                                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                                >
                                    Annuler
                                </button>
                                <button
                                    onClick={handleSoumettreAvecDestinataires}
                                    disabled={soumissionLoading}
                                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-50"
                                >
                                    {soumissionLoading ? 'Envoi en cours...' : '📧 Soumettre'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal d'emails manquants */}
            {showEmailModal && Object.keys(missingEmails).length > 0 && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
                        <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-200">
                            <span className="text-2xl">📧</span>
                            <h3 className="text-lg font-bold text-gray-800">Emails manquants</h3>
                        </div>
                        <p className="text-sm text-gray-600 mb-4">
                            Les emails des personnes suivantes n'ont pas été trouvés dans la base de données.
                            Veuillez les saisir pour continuer la soumission.
                        </p>

                        <form onSubmit={(e) => {
                            e.preventDefault();
                            const formData = new FormData(e.currentTarget);
                            const emails: Record<string, string> = {};
                            Object.keys(missingEmails).forEach(key => {
                                const value = formData.get(key) as string;
                                if (value && value.trim()) {
                                    emails[key] = value.trim();
                                }
                            });
                            handleEmailModalSubmit(emails);
                        }}>
                            <div className="space-y-4 mb-6">
                                {Object.entries(missingEmails).map(([key, label]) => (
                                    <div key={key}>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            {label}
                                        </label>
                                        <input
                                            type="email"
                                            name={key}
                                            required
                                            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm"
                                            placeholder={`Email de ${label.replace('Destinataire: ', '')}`}
                                        />
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-end gap-3 pt-3 border-t border-gray-200">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowEmailModal(false);
                                        setCurrentDocIdForEmail(null);
                                        setMissingEmails({});
                                    }}
                                    className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
                                >
                                    Soumettre
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 🔥 Visualiseur de document TDR */}
            {showViewer && selectedTdrForView && (
                <TdrDocumentViewer
                    documentUrl={selectedTdrForView.documentUrl || ''}
                    documentFile={null}
                    signatureData={selectedTdrForView.signature || undefined}
                    cachetData={selectedTdrForView.cachet || undefined}
                    signatureRect={
                        selectedTdrForView.signatureX != null
                            ? {
                                x: selectedTdrForView.signatureX,
                                y: selectedTdrForView.signatureY ?? 0,
                                width: selectedTdrForView.signatureWidth ?? 150,
                                height: selectedTdrForView.signatureHeight ?? 80
                            }
                            : null
                    }
                    cachetRect={
                        selectedTdrForView.cachetX != null
                            ? {
                                x: selectedTdrForView.cachetX,
                                y: selectedTdrForView.cachetY ?? 0,
                                width: selectedTdrForView.cachetWidth ?? 120,
                                height: selectedTdrForView.cachetHeight ?? 120
                            }
                            : null
                    }
                    onSignatureSave={handleSignatureSave}
                    onCachetSave={handleCachetSave}
                    onSignatureFinalized={handleFinalizeSignature}
                    onClose={() => {
                        setShowViewer(false);
                        setSelectedTdrForView(null);
                    }}
                    statut={selectedTdrForView.statut}
                    // 🔥 CORRECTION: readonly = true si le statut est SIGNE OU CLOTURE
                    readonly={selectedTdrForView.statut === 'SIGNE' || selectedTdrForView.statut === 'CLOTURE'}
                />
            )}
        </div>
    );
}