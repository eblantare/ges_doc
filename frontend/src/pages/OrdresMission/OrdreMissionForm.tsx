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

    // Les responsables (Anciennement passagers)
    responsables: string[];

    // Détails de la mission
    motif: string;
    dateDepart: string;
    dateRetour: string;
    vehiculeImmatriculation: string;

    // Fichier (Scan du document signé)
    fichier: File | null;
}

// Styles réutilisables
const labelCls = 'block text-[13px] font-semibold tracking-wide text-slate-600 mb-1.5';
const inputCls = 'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-md text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-colors';
const requiredMark = <span className="text-amber-600 ml-0.5">*</span>;

const SECTIONS = [
    { id: 'general', num: '01', title: 'Informations générales' },
    { id: 'chauffeur', num: '02', title: 'Chauffeur' },
    { id: 'responsables', num: '03', title: 'Responsables' },
    { id: 'mission', num: '04', title: 'Détails de la mission' },
    { id: 'document', num: '05', title: 'Pièce jointe' },
];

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
        responsables: [''], // 🔥 Renommé de passagers à responsables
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

    // 🔥 MISE À JOUR : Chargement des données lors de l'édition
    const loadMissionData = async (_docId: string) => {
        try {
            const data = await documentService.getDocumentById(Number(_docId));

            if (data && data.contenu) {
                // Le JSON des champs spécifiques est stocké dans le champ 'contenu'
                const metaData = JSON.parse(data.contenu);

                setFormData({
                    dateEmission: metaData.dateEmission || new Date().toISOString().split('T')[0],
                    reference: data.reference || metaData.reference || '', // On utilise la référence du document
                    chauffeurNom: metaData.chauffeurNom || '',
                    chauffeurPrenom: metaData.chauffeurPrenom || '',
                    chauffeurContact: metaData.chauffeurContact || '',
                    chauffeurOrganisme: metaData.chauffeurOrganisme || '',
                    responsables: (metaData.responsables && metaData.responsables.length > 0) ? metaData.responsables : [''],
                    motif: metaData.motif || '',
                    dateDepart: metaData.dateDepart || '',
                    dateRetour: metaData.dateRetour || '',
                    vehiculeImmatriculation: metaData.vehiculeImmatriculation || '',
                    fichier: null, // On ne peut pas charger le fichier dans un input file en JS (sécurité)
                });
            }
        } catch (_err) {
            setError('Impossible de charger les données de la mission');
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleResponsableChange = (index: number, value: string) => {
        const newResponsables = [...formData.responsables];
        newResponsables[index] = value;
        setFormData(prev => ({ ...prev, responsables: newResponsables }));
    };

    const addResponsable = () => {
        setFormData(prev => ({ ...prev, responsables: [...prev.responsables, ''] }));
    };

    const removeResponsable = (index: number) => {
        if (formData.responsables.length > 1) {
            const newResponsables = formData.responsables.filter((_, i) => i !== index);
            setFormData(prev => ({ ...prev, responsables: newResponsables }));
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
        <div className="min-h-screen flex flex-col bg-slate-50">
            <Header user={user} />

            <main className="flex-1 w-full">
                <div className="max-w-6xl mx-auto px-4 py-8 lg:py-10">

                    <div className="mb-8">
                        <div className="border-t-4 border-slate-900">
                            <div className="border-t border-amber-600" />
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-6">
                            <div>
                                <p className="text-xs font-semibold tracking-[0.2em] text-amber-700 uppercase mb-2">
                                    {isEditMode ? 'Modification du document' : 'Nouveau document'}
                                </p>
                                <h1 className="font-serif text-3xl font-bold text-slate-900 leading-tight">
                                    Ordre de mission
                                </h1>
                                <p className="text-sm text-slate-500 mt-2 max-w-xl">
                                    {isEditMode
                                        ? 'Mettez à jour les informations de cet ordre de mission.'
                                        : 'Renseignez les informations ci-dessous pour établir un nouvel ordre de mission.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => navigate('/documents/ordres-mission')}
                                className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-300 hover:border-slate-400 bg-white px-4 py-2.5 rounded-md transition-colors shrink-0"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                                Retour à la liste
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="mb-6 bg-red-50 border-l-4 border-red-500 text-red-800 px-5 py-4 rounded-r-md flex items-start gap-3 text-sm">
                            <span className="text-lg leading-none">⚠️</span>
                            <span className="pt-0.5">{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="grid lg:grid-cols-[220px_1fr] gap-8 items-start">

                            <nav className="hidden lg:block sticky top-8 space-y-1">
                                {SECTIONS.map((s) => (
                                    <a
                                        key={s.id}
                                        href={`#section-${s.id}`}
                                        className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-sm transition-colors group"
                                    >
                                        <span className="flex items-center justify-center w-6 h-6 shrink-0 rounded border border-slate-300 text-[11px] font-semibold text-slate-500 group-hover:border-slate-900 group-hover:text-slate-900 transition-colors">
                                            {s.num}
                                        </span>
                                        {s.title}
                                    </a>
                                ))}
                            </nav>

                            <div className="lg:hidden flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                                {SECTIONS.map((s) => (
                                    <a
                                        key={s.id}
                                        href={`#section-${s.id}`}
                                        className="flex items-center gap-2 px-3 py-2 rounded-full border border-slate-300 bg-white text-xs font-medium text-slate-600 whitespace-nowrap"
                                    >
                                        <span className="font-semibold text-slate-400">{s.num}</span>
                                        {s.title}
                                    </a>
                                ))}
                            </div>

                            <div className="space-y-6 min-w-0">

                                {/* --- SECTION 1 : INFORMATIONS GÉNÉRALES --- */}
                                <section id="section-general" className="scroll-mt-24 bg-white rounded-lg border border-slate-200 shadow-sm">
                                    <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
                                        <span className="flex items-center justify-center w-8 h-8 shrink-0 rounded bg-slate-900 text-white text-sm font-semibold">01</span>
                                        <h2 className="font-serif text-lg font-semibold text-slate-900">Informations générales</h2>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                                        <div>
                                            <label className={labelCls}>Référence (N°){requiredMark}</label>
                                            <input
                                                type="text"
                                                name="reference"
                                                value={formData.reference}
                                                onChange={handleChange}
                                                placeholder="Ex : OM-2026-014"
                                                className={inputCls}
                                                required  // ✅ AJOUTEZ CET ATTRIBUT ICI
                                            />
                                        </div>
                                        <div>
                                            <label className={labelCls}>Date d'émission{requiredMark}</label>
                                            <input
                                                type="date"
                                                name="dateEmission"
                                                value={formData.dateEmission}
                                                onChange={handleChange}
                                                className={inputCls}
                                                required
                                            />
                                        </div>
                                    </div>
                                </section>

                                {/* --- SECTION 2 : CHAUFFEUR --- */}
                                <section id="section-chauffeur" className="scroll-mt-24 bg-white rounded-lg border border-slate-200 shadow-sm">
                                    <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
                                        <span className="flex items-center justify-center w-8 h-8 shrink-0 rounded bg-slate-900 text-white text-sm font-semibold">02</span>
                                        <h2 className="font-serif text-lg font-semibold text-slate-900">Informations du chauffeur</h2>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                                        <div>
                                            <label className={labelCls}>Nom du chauffeur{requiredMark}</label>
                                            <input
                                                type="text"
                                                name="chauffeurNom"
                                                value={formData.chauffeurNom}
                                                onChange={handleChange}
                                                className={inputCls}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className={labelCls}>Prénom du chauffeur{requiredMark}</label>
                                            <input
                                                type="text"
                                                name="chauffeurPrenom"
                                                value={formData.chauffeurPrenom}
                                                onChange={handleChange}
                                                className={inputCls}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className={labelCls}>Organisme d'attache</label>
                                            <input
                                                type="text"
                                                name="chauffeurOrganisme"
                                                value={formData.chauffeurOrganisme}
                                                onChange={handleChange}
                                                className={inputCls}
                                            />
                                        </div>
                                        <div>
                                            <label className={labelCls}>Contact du chauffeur</label>
                                            <input
                                                type="text"
                                                name="chauffeurContact"
                                                value={formData.chauffeurContact}
                                                onChange={handleChange}
                                                placeholder="Ex : 90 00 00 00"
                                                className={inputCls}
                                            />
                                        </div>
                                    </div>
                                </section>

                                {/* --- SECTION 3 : RESPONSABLES (Renommé de Passagers) --- */}
                                <section id="section-responsables" className="scroll-mt-24 bg-white rounded-lg border border-slate-200 shadow-sm">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <span className="flex items-center justify-center w-8 h-8 shrink-0 rounded bg-slate-900 text-white text-sm font-semibold">03</span>
                                            <h2 className="font-serif text-lg font-semibold text-slate-900">Responsables de la mission</h2>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={addResponsable}
                                            className="flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900 border border-slate-300 hover:border-slate-400 bg-white px-3.5 py-1.5 rounded-md transition-colors self-start sm:self-auto"
                                        >
                                            <span className="text-base leading-none">+</span> Ajouter un responsable
                                        </button>
                                    </div>
                                    <div className="p-6">
                                        <p className="text-xs text-slate-500 mb-4">
                                            Format recommandé : <span className="font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">Nom, Prénom, Fonction</span>
                                        </p>
                                        <div className="space-y-2.5">
                                            {formData.responsables.map((responsable, index) => (
                                                <div key={index} className="flex items-center gap-3">
                                                    <span className="flex items-center justify-center w-7 h-7 shrink-0 rounded-full bg-slate-100 text-slate-500 text-xs font-semibold">
                                                        {index + 1}
                                                    </span>
                                                    <input
                                                        type="text"
                                                        value={responsable}
                                                        onChange={(e) => handleResponsableChange(index, e.target.value)}
                                                        placeholder="Nom complet et fonction"
                                                        className={`${inputCls} flex-1`}
                                                    />
                                                    {formData.responsables.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeResponsable(index)}
                                                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors shrink-0"
                                                            title="Supprimer ce responsable"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                            </svg>
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </section>

                                {/* --- SECTION 4 : DÉTAILS DE LA MISSION --- */}
                                <section id="section-mission" className="scroll-mt-24 bg-white rounded-lg border border-slate-200 shadow-sm">
                                    <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
                                        <span className="flex items-center justify-center w-8 h-8 shrink-0 rounded bg-slate-900 text-white text-sm font-semibold">04</span>
                                        <h2 className="font-serif text-lg font-semibold text-slate-900">Détails de la mission</h2>
                                    </div>
                                    <div className="p-6 space-y-5">
                                        <div>
                                            <label className={labelCls}>Motif précis de la mission{requiredMark}</label>
                                            <textarea
                                                name="motif"
                                                rows={4}
                                                value={formData.motif}
                                                onChange={handleChange}
                                                placeholder="Décrivez l'objet de la mission..."
                                                className={`${inputCls} resize-y`}
                                                required
                                            />
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                                            <div>
                                                <label className={labelCls}>Date de départ{requiredMark}</label>
                                                <input
                                                    type="date"
                                                    name="dateDepart"
                                                    value={formData.dateDepart}
                                                    onChange={handleChange}
                                                    className={inputCls}
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className={labelCls}>Date de retour{requiredMark}</label>
                                                <input
                                                    type="date"
                                                    name="dateRetour"
                                                    value={formData.dateRetour}
                                                    onChange={handleChange}
                                                    className={inputCls}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className={labelCls}>Véhicule (Immatriculation){requiredMark}</label>
                                            <input
                                                type="text"
                                                name="vehiculeImmatriculation"
                                                value={formData.vehiculeImmatriculation}
                                                onChange={handleChange}
                                                placeholder="Ex : TG 1234 AB"
                                                className={inputCls}
                                                required
                                            />
                                        </div>
                                    </div>
                                </section>

                                {/* --- SECTION 5 : UPLOAD DU FICHIER --- */}
                                <section id="section-document" className="scroll-mt-24 bg-white rounded-lg border border-slate-200 shadow-sm">
                                    <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
                                        <span className="flex items-center justify-center w-8 h-8 shrink-0 rounded bg-slate-900 text-white text-sm font-semibold">05</span>
                                        <h2 className="font-serif text-lg font-semibold text-slate-900">Document signé et scanné</h2>
                                    </div>
                                    <div className="p-6">
                                        <label
                                            htmlFor="fichier-upload"
                                            className="flex flex-col items-center justify-center gap-2 w-full border-2 border-dashed border-slate-300 rounded-lg py-10 px-6 text-center cursor-pointer hover:border-slate-900 hover:bg-slate-50 transition-colors"
                                        >
                                            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                            </svg>
                                            <span className="text-sm font-medium text-slate-700">Cliquez pour sélectionner un fichier</span>
                                            <span className="text-xs text-slate-400">PDF, JPG ou PNG — 10 Mo max</span>
                                            <input
                                                id="fichier-upload"
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={handleFileChange}
                                                className="hidden"
                                            />
                                        </label>

                                        {formData.fichier && (
                                            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-md text-sm font-medium mt-4">
                                                <span className="text-base leading-none">✅</span>
                                                <span className="truncate">{formData.fichier.name}</span>
                                                <span className="text-xs text-emerald-600 shrink-0">({(formData.fichier.size / 1024).toFixed(1)} KB)</span>
                                            </div>
                                        )}
                                        <p className="text-xs text-slate-500 mt-3">
                                            Téléversez le scan de l'ordre déjà signé et cacheté.
                                        </p>
                                    </div>
                                </section>

                                {/* --- ACTIONS FINALES --- */}
                                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2 pb-4">
                                    <button
                                        type="button"
                                        onClick={() => navigate('/documents/ordres-mission')}
                                        className="px-6 py-3 border border-slate-300 rounded-md text-slate-700 font-medium bg-white hover:bg-slate-50 hover:border-slate-400 transition-colors"
                                    >
                                        Annuler
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-md font-medium shadow-sm disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {loading ? (
                                            <span className="flex items-center gap-2.5">
                                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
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
                            </div>
                        </div>
                    </form>
                </div>
            </main>

            <Footer />
        </div>
    );
}