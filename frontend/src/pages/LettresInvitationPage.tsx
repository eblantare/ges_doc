// frontend/src/pages/LettresInvitationPage.tsx

import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { documentService, Document } from '@services/document.service';
import Pagination from '@components/Table/Pagination';
import { toast } from 'react-hot-toast';
import { AxiosError } from 'axios';

// Types pour les données du formulaire
interface InvitationFormData {
    reference: string;
    date: string;
    objet: string;
    description: string;
    responsable: string;
    statut: string;
}

interface MetaData {
    reference?: string;
    date?: string;
    objet?: string;
    description?: string;
    responsable?: string;
    statut?: string;
}

// Styles réutilisables (cohérents avec le reste de l'application)
const labelCls = 'block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5';
const inputCls = 'w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-colors';
const requiredMark = <span className="text-red-500 ml-0.5">*</span>;

// Modal de création/édition
const InvitationModal = ({
                             isOpen,
                             onClose,
                             onSave,
                             editingDocument,
                             loading
                         }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: FormData) => void;
    editingDocument?: Document | null;
    loading: boolean;
}) => {
    const [formData, setFormData] = useState<InvitationFormData>({
        reference: '',
        date: '',
        objet: '',
        description: '',
        responsable: '',
        statut: 'BROUILLON'
    });
    const [fichier, setFichier] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const resetForm = () => {
        setFormData({
            reference: '',
            date: new Date().toISOString().split('T')[0],
            objet: '',
            description: '',
            responsable: '',
            statut: 'BROUILLON'
        });
        setFichier(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    useEffect(() => {
        if (editingDocument) {
            let metaData: MetaData = {};
            try {
                if (editingDocument.contenu) {
                    metaData = JSON.parse(editingDocument.contenu) as MetaData;
                }
            } catch {
                // Ignorer les erreurs de parsing
            }

            setFormData({
                reference: editingDocument.reference || metaData.reference || '',
                date: metaData.date || editingDocument.dateCreation?.split('T')[0] || new Date().toISOString().split('T')[0],
                objet: editingDocument.titre || metaData.objet || '',
                description: editingDocument.description || metaData.description || '',
                responsable: metaData.responsable || '',
                statut: editingDocument.etat || 'BROUILLON'
            });
        } else {
            resetForm();
        }
    }, [editingDocument]);

    useEffect(() => {
        if (isOpen && !editingDocument) {
            resetForm();
        }
    }, [isOpen, editingDocument]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!editingDocument && !fichier) {
            toast.error('⚠️ Veuillez sélectionner un fichier');
            return;
        }

        const data = new FormData();
        const contentJson = JSON.stringify({
            reference: formData.reference,
            date: formData.date,
            objet: formData.objet,
            description: formData.description,
            responsable: formData.responsable,
            statut: formData.statut
        });

        data.append('data', contentJson);
        data.append('categorie', 'LETTRE_INVITATION');
        if (fichier) {
            data.append('file', fichier);
        }

        onSave(data);
        if (!editingDocument) {
            resetForm();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">

                {/* En-tête */}
                <div className="shrink-0 bg-gradient-to-r from-indigo-600 to-purple-700 px-5 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-base">📩</span>
                        <div>
                            <h2 className="text-base font-bold text-white leading-tight">
                                {editingDocument ? 'Modifier la lettre' : 'Nouvelle lettre d\'invitation'}
                            </h2>
                            <p className="text-[11px] text-indigo-100">
                                {editingDocument ? 'Mise à jour du document' : 'Renseignez les informations ci-dessous'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-7 h-7 flex items-center justify-center rounded-md text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                    >
                        ✕
                    </button>
                </div>

                {/* Corps scrollable */}
                <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
                    <div className="p-5 space-y-4">

                        {/* Bloc : identification */}
                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
                                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Identification</p>
                            </div>
                            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                                <div>
                                    <label className={labelCls}>Référence (N°){requiredMark}</label>
                                    <input
                                        type="text"
                                        value={formData.reference}
                                        onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                                        className={inputCls}
                                        placeholder="INV-2024-001"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className={labelCls}>Date{requiredMark}</label>
                                    <input
                                        type="date"
                                        value={formData.date}
                                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                        className={inputCls}
                                        required
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelCls}>Objet{requiredMark}</label>
                                    <input
                                        type="text"
                                        value={formData.objet}
                                        onChange={(e) => setFormData({ ...formData, objet: e.target.value })}
                                        className={inputCls}
                                        placeholder="Objet de la lettre d'invitation"
                                        required
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelCls}>Responsable{requiredMark}</label>
                                    <input
                                        type="text"
                                        value={formData.responsable}
                                        onChange={(e) => setFormData({ ...formData, responsable: e.target.value })}
                                        className={inputCls}
                                        placeholder="Nom du responsable"
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Bloc : description */}
                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
                                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Description</p>
                            </div>
                            <div className="p-4">
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    className={`${inputCls} resize-y`}
                                    rows={3}
                                    placeholder="Description détaillée..."
                                />
                            </div>
                        </div>

                        {/* Bloc : fichier */}
                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
                                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Pièce jointe{requiredMark}</p>
                            </div>
                            <div className="p-4">
                                <label
                                    htmlFor="lettre-fichier-upload"
                                    className="flex items-center gap-3 w-full border-2 border-dashed border-gray-300 rounded-lg py-4 px-4 cursor-pointer hover:border-indigo-500 hover:bg-indigo-50/30 transition-colors"
                                >
                                    <span className="w-9 h-9 shrink-0 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                        </svg>
                                    </span>
                                    <span className="flex-1 min-w-0">
                                        <span className="block text-sm font-medium text-gray-700">Cliquez pour sélectionner un fichier</span>
                                        <span className="block text-xs text-gray-400">PDF, DOCX, DOC, PNG ou JPG</span>
                                    </span>
                                    <input
                                        id="lettre-fichier-upload"
                                        ref={fileInputRef}
                                        type="file"
                                        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0] || null;
                                            setFichier(file);
                                            if (file) {
                                                toast.success(`📁 ${file.name} sélectionné`);
                                            }
                                        }}
                                        className="hidden"
                                        required={!editingDocument}
                                    />
                                </label>

                                {fichier && (
                                    <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-lg text-xs font-medium mt-3">
                                        <span>✅</span>
                                        <span className="truncate flex-1">{fichier.name}</span>
                                        <span className="text-emerald-600 shrink-0">({(fichier.size / 1024).toFixed(1)} KB)</span>
                                    </div>
                                )}

                                {editingDocument?.cheminFichierOriginal && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';
                                            const fullUrl = editingDocument.cheminFichierOriginal?.startsWith('http')
                                                ? editingDocument.cheminFichierOriginal
                                                : `${API_BASE_URL}${editingDocument.cheminFichierOriginal}`;
                                            window.open(fullUrl, '_blank');
                                        }}
                                        className="mt-3 text-indigo-600 hover:text-indigo-800 hover:underline text-xs font-medium flex items-center gap-1"
                                    >
                                        📄 Voir le document actuel
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Pied de formulaire */}
                    <div className="sticky bottom-0 bg-white border-t border-gray-200 px-5 py-3 flex justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={() => {
                                resetForm();
                                onClose();
                            }}
                            className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {loading ? 'Enregistrement...' : (editingDocument ? 'Modifier' : 'Enregistrer')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// Modal de soumission aux destinataires
const SoumettreModal = ({
                            isOpen,
                            onClose,
                            onSoumettre,
                            loading,
                            documentTitle
                        }: {
    isOpen: boolean;
    onClose: () => void;
    onSoumettre: (destinataires: string[]) => void;
    loading: boolean;
    documentTitle: string;
}) => {
    const [destinataires, setDestinataires] = useState<string[]>(['']);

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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const nomsValides = destinataires.filter(nom => nom.trim() !== '');
        if (nomsValides.length === 0) {
            toast.error('⚠️ Veuillez saisir au moins un destinataire');
            return;
        }
        onSoumettre(nomsValides);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden flex flex-col">

                <div className="shrink-0 bg-gradient-to-r from-indigo-600 to-purple-700 px-5 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-base">📧</span>
                        <h2 className="text-base font-bold text-white leading-tight">Soumettre la lettre</h2>
                    </div>
                    <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-md text-white/80 hover:text-white hover:bg-white/10 transition-colors">✕</button>
                </div>

                <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
                    <div className="p-5 space-y-4">
                        <div className="bg-gray-50 border border-gray-200 rounded-lg px-3.5 py-2.5">
                            <p className={labelCls + ' mb-0.5'}>Document</p>
                            <p className="text-sm font-semibold text-gray-800 truncate">{documentTitle}</p>
                        </div>

                        <div>
                            <label className={labelCls}>Destinataires{requiredMark}</label>
                            <p className="text-xs text-gray-500 mb-2.5">
                                Format attendu : <span className="font-mono bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">NOM Prénom</span> (ex. EKPE Cina)
                            </p>
                            <div className="space-y-2">
                                {destinataires.map((nom, index) => (
                                    <div key={index} className="flex items-center gap-2">
                                        <span className="flex items-center justify-center w-7 h-7 shrink-0 rounded-full bg-indigo-50 text-indigo-600 text-xs font-semibold">
                                            {index + 1}
                                        </span>
                                        <input
                                            type="text"
                                            value={nom}
                                            onChange={(e) => updateDestinataire(index, e.target.value)}
                                            placeholder="Ex: EKPE Cina"
                                            className={`${inputCls} flex-1`}
                                        />
                                        {destinataires.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeDestinataire(index)}
                                                className="w-8 h-8 shrink-0 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Supprimer ce destinataire"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={addDestinataire}
                                className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800 border border-indigo-200 hover:border-indigo-300 bg-indigo-50/50 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors"
                            >
                                <span className="text-sm leading-none">+</span> Ajouter un destinataire
                            </button>
                        </div>

                        <div className="flex gap-2.5 bg-blue-50 border border-blue-100 p-3 rounded-lg text-xs text-blue-800">
                            <span className="shrink-0">ℹ️</span>
                            <div className="space-y-0.5">
                                <p>Les emails seront automatiquement recherchés dans la base de données.</p>
                                <p className="text-blue-600">Si un email n'est pas trouvé, vous serez invité à le saisir.</p>
                            </div>
                        </div>
                    </div>

                    <div className="sticky bottom-0 bg-white border-t border-gray-200 px-5 py-3 flex justify-end gap-2.5">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors">
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {loading ? 'Envoi en cours...' : '📧 Soumettre'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// Modal d'emails manquants
const EmailModal = ({
                        isOpen,
                        onClose,
                        onSubmit,
                        missingEmails,
                        loading
                    }: {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (emails: Record<string, string>) => void;
    missingEmails: Record<string, string>;
    loading: boolean;
}) => {
    if (!isOpen || Object.keys(missingEmails).length === 0) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden flex flex-col">

                <div className="shrink-0 bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-base">📧</span>
                        <h3 className="text-base font-bold text-white leading-tight">Emails manquants</h3>
                    </div>
                    <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-md text-white/80 hover:text-white hover:bg-white/10 transition-colors">✕</button>
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        const emails: Record<string, string> = {};
                        Object.keys(missingEmails).forEach(key => {
                            const value = formData.get(key) as string;
                            if (value && value.trim()) {
                                emails[key] = value.trim();
                            }
                        });
                        onSubmit(emails);
                    }}
                    className="overflow-y-auto flex-1"
                >
                    <div className="p-5">
                        <p className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3.5 py-2.5 mb-4">
                            Les emails des personnes suivantes n'ont pas été trouvés dans la base de données.
                            Veuillez les saisir pour continuer la soumission.
                        </p>

                        <div className="space-y-3">
                            {Object.entries(missingEmails).map(([key, label]) => (
                                <div key={key}>
                                    <label className={labelCls}>{label}</label>
                                    <input
                                        type="email"
                                        name={key}
                                        required
                                        className={inputCls}
                                        placeholder={`Email de ${label.replace('Destinataire: ', '')}`}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="sticky bottom-0 bg-white border-t border-gray-200 px-5 py-3 flex justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {loading ? 'Envoi...' : 'Soumettre'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// Interface pour les données des documents dans la liste
interface DocumentListItem {
    id: number;
    reference: string;
    titre: string;
    etat: string;
    dateCreation: string;
    contenu?: string;
    cheminFichierOriginal?: string;
    _objet?: string;
    _responsable?: string;
    _date?: string;
}

export default function LettresInvitationPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [documents, setDocuments] = useState<DocumentListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatut, setFilterStatut] = useState('');
    const [filterDate, setFilterDate] = useState('');

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const [showModal, setShowModal] = useState(false);
    const [editingDocument, setEditingDocument] = useState<Document | null>(null);

    const [showSoumettreModal, setShowSoumettreModal] = useState(false);
    const [selectedDocumentForSoumission, setSelectedDocumentForSoumission] = useState<Document | null>(null);
    const [soumissionLoading, setSoumissionLoading] = useState(false);

    const [showEmailModal, setShowEmailModal] = useState(false);
    const [missingEmails, setMissingEmails] = useState<Record<string, string>>({});
    const [currentDocIdForEmail, setCurrentDocIdForEmail] = useState<number | null>(null);
    const [destinatairesOriginaux, setDestinatairesOriginaux] = useState<string[]>([]);

    const loadDocuments = useCallback(async () => {
        try {
            setLoading(true);
            const data = await documentService.getAllDocuments();
            const filtered = data
                .filter(doc =>
                    doc.categorie === 'LETTRE_INVITATION' ||
                    doc.categorie === 'INVITATION'
                )
                .map(doc => {
                    let metaData: MetaData = {};
                    try {
                        if (doc.contenu) {
                            metaData = JSON.parse(doc.contenu) as MetaData;
                        }
                    } catch {
                        // Ignorer les erreurs de parsing
                    }
                    return {
                        ...doc,
                        _objet: metaData.objet || doc.titre || '',
                        _responsable: metaData.responsable || '',
                        _date: metaData.date || doc.dateCreation?.split('T')[0] || ''
                    };
                });
            setDocuments(filtered);
            setError('');
        } catch (err) {
            console.error('Erreur de chargement:', err);
            setError('Erreur lors du chargement des documents');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        loadDocuments();
    }, [isAuthenticated, navigate, loadDocuments]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterStatut, filterDate]);

    const handleSave = async (data: FormData) => {
        try {
            setSaving(true);
            if (editingDocument) {
                await documentService.updateDocument(editingDocument.id!, data);
                toast.success('✅ Lettre d\'invitation modifiée avec succès');
            } else {
                await documentService.createLettreInvitation(data);
                toast.success('✅ Lettre d\'invitation créée avec succès');
            }
            setShowModal(false);
            setEditingDocument(null);
            await loadDocuments();
        } catch (err) {
            console.error('Erreur:', err);
            toast.error('❌ Erreur lors de l\'enregistrement');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
            return;
        }
        try {
            await documentService.deleteDocument(id);
            toast.success('✅ Document supprimé avec succès');
            await loadDocuments();
        } catch (err) {
            console.error('Erreur de suppression:', err);
            toast.error('❌ Erreur lors de la suppression');
        }
    };

    const handleSoumettre = (doc: Document) => {
        if (doc.etat !== 'BROUILLON') {
            toast.error('⚠️ Seuls les documents en brouillon peuvent être soumis');
            return;
        }
        setSelectedDocumentForSoumission(doc);
        setDestinatairesOriginaux([]);
        setShowSoumettreModal(true);
    };

    const handleSoumettreAvecDestinataires = async (destinataires: string[]) => {
        if (!selectedDocumentForSoumission?.id) return;

        setDestinatairesOriginaux([...destinataires]);
        setSoumissionLoading(true);

        try {
            await documentService.soumettreWorkflow(selectedDocumentForSoumission.id, destinataires);
            toast.success('✅ Lettre d\'invitation soumise avec succès');
            setShowSoumettreModal(false);
            setSelectedDocumentForSoumission(null);
            await loadDocuments();
        } catch (err) {
            console.error('Erreur soumission:', err);

            if (err instanceof AxiosError && err.response?.status === 400) {
                const responseData = err.response?.data as { message?: string; data?: Record<string, string> };
                if (responseData?.message === 'EMAILS_MANQUANTS' && responseData?.data) {
                    const missingData = responseData.data;
                    if (Object.keys(missingData).length > 0) {
                        setMissingEmails(missingData);
                        setCurrentDocIdForEmail(selectedDocumentForSoumission.id);
                        setShowEmailModal(true);
                        setShowSoumettreModal(false);
                        toast.success('📧 Veuillez saisir les emails manquants');
                        setSoumissionLoading(false);
                        return;
                    }
                }
            }
            toast.error('❌ Erreur lors de la soumission');
        } finally {
            setSoumissionLoading(false);
        }
    };

    const handleEmailModalSubmit = async (emails: Record<string, string>) => {
        if (currentDocIdForEmail === null) return;

        const nomsOriginaux = destinatairesOriginaux.length > 0 ? destinatairesOriginaux : [];
        const tousLesDestinataires: string[] = [];
        const emailValues = Object.values(emails)
            .filter(email => email && email.trim() !== '')
            .map(email => email.trim());

        let emailIndex = 0;
        for (const nom of nomsOriginaux) {
            const key = `destinataire_${emailIndex}`;
            if (emails[key] && emails[key].trim()) {
                tousLesDestinataires.push(emails[key].trim());
            } else {
                tousLesDestinataires.push(nom);
            }
            emailIndex++;
        }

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
            await documentService.soumettreWorkflow(currentDocIdForEmail, tousLesDestinataires);
            toast.success('✅ Lettre d\'invitation soumise avec succès !');
            setCurrentDocIdForEmail(null);
            setMissingEmails({});
            setDestinatairesOriginaux([]);
            await loadDocuments();
        } catch (err) {
            console.error('Erreur soumission:', err);
            toast.error('❌ Erreur lors de la soumission');
        } finally {
            setSoumissionLoading(false);
        }
    };

    const getEtatBadge = (etat: string) => {
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-700 ring-1 ring-gray-200',
            'SOUMIS': 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
        };
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'SOUMIS': 'Soumis'
        };
        return (
            <span className={`px-2.5 py-0.5 inline-flex text-xs font-semibold rounded-full ${colors[etat] || 'bg-gray-100 text-gray-700'}`}>
                {labels[etat] || etat}
            </span>
        );
    };

    const filteredDocuments = documents.filter(doc => {
        const matchSearch = doc._objet?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            doc.reference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            doc._responsable?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            false;

        const matchStatut = !filterStatut || doc.etat === filterStatut;
        const matchDate = !filterDate || (doc._date && doc._date.startsWith(filterDate));

        return matchSearch && matchStatut && matchDate;
    });

    const totalItems = filteredDocuments.length;
    const paginatedDocuments = filteredDocuments.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const statutOptions = ['BROUILLON', 'SOUMIS'];

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-5 w-full">

                {/* En-tête de page */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-lg">
                            📩
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-gray-900 leading-tight">Lettres d'invitation</h1>
                            <p className="text-xs text-gray-500">{totalItems} document(s) trouvé(s)</p>
                        </div>
                    </div>
                    <button
                        onClick={() => {
                            setEditingDocument(null);
                            setShowModal(true);
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-lg flex items-center gap-1.5 text-sm font-medium shadow-sm transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Nouvelle lettre
                    </button>
                </div>

                {/* Filtres */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                            <input
                                type="text"
                                placeholder="Titre, référence, responsable..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                            />
                        </div>
                        <select
                            value={filterStatut}
                            onChange={(e) => setFilterStatut(e.target.value)}
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 focus:bg-white outline-none transition-colors cursor-pointer"
                        >
                            <option value="">Tous les statuts</option>
                            {statutOptions.map((s) => (
                                <option key={s} value={s}>
                                    {s === 'BROUILLON' ? 'Brouillon' : 'Soumis'}
                                </option>
                            ))}
                        </select>
                        <input
                            type="date"
                            value={filterDate}
                            onChange={(e) => setFilterDate(e.target.value)}
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                        />
                    </div>
                    <div className="flex justify-end mt-3">
                        <button
                            onClick={() => {
                                setSearchTerm('');
                                setFilterStatut('');
                                setFilterDate('');
                            }}
                            className="px-3 py-1.5 text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors"
                        >
                            🔄 Réinitialiser
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-2.5 rounded-r-lg text-sm flex items-center gap-2">
                        <span>⚠️</span>
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-3"></div>
                        <p className="text-gray-500 text-sm font-medium">Chargement des documents...</p>
                    </div>
                ) : filteredDocuments.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
                        <div className="bg-gray-50 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
                            <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <h3 className="text-sm font-semibold text-gray-700">Aucune lettre d'invitation</h3>
                        <button
                            onClick={() => {
                                setEditingDocument(null);
                                setShowModal(true);
                            }}
                            className="mt-2 text-indigo-600 hover:text-indigo-800 font-medium text-sm hover:underline"
                        >
                            + Créer votre première lettre d'invitation
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Tableau — colonnes et lignes clairement délimitées */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full border-collapse">
                                    <thead>
                                    <tr className="bg-indigo-50 border-b border-gray-200">
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-indigo-100">Référence</th>
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-indigo-100">Objet</th>
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-indigo-100">Responsable</th>
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-indigo-100">Date</th>
                                        <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-600 uppercase tracking-wider border-r border-indigo-100">Statut</th>
                                        <th className="px-4 py-2.5 text-right text-[11px] font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                                    </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                    {paginatedDocuments.map((doc, idx) => (
                                        <tr
                                            key={doc.id}
                                            className={`hover:bg-indigo-50/40 transition-colors ${idx % 2 === 1 ? 'bg-gray-50/60' : 'bg-white'}`}
                                        >
                                            <td className="px-4 py-2.5 whitespace-nowrap text-sm font-medium text-gray-900 border-r border-gray-100">
                                                {doc.reference || '-'}
                                            </td>
                                            <td className="px-4 py-2.5 text-sm text-gray-700 border-r border-gray-100 max-w-xs truncate">
                                                {doc._objet || '-'}
                                            </td>
                                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700 border-r border-gray-100">
                                                {doc._responsable || '-'}
                                            </td>
                                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-500 border-r border-gray-100">
                                                {doc._date ? new Date(doc._date).toLocaleDateString('fr-FR') : '-'}
                                            </td>
                                            <td className="px-4 py-2.5 whitespace-nowrap border-r border-gray-100">
                                                {getEtatBadge(doc.etat)}
                                            </td>
                                            <td className="px-4 py-2.5 whitespace-nowrap text-right text-sm font-medium">
                                                <div className="flex justify-end gap-1">
                                                    <button
                                                        onClick={() => navigate(`/documents/${doc.id}`)}
                                                        className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors"
                                                        title="Voir"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    </button>
                                                    {doc.etat === 'BROUILLON' && (
                                                        <>
                                                            <button
                                                                onClick={() => {
                                                                    setEditingDocument(doc as Document);
                                                                    setShowModal(true);
                                                                }}
                                                                className="p-1.5 text-green-600 hover:text-green-800 hover:bg-green-50 rounded-lg transition-colors"
                                                                title="Modifier"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                                </svg>
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(doc.id)}
                                                                className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                                                                title="Supprimer"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                            <button
                                                                onClick={() => handleSoumettre(doc as Document)}
                                                                className="p-1.5 text-purple-600 hover:text-purple-800 hover:bg-purple-50 rounded-lg transition-colors"
                                                                title="Soumettre"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                                                </svg>
                                                            </button>
                                                        </>
                                                    )}
                                                    {doc.etat === 'SOUMIS' && (
                                                        <button
                                                            onClick={() => navigate(`/documents/${doc.id}`)}
                                                            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                                                            title="Voir"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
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

            <InvitationModal
                isOpen={showModal}
                onClose={() => {
                    setShowModal(false);
                    setEditingDocument(null);
                }}
                onSave={handleSave}
                editingDocument={editingDocument}
                loading={saving}
            />

            <SoumettreModal
                isOpen={showSoumettreModal}
                onClose={() => {
                    setShowSoumettreModal(false);
                    setSelectedDocumentForSoumission(null);
                }}
                onSoumettre={handleSoumettreAvecDestinataires}
                loading={soumissionLoading}
                documentTitle={selectedDocumentForSoumission?.titre || ''}
            />

            <EmailModal
                isOpen={showEmailModal}
                onClose={() => {
                    setShowEmailModal(false);
                    setCurrentDocIdForEmail(null);
                    setMissingEmails({});
                }}
                onSubmit={handleEmailModalSubmit}
                missingEmails={missingEmails}
                loading={soumissionLoading}
            />
        </div>
    );
}