// frontend/src/pages/OrdresMission/OrdreMissionForm.tsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { documentService } from '@services/document.service';
import { AxiosError } from 'axios';

interface MissionFormData {
    // Informations générales
    dateEmission: string;
    reference: string;

    // Le conducteur (Chauffeur)
    chauffeurNom: string;
    chauffeurPrenom: string;
    chauffeurContact: string;
    chauffeurOrganisme: string;

    // Les passagers bénéficiaires
    passagers: string[];

    // Détails de la mission
    motif: string;
    dateDepart: string;
    dateRetour: string;
    vehiculeImmatriculation: string;

    // Fichier (Scan du document signé)
    fichier: File | null;
}

export default function OrdreMissionForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isEditMode, setIsEditMode] = useState(false);

    const [formData, setFormData] = useState<MissionFormData>({
        dateEmission: new Date().toISOString().split('T')[0],
        reference: '',
        chauffeurNom: '',
        chauffeurPrenom: '',
        chauffeurContact: '',
        chauffeurOrganisme: '',
        passagers: [''],
        motif: '',
        dateDepart: '',
        dateRetour: '',
        vehiculeImmatriculation: '',
        fichier: null,
    });

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        if (id) {
            setIsEditMode(true);
            loadMissionData(id);
        }
    }, [isAuthenticated, navigate, id]);

    const loadMissionData = async (_docId: string) => {
        try {
            // Code pour charger les données existantes si modification
        } catch (_err) {
            setError('Impossible de charger les données de la mission');
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handlePassagerChange = (index: number, value: string) => {
        const newPassagers = [...formData.passagers];
        newPassagers[index] = value;
        setFormData(prev => ({ ...prev, passagers: newPassagers }));
    };

    const addPassager = () => {
        setFormData(prev => ({ ...prev, passagers: [...prev.passagers, ''] }));
    };

    const removePassager = (index: number) => {
        if (formData.passagers.length > 1) {
            const newPassagers = formData.passagers.filter((_, i) => i !== index);
            setFormData(prev => ({ ...prev, passagers: newPassagers }));
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFormData(prev => ({ ...prev, fichier: e.target.files![0] }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (!formData.chauffeurNom || !formData.chauffeurPrenom) {
            setError('Les informations du chauffeur sont obligatoires');
            setLoading(false);
            return;
        }
        if (!formData.dateDepart || !formData.dateRetour) {
            setError('Les dates de départ et de retour sont obligatoires');
            setLoading(false);
            return;
        }

        try {
            const formPayload = new FormData();
            const missionJson = JSON.stringify(formData);
            formPayload.append('data', missionJson);
            formPayload.append('categorie', 'ORDRE_MISSION');

            if (formData.fichier) {
                formPayload.append('file', formData.fichier);
            }

            if (isEditMode) {
                await documentService.updateDocument(Number(id), formPayload);
                alert('✅ Ordre de mission modifié avec succès !');
            } else {
                await documentService.createDocument(formPayload);
                alert('✅ Ordre de mission enregistré avec succès !');
            }

            navigate('/documents/ordres-mission');

        } catch (err: unknown) {
            console.error('Erreur de sauvegarde:', err);
            if (err instanceof AxiosError) {
                setError(err.response?.data?.message || 'Erreur lors de l\'enregistrement');
            } else {
                setError('Une erreur inattendue est survenue');
            }
        } finally {
            setLoading(false);
        }
    };

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-4xl mx-auto px-4 py-8 w-full">

                {/* En-tête de la page */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="bg-blue-100 p-3 rounded-xl">
                            {isEditMode ? '✏️' : '📄'}
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">
                                {isEditMode ? 'Modifier l\'ordre de mission' : 'Nouvel ordre de mission'}
                            </h1>
                            <p className="text-sm text-gray-500 mt-1">
                                {isEditMode ? 'Mettez à jour les informations' : 'Remplissez tous les champs pour créer un nouvel ordre'}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => navigate('/documents/ordres-mission')}
                        className="mt-4 sm:mt-0 flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors font-medium bg-gray-50 hover:bg-gray-100 px-4 py-2 rounded-full"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        Retour à la liste
                    </button>
                </div>

                {/* Formulaire */}
                <form onSubmit={handleSubmit} className="space-y-8">
                    {error && (
                        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-5 py-4 rounded-r-lg shadow-sm flex items-center gap-3">
                            <span className="text-xl">⚠️</span>
                            {error}
                        </div>
                    )}

                    {/* --- SECTION 1 : INFORMATIONS GÉNÉRALES --- */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
                        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-gray-100">
                            <span className="text-xl">📋</span>
                            <h2 className="text-lg font-bold text-gray-800">Informations générales</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">Référence (N°)</label>
                                <input
                                    type="text"
                                    name="reference"
                                    value={formData.reference}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"

                                />
                            </div>
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">Date d'émission</label>
                                <input
                                    type="date"
                                    name="dateEmission"
                                    value={formData.dateEmission}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    {/* --- SECTION 2 : CHAUFFEUR --- */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
                        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-gray-100">
                            <span className="text-xl">🚗</span>
                            <h2 className="text-lg font-bold text-gray-800">Informations du chauffeur</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">Nom du chauffeur</label>
                                <input
                                    type="text"
                                    name="chauffeurNom"
                                    value={formData.chauffeurNom}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"

                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">Prénom du chauffeur</label>
                                <input
                                    type="text"
                                    name="chauffeurPrenom"
                                    value={formData.chauffeurPrenom}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"

                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">Organisme d'attache</label>
                                <input
                                    type="text"
                                    name="chauffeurOrganisme"
                                    value={formData.chauffeurOrganisme}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"

                                />
                            </div>
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">Contact du chauffeur</label>
                                <input
                                    type="text"
                                    name="chauffeurContact"
                                    value={formData.chauffeurContact}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"

                                />
                            </div>
                        </div>
                    </div>

                    {/* --- SECTION 3 : PASSAGERS --- */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 pb-4 border-b border-gray-100">
                            <div className="flex items-center gap-2 mb-3 sm:mb-0">
                                <span className="text-xl">👥</span>
                                <h2 className="text-lg font-bold text-gray-800">Passagers transportés</h2>
                            </div>
                            <button
                                type="button"
                                onClick={addPassager}
                                className="flex items-center gap-2 bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors px-4 py-2 rounded-full text-sm font-medium"
                            >
                                + Ajouter un passager
                            </button>
                        </div>
                        <p className="text-xs text-gray-500 mb-4">Format recommandé : <span className="font-mono bg-gray-100 px-2 py-1 rounded">Nom, Prénom, Fonction</span></p>
                        <div className="space-y-3">
                            {formData.passagers.map((passager, index) => (
                                <div key={index} className="flex gap-3">
                                    <input
                                        type="text"
                                        value={passager}
                                        onChange={(e) => handlePassagerChange(index, e.target.value)}
                                        className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"

                                    />
                                    {formData.passagers.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removePassager(index)}
                                            className="p-3 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                                            title="Supprimer ce passager"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* --- SECTION 4 : DÉTAILS DE LA MISSION --- */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
                        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-gray-100">
                            <span className="text-xl">📍</span>
                            <h2 className="text-lg font-bold text-gray-800">Détails de la mission</h2>
                        </div>
                        <div className="space-y-6">
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">Motif précis de la mission</label>
                                <textarea
                                    name="motif"
                                    rows={4}
                                    value={formData.motif}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"

                                    required
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-1">
                                    <label className="block text-sm font-semibold text-gray-700">Date de départ</label>
                                    <input
                                        type="date"
                                        name="dateDepart"
                                        value={formData.dateDepart}
                                        onChange={handleChange}
                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="block text-sm font-semibold text-gray-700">Date de retour</label>
                                    <input
                                        type="date"
                                        name="dateRetour"
                                        value={formData.dateRetour}
                                        onChange={handleChange}
                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">Véhicule (Immatriculation)</label>
                                <input
                                    type="text"
                                    name="vehiculeImmatriculation"
                                    value={formData.vehiculeImmatriculation}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-transparent outline-none transition-all text-gray-700"

                                    required
                                />
                            </div>
                        </div>
                    </div>

                    {/* --- SECTION 5 : UPLOAD DU FICHIER --- */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
                        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-gray-100">
                            <span className="text-xl">📎</span>
                            <h2 className="text-lg font-bold text-gray-800">Document signé et scanné</h2>
                        </div>
                        <div className="flex flex-col items-start gap-4">
                            <div className="w-full relative">
                                <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={handleFileChange}
                                    className="block w-full text-sm text-gray-500
                                        file:mr-4 file:py-3 file:px-6
                                        file:rounded-full file:border-0
                                        file:text-sm file:font-semibold
                                        file:bg-blue-50 file:text-blue-700
                                        hover:file:bg-blue-100
                                        file:transition-all file:cursor-pointer
                                        cursor-pointer
                                        bg-gray-50 rounded-xl border border-dashed border-2 border-gray-200 p-2"
                                />
                            </div>
                            {formData.fichier && (
                                <div className="flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2 rounded-full text-sm font-medium shadow-sm">
                                    <span className="text-lg">✅</span>
                                    {formData.fichier.name}
                                    <span className="text-xs text-green-500 ml-1">({(formData.fichier.size / 1024).toFixed(1)} KB)</span>
                                </div>
                            )}
                            <p className="text-xs text-gray-500 mt-1">Formats acceptés : PDF, JPG, PNG (Max 10MB). Téléversez le scan de l'ordre déjà signé et cacheté.</p>
                        </div>
                    </div>

                    {/* --- ACTIONS FINALES --- */}
                    <div className="flex flex-col sm:flex-row justify-end gap-4 pt-4">
                        <button
                            type="button"
                            onClick={() => navigate('/documents/ordres-mission')}
                            className="px-8 py-3.5 border-2 border-gray-200 rounded-xl text-gray-700 font-medium hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                        >
                            {loading ? (
                                <span className="flex items-center gap-3">
                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Enregistrement...
                                </span>
                            ) : (
                                isEditMode ? 'Enregistrer les modifications' : 'Enregistrer la mission'
                            )}
                        </button>
                    </div>
                </form>
            </main>

            <Footer />
        </div>
    );
}