// frontend/src/pages/CouriersDepartPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Layout/Header';
import Footer from '../components/Layout/Footer';
import { documentService, Document } from '../services/document.service';
import Pagination from '../components/Table/Pagination';

interface CourierDepart {
    id: number;
    dateDepart: string;
    dateCorrespondance: string;
    numeroCorrespondance: string;
    destinataire: string;
    objet: string;
    serviceEmetteur: string;
    statut: 'BROUILLON' | 'ENVOYE' | 'RECU' | 'CLOTURE';
    dateCreation: string;
    categorie?: string;
    cheminFichierOriginal?: string;
    accuseReception?: string;
}

interface CourierDepartFormData {
    dateDepart: string;
    dateCorrespondance: string;
    numeroCorrespondance: string;
    destinataire: string;
    objet: string;
    serviceEmetteur: string;
    fichier?: File | null;
}

// ============================================================
// MODAL DE DÉTAIL - CORRIGÉ (vidage des données à la fermeture)
// ============================================================
const DetailModal = ({
                         isOpen,
                         onClose,
                         courier
                     }: {
    isOpen: boolean;
    onClose: () => void;
    courier: CourierDepart | null;
}) => {
    const [loading, setLoading] = useState(false);
    const [courrierEnvoye, setCourrierEnvoye] = useState<{ nom: string; url: string } | null>(null);
    const [courrierRecu, setCourrierRecu] = useState<{ nom: string; url: string } | null>(null);

    // 🔥 Réinitialiser les données quand le modal se ferme
    useEffect(() => {
        if (!isOpen) {
            setCourrierEnvoye(null);
            setCourrierRecu(null);
            setLoading(false);
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || !courier) {
            setCourrierEnvoye(null);
            setCourrierRecu(null);
            return;
        }

        const loadFichiers = async () => {
            setLoading(true);
            setCourrierEnvoye(null);
            setCourrierRecu(null);

            try {
                const doc = await documentService.getDocumentById(courier.id);
                console.log('📄 Document complet:', doc);

                // 🔥 Récupérer le nom original du fichier depuis le contenu
                let nomFichierOriginal = '';
                let accuseReception = '';
                let serviceEmetteur = '';

                try {
                    if (doc.contenu) {
                        const contenu = JSON.parse(doc.contenu);
                        if (contenu?.nomFichierOriginal) {
                            nomFichierOriginal = contenu.nomFichierOriginal;
                        }
                        if (contenu?.accuseReception) {
                            accuseReception = contenu.accuseReception;
                        }
                        if (contenu?.serviceEmetteur) {
                            serviceEmetteur = contenu.serviceEmetteur;
                        }
                    }
                } catch {
                    console.log('Pas de contenu parsable');
                }

                // 🔥 Utiliser le nom original s'il existe
                let nomFichier = nomFichierOriginal;
                if (!nomFichier && doc.cheminFichierOriginal) {
                    // Fallback : extraire du chemin
                    nomFichier = doc.cheminFichierOriginal.split('\\').pop() || doc.cheminFichierOriginal.split('/').pop() || 'Courrier envoyé';
                }

                if (nomFichier) {
                    // 🔥 Passer le nom original comme paramètre pour le téléchargement
                    setCourrierEnvoye({
                        nom: nomFichier,
                        url: `/api/documents/${courier.id}/download?filename=${encodeURIComponent(nomFichier)}`
                    });
                }

                // Courrier reçu (accusé de réception)
                if (courier.statut === 'RECU') {
                    const nomAccuse = courier.accuseReception || accuseReception;
                    if (nomAccuse) {
                        setCourrierRecu({
                            nom: nomAccuse,
                            url: `/api/documents/${courier.id}/download?type=accuse&filename=${encodeURIComponent(nomAccuse)}`
                        });
                    }
                }

            } catch (error) {
                console.error('Erreur de chargement:', error);
            } finally {
                setLoading(false);
            }
        };

        loadFichiers();
    }, [isOpen, courier]);

    const handleDownload = (url: string, nom: string) => {
        // 🔥 Utiliser le nom original pour le téléchargement
        const link = document.createElement('a');
        link.href = url;
        link.download = nom; // Le nom original du fichier
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (!isOpen || !courier) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center rounded-t-xl">
                    <h2 className="text-xl font-bold text-white">📄 Détail du courrier</h2>
                    <button type="button" onClick={onClose} className="text-white hover:text-gray-200 text-xl">✕</button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Informations générales */}
                    <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                        <div>
                            <p className="text-xs text-gray-500">N° Correspondance</p>
                            <p className="font-semibold">{courier.numeroCorrespondance}</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">Statut</p>
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                courier.statut === 'BROUILLON' ? 'bg-gray-100 text-gray-800' :
                                    courier.statut === 'ENVOYE' ? 'bg-blue-100 text-blue-800' :
                                        courier.statut === 'RECU' ? 'bg-green-100 text-green-800' :
                                            'bg-gray-100 text-gray-800'
                            }`}>
                                {courier.statut === 'BROUILLON' ? 'Brouillon' :
                                    courier.statut === 'ENVOYE' ? 'Envoyé' :
                                        courier.statut === 'RECU' ? 'Reçu' : 'Clôturé'}
                            </span>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">Date départ</p>
                            <p className="font-semibold">{new Date(courier.dateDepart).toLocaleDateString('fr-FR')}</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">Date correspondance</p>
                            <p className="font-semibold">{new Date(courier.dateCorrespondance).toLocaleDateString('fr-FR')}</p>
                        </div>
                        <div className="col-span-2">
                            <p className="text-xs text-gray-500">Destinataire</p>
                            <p className="font-semibold">{courier.destinataire}</p>
                        </div>
                        <div className="col-span-2">
                            <p className="text-xs text-gray-500">Objet</p>
                            <p className="font-semibold">{courier.objet}</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">Service émetteur</p>
                            <p className="font-semibold">{courier.serviceEmetteur}</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">Date création</p>
                            <p className="font-semibold">{new Date(courier.dateCreation).toLocaleDateString('fr-FR')}</p>
                        </div>
                    </div>

                    {/* Courrier envoyé */}
                    <div className="border-t pt-4">
                        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                            <span className="text-blue-600">📤</span> Courrier envoyé
                        </h3>
                        {loading ? (
                            <div className="text-center py-4 text-gray-500">Chargement...</div>
                        ) : courrierEnvoye ? (
                            <div className="flex items-center justify-between bg-blue-50 p-3 rounded-lg border border-blue-200">
                                <div className="flex items-center gap-3">
                                    <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                    </svg>
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">{courrierEnvoye.nom}</p>
                                        <p className="text-xs text-gray-500">PDF, Word ou Image</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDownload(courrierEnvoye.url, courrierEnvoye.nom)}
                                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors flex items-center gap-1"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                    Télécharger
                                </button>
                            </div>
                        ) : (
                            <div className="text-center py-4 text-gray-400 bg-gray-50 rounded-lg">
                                Aucun fichier joint
                            </div>
                        )}
                    </div>

                    {/* Courrier reçu (Accusé de réception) */}
                    <div className="border-t pt-4">
                        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                            <span className="text-green-600">📬</span> Courrier reçu (Accusé de réception)
                        </h3>
                        {loading ? (
                            <div className="text-center py-4 text-gray-500">Chargement...</div>
                        ) : courrierRecu ? (
                            <div className="flex items-center justify-between bg-green-50 p-3 rounded-lg border border-green-200">
                                <div className="flex items-center gap-3">
                                    <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">{courrierRecu.nom}</p>
                                        <p className="text-xs text-gray-500">PDF, Word ou Image</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDownload(courrierRecu.url, courrierRecu.nom)}
                                    className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors flex items-center gap-1"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                    Télécharger
                                </button>
                            </div>
                        ) : (
                            <div className="text-center py-4 text-gray-400 bg-gray-50 rounded-lg">
                                {courier.statut === 'RECU' ? (
                                    <div className="flex flex-col items-center gap-2">
                                        <span>Accusé de réception non disponible</span>
                                        <span className="text-xs text-gray-400">Le document reçu n'a pas été rattaché</span>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-2">
                                        <span>En attente de l'accusé de réception</span>
                                        <span className="text-xs text-gray-400">Le courrier n'a pas encore été reçu</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="border-t pt-4 flex justify-end">
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500">Statut :</span>
                            <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                                courier.statut === 'BROUILLON' ? 'bg-gray-100 text-gray-800' :
                                    courier.statut === 'ENVOYE' ? 'bg-blue-100 text-blue-800' :
                                        courier.statut === 'RECU' ? 'bg-green-100 text-green-800' :
                                            'bg-gray-100 text-gray-800'
                            }`}>
                                {courier.statut === 'BROUILLON' ? 'Brouillon' :
                                    courier.statut === 'ENVOYE' ? 'Envoyé' :
                                        courier.statut === 'RECU' ? 'Reçu' : 'Clôturé'}
                            </span>
                            {courier.statut === 'RECU' && (
                                <span className="text-xs text-green-600 flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                    AR reçu
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button onClick={onClose} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors">
                            Fermer
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// ============================================================
// MODAL DE RATTACHEMENT DE L'ACCUSÉ DE RÉCEPTION
// ============================================================
const AccuseReceptionModal = ({
                                  isOpen,
                                  onClose,
                                  onSave,
                                  courierId,
                                  courierNumero
                              }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (id: number, file: File) => void;
    courierId: number | null;
    courierNumero: string;
}) => {
    const [fichier, setFichier] = useState<File | null>(null);
    const [error, setError] = useState('');

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const maxSize = 50 * 1024 * 1024;
            if (file.size > maxSize) {
                setError(`❌ Le fichier est trop volumineux (${(file.size / 1024 / 1024).toFixed(2)} MB). Taille maximale : 50 MB.`);
                e.target.value = '';
                setFichier(null);
                return;
            }
            setError('');
            setFichier(file);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!fichier) {
            setError('❌ Veuillez sélectionner un fichier.');
            return;
        }
        if (courierId) {
            onSave(courierId, fichier);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
                <div className="sticky top-0 bg-gradient-to-r from-green-600 to-emerald-700 px-6 py-4 flex justify-between items-center rounded-t-xl">
                    <h2 className="text-xl font-bold text-white">📬 Rattacher l'accusé de réception</h2>
                    <button type="button" onClick={onClose} className="text-white hover:text-gray-200 text-xl">✕</button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="text-sm text-gray-600">
                        <p>Courrier : <span className="font-semibold">{courierNumero}</span></p>
                        <p className="text-xs text-gray-500 mt-1">Joignez le document reçu du destinataire pour confirmer la réception.</p>
                    </div>

                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-green-400 transition-colors">
                        <input
                            type="file"
                            onChange={handleFileChange}
                            className="w-full"
                            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                        />
                        <p className="text-xs text-gray-500 mt-2">PDF, Word, Images (max 50MB)</p>
                    </div>

                    {fichier && (
                        <div className="flex items-center gap-2 text-green-600 text-sm bg-green-50 p-2 rounded-lg">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{fichier.name}</span>
                            <span className="text-xs text-gray-500">({(fichier.size / 1024).toFixed(2)} KB)</span>
                        </div>
                    )}

                    {error && (
                        <div className="text-red-500 text-sm bg-red-50 p-2 rounded-lg">{error}</div>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                            Annuler
                        </button>
                        <button type="submit" className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Rattacher et valider
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// ============================================================
// MODAL DE CRÉATION/ÉDITION
// ============================================================
const CourierDepartModal = ({
                                isOpen,
                                onClose,
                                onSave,
                                editingCourier
                            }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: CourierDepartFormData) => void;
    editingCourier?: CourierDepart | null;
}) => {
    const [formData, setFormData] = useState({
        dateDepart: '',
        dateCorrespondance: '',
        numeroCorrespondance: '',
        destinataire: '',
        objet: '',
        serviceEmetteur: ''
    });
    const [fichier, setFichier] = useState<File | null>(null);

    useEffect(() => {
        if (editingCourier) {
            setFormData({
                dateDepart: editingCourier.dateDepart || '',
                dateCorrespondance: editingCourier.dateCorrespondance || '',
                numeroCorrespondance: editingCourier.numeroCorrespondance || '',
                destinataire: editingCourier.destinataire || '',
                objet: editingCourier.objet || '',
                serviceEmetteur: editingCourier.serviceEmetteur || ''
            });
        } else {
            setFormData({
                dateDepart: new Date().toISOString().split('T')[0],
                dateCorrespondance: '',
                numeroCorrespondance: '',
                destinataire: '',
                objet: '',
                serviceEmetteur: ''
            });
        }
    }, [editingCourier]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ ...formData, fichier });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center rounded-t-xl">
                    <h2 className="text-xl font-bold text-white">
                        {editingCourier ? 'Modifier le courrier départ' : 'Nouveau courrier départ'}
                    </h2>
                    <button type="button" onClick={onClose} className="text-white hover:text-gray-200 text-xl">✕</button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date départ *</label>
                            <input
                                type="date"
                                value={formData.dateDepart}
                                onChange={(e) => setFormData({ ...formData, dateDepart: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date correspondance *</label>
                            <input
                                type="date"
                                value={formData.dateCorrespondance}
                                onChange={(e) => setFormData({ ...formData, dateCorrespondance: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">N° correspondance *</label>
                            <input
                                type="text"
                                value={formData.numeroCorrespondance}
                                onChange={(e) => setFormData({ ...formData, numeroCorrespondance: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Ex: 2024/001/PNLP"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Service émetteur *</label>
                            <input
                                type="text"
                                value={formData.serviceEmetteur}
                                onChange={(e) => setFormData({ ...formData, serviceEmetteur: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Ex: PNLP, DLMPSP, DGAS..."
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Destinataire *</label>
                        <input
                            type="text"
                            value={formData.destinataire}
                            onChange={(e) => setFormData({ ...formData, destinataire: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Nom du destinataire"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Objet *</label>
                        <input
                            type="text"
                            value={formData.objet}
                            onChange={(e) => setFormData({ ...formData, objet: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Objet du courrier"
                            required
                        />
                    </div>

                    <div className="border-t pt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">📎 Fichier joint</label>
                        <input
                            type="file"
                            onChange={(e) => setFichier(e.target.files?.[0] || null)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            accept=".pdf,.doc,.docx,.png,.jpg"
                        />
                        <p className="text-xs text-gray-500 mt-1">PDF, Word, Images (max 50MB)</p>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
                        <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg">
                            {editingCourier ? 'Modifier' : 'Enregistrer'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// ============================================================
// PAGE PRINCIPALE
// ============================================================
export default function CouriersDepartPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();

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

    console.log('👤 RÔLES PAGE DÉPART:', { isSecretariat, isCoordinateur });

    const [couriers, setCouriers] = useState<CourierDepart[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingCourier, setEditingCourier] = useState<CourierDepart | null>(null);

    const [showAccuseModal, setShowAccuseModal] = useState(false);
    const [selectedCourierId, setSelectedCourierId] = useState<number | null>(null);
    const [selectedCourierNumero, setSelectedCourierNumero] = useState('');

    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedCourierDetail, setSelectedCourierDetail] = useState<CourierDepart | null>(null);

    // Filtres
    const [searchDestinataire, setSearchDestinataire] = useState('');
    const [searchObjet, setSearchObjet] = useState('');
    const [searchService, setSearchService] = useState('');
    const [searchStatut, setSearchStatut] = useState('');
    const [searchMois, setSearchMois] = useState('');
    const [searchAnnee, setSearchAnnee] = useState('');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const loadCouriers = useCallback(async () => {
        try {
            setLoading(true);
            const data: Document[] = await documentService.getAllDocuments();
            console.log('📄 Tous les documents:', data);

            const filtered = data.filter((doc: Document) => doc.categorie === 'COURRIER_DEPART');
            console.log('📄 Courriers départ filtrés:', filtered);

            if (filtered.length > 0) {
                setCouriers(filtered.map((doc: Document) => {
                    console.log(`📄 Document ${doc.id}:`, {
                        etat: doc.etat,
                        contenu: doc.contenu,
                        description: doc.description
                    });

                    // 🔥 Extraire les données du contenu JSON
                    let nomFichierOriginal = '';
                    let accuseReception = '';
                    let serviceEmetteur = '';
                    let destinataire = '';
                    let numeroCorrespondance = '';
                    let objet = '';
                    let dateDepart = '';
                    let dateCorrespondance = '';

                    try {
                        if (doc.contenu) {
                            const contenu = JSON.parse(doc.contenu);
                            console.log('📄 Contenu parsé:', contenu);

                            if (contenu?.serviceEmetteur) {
                                serviceEmetteur = contenu.serviceEmetteur;
                            }
                            if (contenu?.nomFichierOriginal) {
                                nomFichierOriginal = contenu.nomFichierOriginal;
                            }
                            if (contenu?.accuseReception) {
                                accuseReception = contenu.accuseReception;
                            }
                            if (contenu?.destinataire) {
                                destinataire = contenu.destinataire;
                            }
                            if (contenu?.numeroCorrespondance) {
                                numeroCorrespondance = contenu.numeroCorrespondance;
                            }
                            if (contenu?.objet) {
                                objet = contenu.objet;
                            }
                            if (contenu?.dateDepart) {
                                dateDepart = contenu.dateDepart;
                            }
                            if (contenu?.dateCorrespondance) {
                                dateCorrespondance = contenu.dateCorrespondance;
                            }
                        }
                    } catch (error) {
                        console.error('❌ Erreur parsing contenu:', error);
                    }

                    // 🔥 Si le service émetteur est vide, on utilise un fallback
                    if (!serviceEmetteur) {
                        // Pour les documents existants, on utilise "PNLP" comme service par défaut
                        // car c'est le service le plus courant
                        serviceEmetteur = 'PNLP';
                    }

                    // 🔥 Si le destinataire n'est pas dans le contenu, l'extraire de la description
                    if (!destinataire && doc.description) {
                        const parts = doc.description.split(' - ');
                        if (parts.length > 0) {
                            destinataire = parts[0];
                        }
                    }

                    // 🔥 Si le numéro de correspondance n'est pas dans le contenu
                    if (!numeroCorrespondance && doc.motCle) {
                        numeroCorrespondance = doc.motCle;
                    }

                    return {
                        id: doc.id,
                        dateDepart: dateDepart || doc.dateCreation?.split('T')[0] || '',
                        dateCorrespondance: dateCorrespondance || doc.dateCreation?.split('T')[0] || '',
                        numeroCorrespondance: numeroCorrespondance || doc.motCle || doc.reference || '',
                        destinataire: destinataire || doc.description?.split(' - ')[0] || 'Non renseigné',
                        objet: objet || doc.titre || '',
                        // 🔥 serviceEmetteur du contenu ou "PNLP" par défaut
                        serviceEmetteur: serviceEmetteur,
                        statut: (doc.etat as 'BROUILLON' | 'ENVOYE' | 'RECU' | 'CLOTURE') || 'BROUILLON',
                        dateCreation: doc.dateCreation || '',
                        categorie: doc.categorie,
                        cheminFichierOriginal: nomFichierOriginal,
                        accuseReception: accuseReception
                    };
                }));
            } else {
                setCouriers([]);
            }
            setError('');
        } catch (error) {
            console.error('❌ Erreur de chargement:', error);
            setError('Erreur lors du chargement des courriers départ');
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
    }, [searchDestinataire, searchObjet, searchService, searchStatut, searchMois, searchAnnee]);

    const handleSave = async (data: CourierDepartFormData) => {
        try {
            // 🔥 Récupérer le nom original du fichier
            const nomFichierOriginal = data.fichier?.name || '';

            console.log('📤 SAVE - Données reçues:', {
                ...data,
                fichier: data.fichier?.name || 'Aucun fichier'
            });

            const formData = new FormData();
            formData.append('titre', data.objet || 'Courrier départ');
            formData.append('description', `${data.destinataire} - ${data.numeroCorrespondance}`);

            // 🔥 Sauvegarder TOUTES les informations dans le contenu
            const contenuData = {
                destinataire: data.destinataire,
                nomFichierOriginal: nomFichierOriginal,
                serviceEmetteur: data.serviceEmetteur, // 🔥 LE SERVICE ÉMETTEUR
                numeroCorrespondance: data.numeroCorrespondance,
                objet: data.objet,
                dateDepart: data.dateDepart,
                dateCorrespondance: data.dateCorrespondance
            };

            console.log('📤 Contenu à sauvegarder:', contenuData);
            formData.append('contenu', JSON.stringify(contenuData));
            formData.append('categorie', 'COURRIER_DEPART');
            formData.append('motCle', data.destinataire);
            if (data.fichier) formData.append('fichier', data.fichier);

            let newDoc;
            if (editingCourier) {
                newDoc = await documentService.updateDocument(editingCourier.id, formData);
                setCouriers(prev => prev.map(c =>
                    c.id === editingCourier.id ? {
                        ...c,
                        ...data,
                        serviceEmetteur: data.serviceEmetteur,
                        cheminFichierOriginal: nomFichierOriginal
                    } : c
                ));
                alert('✅ Courrier modifié avec succès !');
            } else {
                newDoc = await documentService.createDocument(formData);
                const newCourier: CourierDepart = {
                    id: newDoc.id,
                    dateDepart: data.dateDepart,
                    dateCorrespondance: data.dateCorrespondance,
                    numeroCorrespondance: data.numeroCorrespondance,
                    destinataire: data.destinataire,
                    objet: data.objet,
                    serviceEmetteur: data.serviceEmetteur,
                    statut: 'BROUILLON',
                    categorie: 'COURRIER_DEPART',
                    dateCreation: new Date().toISOString(),
                    cheminFichierOriginal: nomFichierOriginal
                };
                setCouriers(prev => [newCourier, ...prev]);
                alert('✅ Courrier enregistré avec succès !');
            }
            setShowModal(false);
            setEditingCourier(null);
            await loadCouriers(); // 🔥 Recharger pour mettre à jour la liste
        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors de l\'enregistrement');
        }
    };

    const handleDelete = (id: number) => {
        if (window.confirm('Voulez-vous vraiment supprimer ce courrier ?')) {
            setCouriers(prev => prev.filter(c => c.id !== id));
        }
    };

    // 🔥 Ouvrir le modal pour rattacher l'accusé - UNIQUEMENT POUR LE SECRÉTAIRE
    const openAccuseModal = (courier: CourierDepart) => {
        if (!isSecretariat) {
            alert('⛔ Seul le secrétariat peut rattacher des accusés de réception.');
            return;
        }
        setSelectedCourierId(courier.id);
        setSelectedCourierNumero(courier.numeroCorrespondance);
        setShowAccuseModal(true);
    };

    // Marquer comme envoyé
    const handleMarkAsSent = async (id: number) => {
        if (!isSecretariat) {
            alert('⛔ Seul le secrétariat peut effectuer cette action.');
            return;
        }
        if (window.confirm('Marquer ce courrier comme envoyé ?')) {
            try {
                const courier = couriers.find(c => c.id === id);
                if (courier) {
                    const formData = new FormData();
                    formData.append('titre', courier.objet);
                    formData.append('description', `${courier.destinataire} - ${courier.numeroCorrespondance}`);
                    formData.append('contenu', JSON.stringify({ statut: 'ENVOYE' }));
                    formData.append('categorie', 'COURRIER_DEPART');
                    formData.append('motCle', courier.destinataire);
                    formData.append('etat', 'ENVOYE');

                    console.log('📤 Envoi du statut ENVOYE');
                    const updatedDoc = await documentService.updateDocument(id, formData);
                    console.log('✅ Document mis à jour:', updatedDoc);
                    console.log('✅ Nouveau statut:', updatedDoc.etat);

                    await loadCouriers();
                    alert('✅ Courrier marqué comme envoyé');
                }
            } catch (error) {
                console.error('❌ Erreur:', error);
                alert('❌ Erreur lors du changement de statut');
            }
        }
    };

    // Rattacher l'accusé et passer à RECU
    const handleAttachAccuse = async (id: number, file: File) => {
        if (!isSecretariat) {
            alert('⛔ Seul le secrétariat peut effectuer cette action.');
            return;
        }
        try {
            const courier = couriers.find(c => c.id === id);
            if (courier) {
                const formData = new FormData();
                formData.append('titre', courier.objet);
                formData.append('description', `${courier.destinataire} - ${courier.numeroCorrespondance}`);
                formData.append('contenu', JSON.stringify({ accuseReception: file.name }));
                formData.append('categorie', 'COURRIER_DEPART');
                formData.append('motCle', courier.destinataire);
                formData.append('etat', 'RECU');
                formData.append('fichier', file);

                console.log('📤 Envoi du statut RECU avec fichier');
                const updatedDoc = await documentService.updateDocument(id, formData);
                console.log('✅ Document mis à jour:', updatedDoc);
                console.log('✅ Nouveau statut:', updatedDoc.etat);

                setShowAccuseModal(false);
                await loadCouriers();
                alert('✅ Accusé de réception rattaché ! Statut: RECU');
            }
        } catch (error) {
            console.error('❌ Erreur:', error);
            alert('❌ Erreur lors du rattachement de l\'accusé de réception');
        }
    };

    const openDetailModal = (courier: CourierDepart) => {
        setSelectedCourierDetail(courier);
        setShowDetailModal(true);
    };

    const getStatutBadge = (statut: string) => {
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-800',
            'ENVOYE': 'bg-blue-100 text-blue-800',
            'RECU': 'bg-green-100 text-green-800',
            'CLOTURE': 'bg-gray-100 text-gray-800'
        };
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'ENVOYE': 'Envoyé',
            'RECU': 'Reçu',
            'CLOTURE': 'Clôturé'
        };
        return (
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${colors[statut] || 'bg-gray-100'}`}>
                {labels[statut] || statut}
            </span>
        );
    };

    const filteredCouriers = couriers.filter(c => {
        const matchDestinataire = c.destinataire.toLowerCase().includes(searchDestinataire.toLowerCase());
        const matchObjet = c.objet.toLowerCase().includes(searchObjet.toLowerCase());
        const matchService = !searchService || c.serviceEmetteur === searchService;
        const matchStatut = !searchStatut || c.statut === searchStatut;

        let matchDate = true;
        if (searchMois || searchAnnee) {
            const date = new Date(c.dateDepart);
            const mois = String(date.getMonth() + 1).padStart(2, '0');
            const annee = String(date.getFullYear());
            if (searchMois && mois !== searchMois) matchDate = false;
            if (searchAnnee && annee !== searchAnnee) matchDate = false;
        }

        return matchDestinataire && matchObjet && matchService && matchStatut && matchDate;
    });

    const totalItems = filteredCouriers.length;
    const paginatedCouriers = filteredCouriers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const servicesOptions = [...new Set(couriers.map(c => c.serviceEmetteur))];
    const statutOptions = [...new Set(couriers.map(c => c.statut))];
    const moisOptions = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
    const anneeOptions = [...new Set(couriers.map(c => new Date(c.dateDepart).getFullYear().toString()))];

    /*const isDocumentLocked = (statut: string): boolean => {
        return statut === 'ENVOYE' || statut === 'RECU' || statut === 'CLOTURE';
    };*/

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Registre - Courriers départ</h1>
                        <p className="text-sm text-gray-500">Gestion des courriers sortants</p>
                    </div>
                    {isSecretariat && (
                        <button
                            onClick={() => { setEditingCourier(null); setShowModal(true); }}
                            className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-105 text-lg font-bold"
                            title="Nouveau courrier"
                        >
                            +
                        </button>
                    )}
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
                )}

                {/* Filtres */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Destinataire</label>
                            <input
                                type="text"
                                placeholder="Rechercher..."
                                value={searchDestinataire}
                                onChange={(e) => setSearchDestinataire(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Objet</label>
                            <input
                                type="text"
                                placeholder="Rechercher..."
                                value={searchObjet}
                                onChange={(e) => setSearchObjet(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Service</label>
                            <select
                                value={searchService}
                                onChange={(e) => setSearchService(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Tous</option>
                                {servicesOptions.map((service) => <option key={service} value={service}>{service}</option>)}
                            </select>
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
                                            statut === 'ENVOYE' ? 'Envoyé' :
                                                statut === 'RECU' ? 'Reçu' :
                                                    statut === 'CLOTURE' ? 'Clôturé' : statut}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Mois</label>
                            <select
                                value={searchMois}
                                onChange={(e) => setSearchMois(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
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
                            <label className="block text-xs font-medium text-gray-700 mb-1">Année</label>
                            <select
                                value={searchAnnee}
                                onChange={(e) => setSearchAnnee(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            >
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
                    <div className="text-center py-12 bg-white rounded-lg shadow">
                        <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-gray-500">Aucun courrier correspondant aux filtres</p>
                        {isSecretariat && (
                            <button onClick={() => setShowModal(true)} className="mt-4 text-blue-600 hover:text-blue-800">
                                Enregistrer un nouveau courrier
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gradient-to-r from-blue-700 to-indigo-700">
                                <tr>
                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">N° Correspondance</th>
                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Date départ</th>
                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Destinataire</th>
                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Objet</th>
                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Service</th>
                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Statut</th>
                                    <th className="px-4 py-2.5 text-right text-xs font-medium text-white uppercase tracking-wider border-b-2 border-white/20 whitespace-nowrap">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-100">
                                {paginatedCouriers.map((courier, index) => (
                                    <tr key={courier.id} className={`hover:bg-blue-50/50 transition-colors duration-150 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                                        <td className="px-4 py-2.5 whitespace-nowrap text-sm font-medium text-gray-900">{courier.numeroCorrespondance}</td>
                                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-600">{new Date(courier.dateDepart).toLocaleDateString('fr-FR')}</td>
                                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-800">{courier.destinataire}</td>
                                        <td className="px-4 py-2.5 text-sm text-gray-700 max-w-xs truncate">{courier.objet}</td>
                                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-600">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {courier.serviceEmetteur}
                        </span>
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap">{getStatutBadge(courier.statut)}</td>
                                        <td className="px-4 py-2.5 whitespace-nowrap text-right text-sm">
                                            <div className="flex justify-end gap-2">
                                                {/* 🔥 Bouton Détail - Visible pour tous */}
                                                <button
                                                    onClick={() => openDetailModal(courier)}
                                                    className="text-blue-600 hover:text-blue-800 transition-colors p-1.5 hover:bg-blue-50 rounded-lg"
                                                    title="Voir les détails"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                </button>

                                                {/* 🔥 Boutons d'action - UNIQUEMENT pour le secrétariat */}
                                                {isSecretariat && (
                                                    <>
                                                        {/* Marquer comme envoyé - UNIQUEMENT pour BROUILLON */}
                                                        {courier.statut === 'BROUILLON' && (
                                                            <button
                                                                onClick={() => handleMarkAsSent(courier.id)}
                                                                className="text-blue-600 hover:text-blue-800 text-xs font-medium px-3 py-1.5 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1.5"
                                                                title="Marquer comme envoyé"
                                                            >
                                                                <span className="text-base">📤</span>
                                                                Envoyer
                                                            </button>
                                                        )}

                                                        {/* Rattacher l'accusé de réception - UNIQUEMENT pour ENVOYE */}
                                                        {courier.statut === 'ENVOYE' && (
                                                            <button
                                                                onClick={() => openAccuseModal(courier)}
                                                                className="text-green-600 hover:text-green-800 text-xs font-medium px-3 py-1.5 bg-green-50 hover:bg-green-100 rounded-lg transition-colors flex items-center gap-1.5"
                                                                title="Rattacher l'accusé de réception"
                                                            >
                                                                <span className="text-base">📬</span>
                                                                Rattacher AR
                                                            </button>
                                                        )}

                                                        {/* Modifier - UNIQUEMENT pour BROUILLON */}
                                                        {courier.statut === 'BROUILLON' && (
                                                            <button
                                                                onClick={() => { setEditingCourier(courier); setShowModal(true); }}
                                                                className="text-amber-600 hover:text-amber-800 transition-colors p-1.5 hover:bg-amber-50 rounded-lg"
                                                                title="Modifier"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                                </svg>
                                                            </button>
                                                        )}

                                                        {/* Supprimer - UNIQUEMENT pour BROUILLON */}
                                                        {courier.statut === 'BROUILLON' && (
                                                            <button
                                                                onClick={() => handleDelete(courier.id)}
                                                                className="text-red-600 hover:text-red-800 transition-colors p-1.5 hover:bg-red-50 rounded-lg"
                                                                title="Supprimer"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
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

            <CourierDepartModal
                isOpen={showModal}
                onClose={() => { setShowModal(false); setEditingCourier(null); }}
                onSave={handleSave}
                editingCourier={editingCourier}
            />

            <AccuseReceptionModal
                isOpen={showAccuseModal}
                onClose={() => { setShowAccuseModal(false); setSelectedCourierId(null); }}
                onSave={handleAttachAccuse}
                courierId={selectedCourierId}
                courierNumero={selectedCourierNumero}
            />

            <DetailModal
                isOpen={showDetailModal}
                onClose={() => { setShowDetailModal(false); setSelectedCourierDetail(null); }}
                courier={selectedCourierDetail}
            />
        </div>
    );
}