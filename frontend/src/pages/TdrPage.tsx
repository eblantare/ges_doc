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
            setFormData({
                titre: '',
                numero: '',
                date: new Date().toISOString().split('T')[0],
                description: '',
                responsable: ''
            });
            setDocumentFile(null);
        }
    }, [editingTdr]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const data = new FormData();
        data.append('titre', formData.titre);
        data.append('numero', formData.numero);
        data.append('date', formData.date);
        data.append('description', formData.description);
        data.append('responsable', formData.responsable);
        if (documentFile) data.append('document', documentFile);
        onSave(data);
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
                        <label className="block text-sm font-medium text-gray-700 mb-2">Document scanné</label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                            onChange={(e) => setDocumentFile(e.target.files?.[0] || null)}
                            className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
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
                        <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                            Annuler
                        </button>
                        <button type="submit" disabled={loading} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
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

    // Filtres
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatut, setFilterStatut] = useState('');
    // 🔥 Un seul champ de date : le TDR n'a qu'une seule date, ça n'a pas de sens d'avoir
    // "début"/"fin" pour filtrer dessus. Filtre "ce jour précis".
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

    // 🔥 Ouvrir le visualiseur de document
    const handleViewDocument = (tdr: Tdr) => {
        if (!tdr.documentUrl) {
            toast.error('⚠️ Aucun document n\'est associé à ce TDR');
            return;
        }
        setSelectedTdrForView(tdr);
        setShowViewer(true);
    };

    // 🔥 Ouvrir le détail du TDR
    const handleViewDetail = (tdr: Tdr) => {
        setSelectedTdrForDetail(tdr);
        setShowDetailModal(true);
    };

    // 🔥 Sauvegarder la signature avec position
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

    // 🔥 Sauvegarder le cachet avec position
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

    // 🔥 Finalise réellement la signature côté serveur — appelé UNIQUEMENT au clic sur
    // "✅ Signer" dans le viewer (jamais pendant un simple glisser-déposer).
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
                                                    <button
                                                        onClick={() => handleViewDocument(tdr)}
                                                        className="text-indigo-600 hover:text-indigo-800 p-1 rounded-full hover:bg-indigo-50"
                                                        title="Prévisualiser le document"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        onClick={() => { setEditingTdr(tdr); setShowModal(true); }}
                                                        className="text-green-600 hover:text-green-800 p-1 rounded-full hover:bg-green-50"
                                                        title="Modifier"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(tdr.id!)}
                                                        className="text-red-600 hover:text-red-800 p-1 rounded-full hover:bg-red-50"
                                                        title="Supprimer"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                        </svg>
                                                    </button>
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
                    readonly={selectedTdrForView.statut === 'SIGNE'}
                />
            )}
        </div>
    );
}
