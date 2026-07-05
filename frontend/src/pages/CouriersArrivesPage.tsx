// frontend/src/pages/CouriersArrivesPage.tsx
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Layout/Header';
import Footer from '../components/Layout/Footer';
import { documentService, Document } from '../services/document.service';
import Pagination from '../components/Table/Pagination';
import DocumentDetailModal from '../components/Modal/DocumentDetailModal';
import DocumentEditModal from '../components/Modal/DocumentEditModal';

interface CourierArrive {
    id: number;
    dateArrivee: string;
    dateCorrespondance: string;
    numeroCorrespondance: string;
    expediteur: string;
    objet: string;
    serviceDestinataire: string;
    statut: 'EN_ATTENTE' | 'EN_TRAITEMENT' | 'TRAITE' | 'CLOTURE';
    dateCreation: string;
    categorie?: string;
    cheminFichierOriginal?: string;
}

interface CourierFormData {
    dateArrivee: string;
    dateCorrespondance: string;
    numeroCorrespondance: string;
    expediteur: string;
    objet: string;
    serviceDestinataire: string;
    fichier?: File | null;
}

// Interface pour le traitement
interface TraitementData {
    arriveLe: string;
    numeroAffecte: string;
    resume: string;
    affecteA: string;
    instructions: string[];
    commentaire: string;
    dateLome: string;
    signature: string;
}
// Interface étendue pour CourierArrive avec traitement
interface CourierArriveWithTraitement extends CourierArrive {
    traitement?: TraitementData;
}
// Composant Signature Pad - Version ultra-stable sans décalage
const SignaturePad = ({ onSave, onClear }: { onSave: (data: string) => void; onClear: () => void }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasSignature, setHasSignature] = useState(false);
    const [context, setContext] = useState<CanvasRenderingContext2D | null>(null);
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

    // Initialiser le canvas avec une taille fixe
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const width = rect.width || 400;
        const height = 200;

        // Définir la taille du canvas en pixels CSS
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        // Définir la taille du canvas en pixels réels (sans DPR pour éviter la déformation)
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 2.5;
            setContext(ctx);
        }

        setCanvasSize({ width, height });

        // Fonction de redimensionnement
        const handleResize = () => {
            const newRect = canvas.getBoundingClientRect();
            const newWidth = newRect.width || 400;

            // Sauvegarder l'image existante
            const imageData = ctx?.getImageData(0, 0, canvas.width, canvas.height);

            canvas.style.width = `${newWidth}px`;
            canvas.width = newWidth;
            canvas.height = height;

            if (ctx) {
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = '#1a1a1a';
                ctx.lineWidth = 2.5;

                if (imageData && hasSignature) {
                    ctx.putImageData(imageData, 0, 0);
                }
            }
            setCanvasSize({ width: newWidth, height });
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Obtenir les coordonnées relatives au canvas
    const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };

        const rect = canvas.getBoundingClientRect();
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

        // Calculer les coordonnées en pixels CSS
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;

        return { x, y };
    };

    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        e.preventDefault();
        if (!context) return;

        const { x, y } = getCoordinates(e);
        setIsDrawing(true);
        setHasSignature(true);

        // Commencer le chemin
        context.beginPath();
        context.moveTo(x, y);
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        e.preventDefault();
        if (!isDrawing || !context) return;

        const { x, y } = getCoordinates(e);

        context.lineTo(x, y);
        context.stroke();
        context.beginPath();
        context.moveTo(x, y);
    };

    const endDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        e.preventDefault();
        setIsDrawing(false);
        if (context) {
            context.beginPath();
        }
    };

    const clearSignature = () => {
        const canvas = canvasRef.current;
        if (!canvas || !context) return;

        context.clearRect(0, 0, canvas.width, canvas.height);
        setHasSignature(false);
        onClear();

        // Réinitialiser les propriétés du contexte
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.strokeStyle = '#1a1a1a';
        context.lineWidth = 2.5;
        context.beginPath();
    };

    const saveSignature = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // Créer une copie pour l'export
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = canvas.width;
        exportCanvas.height = canvas.height;
        const exportCtx = exportCanvas.getContext('2d');
        if (exportCtx) {
            exportCtx.drawImage(canvas, 0, 0);
            const dataUrl = exportCanvas.toDataURL('image/png');
            onSave(dataUrl);
        }
    };

    return (
        <div ref={containerRef} className="space-y-3">
            <div className="relative border-2 border-gray-300 rounded-xl overflow-hidden bg-white shadow-inner" style={{ width: '100%' }}>
                <canvas
                    ref={canvasRef}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={endDrawing}
                    onMouseLeave={endDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={endDrawing}
                    className="w-full touch-none signature-canvas"
                    style={{
                        touchAction: 'none',
                        height: '200px',
                        display: 'block',
                        cursor: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'1.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z\'/%3E%3C/svg%3E") 0 22, crosshair'
                    }}
                />
                {!hasSignature && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="text-center text-gray-400 select-none">
                            <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                            <p className="text-sm">Dessinez votre signature ici</p>
                            <p className="text-xs text-gray-400 mt-1">Utilisez votre souris ou votre doigt</p>
                        </div>
                    </div>
                )}
            </div>
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={clearSignature}
                    className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors flex items-center gap-2"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Effacer
                </button>
                {hasSignature && (
                    <button
                        type="button"
                        onClick={saveSignature}
                        className="px-4 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-2"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Valider la signature
                    </button>
                )}
            </div>
        </div>
    );
};

// Modal de traitement du courrier - Version avec séparation des rôles (Corrigée)
const TraitementModal = ({
                             isOpen,
                             onClose,
                             courier,
                             onSave
                         }: {
    isOpen: boolean;
    onClose: () => void;
    courier: CourierArrive | null;
    onSave: (data: TraitementData) => void;
}) => {
    // Récupérer le rôle de l'utilisateur connecté
    const { user } = useAuth();
    const isSecretariat = user?.roles?.includes('ROLE_SECRETARIAT') ?? false;
    const isCoordinateur = user?.roles?.includes('ROLE_COORDINATEUR') ?? false;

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
    const [isSaved, setIsSaved] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);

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

    // Initialiser le formulaire - Correction ESLint
    useEffect(() => {
        // Vérifier si le modal est ouvert et si le courrier existe
        if (!isOpen || !courier) return;

        // Vérifier si déjà initialisé
        if (isInitialized) return;

        // Vérifier si le traitement existe déjà
        const courierWithTraitement = courier as CourierArriveWithTraitement;
        const existingTraitement = courierWithTraitement.traitement;

        if (existingTraitement) {
            setFormData(existingTraitement);
            setIsSaved(true);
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
        setIsInitialized(true);
    }, [isOpen, courier, isInitialized]);

    // Réinitialiser quand le modal se ferme - Correction ESLint
    useEffect(() => {
        if (!isOpen) {
            setIsInitialized(false);
            setIsSaved(false);
        }
    }, [isOpen]);

    const handleInstructionToggle = (instruction: string) => {
        if (isSaved || isSecretariat) return;
        setFormData(prev => ({
            ...prev,
            instructions: prev.instructions.includes(instruction)
                ? prev.instructions.filter(i => i !== instruction)
                : [...prev.instructions, instruction]
        }));
    };

    const handleSignatureSave = (data: string) => {
        if (isSaved) return;
        setFormData(prev => ({ ...prev, signature: data }));
        setShowSignaturePad(false);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (isSaved) return;
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSaved) {
            alert('⚠️ Ce traitement a déjà été enregistré et ne peut plus être modifié.');
            return;
        }
        onSave(formData);
        setIsSaved(true);
        onClose();
    };

    if (!isOpen || !courier) return null;

    // Déterminer si les champs sont désactivés
    const isSecretariatFieldsDisabled = isCoordinateur || isSaved;
    const isCoordinateurFieldsDisabled = isSecretariat || isSaved;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn">
                {/* En-tête avec logo - Fond blanc */}
                <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex justify-between items-start">
                        <div className="flex-1">
                            {/* Logo centré */}
                            <div className="flex flex-col items-center mb-2">
                                <div className="w-20 h-20 mb-2">
                                    <img
                                        src="/Blason-rt.png"
                                        alt="Blason du Togo"
                                        className="w-full h-full object-contain"
                                        onError={(e) => {
                                            const target = e.target as HTMLImageElement;
                                            target.style.display = 'none';
                                            const parent = target.parentElement;
                                            if (parent) {
                                                const fallback = document.createElement('div');
                                                fallback.className = 'text-center';
                                                fallback.innerHTML = `
                                                    <div class="text-gray-800 font-bold text-2xl">RT</div>
                                                    <div class="text-gray-600 text-[8px] leading-tight">
                                                        <div>TRAVAIL</div>
                                                        <div>LIBERTÉ</div>
                                                        <div>PATRIE</div>
                                                    </div>
                                                `;
                                                parent.appendChild(fallback);
                                            }
                                        }}
                                    />
                                </div>
                                <div className="text-center">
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
                        <button
                            type="button"
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-600 transition-colors ml-4 flex-shrink-0"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    <div className="text-center mt-4">
                        <h2 className="text-xl font-bold text-gray-900">
                            FICHE DE TRAITEMENT DU COURRIER
                        </h2>
                        {/* Indicateur de rôle */}
                        <div className="mt-2">
                            {isSecretariat && (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                                    </svg>
                                    Mode Secrétariat
                                </span>
                            )}
                            {isCoordinateur && (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                                    </svg>
                                    Mode Coordinateur
                                </span>
                            )}
                            {isSaved && (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 ml-2">
                                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                    Traité
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* SECTION SECRETARIAT */}
                    <div className={`rounded-xl p-4 ${isSecretariatFieldsDisabled ? 'bg-gray-100' : 'bg-blue-50 border border-blue-200'}`}>
                        <div className="flex items-center gap-2 mb-3">
                            <h3 className="text-sm font-semibold text-gray-700">📋 SECTION SECRÉTARIAT</h3>
                            {isSecretariatFieldsDisabled && (
                                <span className="text-xs text-gray-500">(Lecture seule)</span>
                            )}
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
                                    disabled={isSecretariatFieldsDisabled}
                                    className={`w-full px-3 py-1 border rounded focus:ring-2 focus:ring-blue-500 ${isSecretariatFieldsDisabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">N° affecté</label>
                                <input
                                    type="text"
                                    name="numeroAffecte"
                                    value={formData.numeroAffecte}
                                    onChange={handleChange}
                                    disabled={isSecretariatFieldsDisabled}
                                    placeholder="N° d'affectation"
                                    className={`w-full px-3 py-1 border rounded focus:ring-2 focus:ring-blue-500 ${isSecretariatFieldsDisabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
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
                                disabled={isSecretariatFieldsDisabled}
                                rows={3}
                                placeholder="Résumé du contenu du courrier..."
                                className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${isSecretariatFieldsDisabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                            />
                        </div>
                    </div>

                    {/* SECTION COORDONNATEUR */}
                    <div className={`rounded-xl p-4 ${isCoordinateurFieldsDisabled ? 'bg-gray-100' : 'bg-purple-50 border border-purple-200'}`}>
                        <div className="flex items-center gap-2 mb-3">
                            <h3 className="text-sm font-semibold text-gray-700">✍️ SECTION COORDONNATEUR</h3>
                            {isCoordinateurFieldsDisabled && (
                                <span className="text-xs text-gray-500">(Lecture seule)</span>
                            )}
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Affecté à</label>
                            <input
                                type="text"
                                name="affecteA"
                                value={formData.affecteA}
                                onChange={handleChange}
                                disabled={isCoordinateurFieldsDisabled}
                                placeholder="Nom du responsable"
                                className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${isCoordinateurFieldsDisabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                            />
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Pour :</label>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {instructionOptions.map((instruction) => (
                                    <label key={instruction} className={`flex items-center space-x-2 ${isCoordinateurFieldsDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                                        <input
                                            type="checkbox"
                                            checked={formData.instructions.includes(instruction)}
                                            onChange={() => handleInstructionToggle(instruction)}
                                            disabled={isCoordinateurFieldsDisabled}
                                            className={`w-4 h-4 rounded focus:ring-blue-500 ${isCoordinateurFieldsDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                                        />
                                        <span className={`text-sm ${isCoordinateurFieldsDisabled ? 'text-gray-500' : 'text-gray-700'}`}>
                                            {instruction}
                                        </span>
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
                                disabled={isCoordinateurFieldsDisabled}
                                rows={3}
                                placeholder="Commentaires supplémentaires..."
                                className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${isCoordinateurFieldsDisabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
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
                                    disabled={isCoordinateurFieldsDisabled}
                                    className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${isCoordinateurFieldsDisabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'border-gray-300'}`}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Signature du coordinateur</label>
                                {formData.signature ? (
                                    <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-xl border border-gray-200">
                                        <img
                                            src={formData.signature}
                                            alt="Signature"
                                            className="h-12 w-auto object-contain"
                                        />
                                        {!isCoordinateurFieldsDisabled && (
                                            <button
                                                type="button"
                                                onClick={() => setFormData(prev => ({ ...prev, signature: '' }))}
                                                className="text-red-500 hover:text-red-700 transition-colors p-1 hover:bg-red-50 rounded"
                                                title="Supprimer la signature"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setShowSignaturePad(true)}
                                        disabled={isCoordinateurFieldsDisabled}
                                        className={`w-full px-4 py-3 border-2 border-dashed rounded-xl transition-all flex items-center justify-center gap-3 group ${
                                            isCoordinateurFieldsDisabled
                                                ? 'border-gray-300 bg-gray-100 cursor-not-allowed opacity-60'
                                                : 'border-gray-300 hover:border-purple-400 hover:bg-purple-50'
                                        }`}
                                    >
                                        <div className={`p-2 rounded-full transition-colors ${
                                            isCoordinateurFieldsDisabled
                                                ? 'bg-gray-200'
                                                : 'bg-purple-100 group-hover:bg-purple-200'
                                        }`}>
                                            <svg className={`w-5 h-5 ${
                                                isCoordinateurFieldsDisabled ? 'text-gray-400' : 'text-purple-600'
                                            }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                            </svg>
                                        </div>
                                        <span className={`font-medium ${
                                            isCoordinateurFieldsDisabled ? 'text-gray-400' : 'text-gray-600 group-hover:text-purple-700'
                                        }`}>
                                            {isCoordinateurFieldsDisabled ? 'Signature déjà apposée' : 'Cliquez pour signer'}
                                        </span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {showSignaturePad && !isCoordinateurFieldsDisabled && (
                            <div className="border-t pt-4 mt-4">
                                <h4 className="text-sm font-semibold text-gray-700 mb-2">Dessinez votre signature</h4>
                                <SignaturePad
                                    onSave={handleSignatureSave}
                                    onClear={() => {}}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowSignaturePad(false)}
                                    className="mt-2 text-sm text-gray-500 hover:text-gray-700"
                                >
                                    Annuler
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Message d'information selon le rôle */}
                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
                        <p className="text-sm text-yellow-800">
                            {isSecretariat && !isSaved && (
                                <span>📌 En tant que secrétariat, vous pouvez remplir la partie supérieure. La partie coordinateur sera accessible après validation.</span>
                            )}
                            {isCoordinateur && !isSaved && (
                                <span>📌 En tant que coordinateur, vous pouvez remplir la partie inférieure. La partie secrétariat est en lecture seule.</span>
                            )}
                            {isSaved && (
                                <span>✅ Ce traitement a déjà été enregistré et ne peut plus être modifié.</span>
                            )}
                        </p>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition-colors"
                        >
                            Annuler
                        </button>
                        {!isSaved && (
                            <button
                                type="submit"
                                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors"
                            >
                                Enregistrer le traitement
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
};

// Modal de création de courrier
const CourierModal = ({
                          isOpen,
                          onClose,
                          onSave,
                          editingCourier
                      }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: CourierFormData) => void;
    editingCourier?: CourierArrive | null;
}) => {
    const [formData, setFormData] = useState<Omit<CourierFormData, 'fichier'>>({
        dateArrivee: '',
        dateCorrespondance: '',
        numeroCorrespondance: '',
        expediteur: '',
        objet: '',
        serviceDestinataire: ''
    });
    const [fichier, setFichier] = useState<File | null>(null);

    const initializeForm = useCallback(() => {
        if (editingCourier) {
            return {
                dateArrivee: editingCourier.dateArrivee || '',
                dateCorrespondance: editingCourier.dateCorrespondance || '',
                numeroCorrespondance: editingCourier.numeroCorrespondance || '',
                expediteur: editingCourier.expediteur || '',
                objet: editingCourier.objet || '',
                serviceDestinataire: editingCourier.serviceDestinataire || ''
            };
        }
        return {
            dateArrivee: new Date().toISOString().split('T')[0],
            dateCorrespondance: '',
            numeroCorrespondance: '',
            expediteur: '',
            objet: '',
            serviceDestinataire: ''
        };
    }, [editingCourier]);

    useEffect(() => {
        setFormData(initializeForm());
    }, [initializeForm]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const maxSize = 50 * 1024 * 1024;
            if (file.size > maxSize) {
                alert(`❌ Le fichier est trop volumineux (${(file.size / 1024 / 1024).toFixed(2)} MB). Taille maximale : 50 MB.`);
                e.target.value = '';
                return;
            }
            setFichier(file);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ ...formData, fichier });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center rounded-t-2xl">
                    <h2 className="text-xl font-bold text-white">
                        {editingCourier ? 'Modifier le courrier' : 'Nouveau courrier arrivé'}
                    </h2>
                    <button type="button" onClick={onClose} className="text-white/80 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date arrivée *</label>
                            <input
                                type="date"
                                value={formData.dateArrivee}
                                onChange={(e) => setFormData({ ...formData, dateArrivee: e.target.value })}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date correspondance *</label>
                            <input
                                type="date"
                                value={formData.dateCorrespondance}
                                onChange={(e) => setFormData({ ...formData, dateCorrespondance: e.target.value })}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">N° correspondance *</label>
                            <input
                                type="text"
                                value={formData.numeroCorrespondance}
                                onChange={(e) => setFormData({ ...formData, numeroCorrespondance: e.target.value })}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                placeholder="Ex: 2024/001/PNLP"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Expéditeur *</label>
                            <input
                                type="text"
                                value={formData.expediteur}
                                onChange={(e) => setFormData({ ...formData, expediteur: e.target.value })}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                placeholder="Nom de l'expéditeur"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Objet *</label>
                        <textarea
                            value={formData.objet}
                            onChange={(e) => setFormData({ ...formData, objet: e.target.value })}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            rows={3}
                            placeholder="Objet du courrier"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Service destinataire *</label>
                        <input
                            type="text"
                            value={formData.serviceDestinataire}
                            onChange={(e) => setFormData({ ...formData, serviceDestinataire: e.target.value })}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            placeholder="Ex: PNLP, DLMPSP, DGAS..."
                            required
                        />
                    </div>

                    <div className="border-t pt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Fichier joint</label>
                        <div className="flex flex-wrap gap-3">
                            <div className="flex-1">
                                <input
                                    type="file"
                                    onChange={handleFileChange}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                                />
                                <p className="text-xs text-gray-500 mt-1">PDF, Word, Excel, Images (max 50MB)</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    alert('📄 Fonction de scan à implémenter avec une caméra ou un scanneur');
                                }}
                                className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl flex items-center gap-2 transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                Scanner
                            </button>
                        </div>
                        {fichier && (
                            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2">
                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="text-sm text-green-700">{fichier.name}</span>
                                <span className="text-xs text-green-500">({(fichier.size / 1024).toFixed(2)} KB)</span>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button type="button" onClick={onClose} className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition-colors">
                            Annuler
                        </button>
                        <button type="submit" className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors">
                            {editingCourier ? 'Modifier' : 'Enregistrer'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default function CouriersArrivesPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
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
            setError('');

            const data: Document[] = await documentService.getAllDocuments();
            const filtered = data.filter((doc: Document) => doc.categorie === 'COURRIER_ARRIVE');

            if (filtered.length > 0) {
                setCouriers(filtered.map((doc: Document) => ({
                    id: doc.id,
                    dateArrivee: doc.dateCreation?.split('T')[0] || '',
                    dateCorrespondance: doc.dateCreation?.split('T')[0] || '',
                    numeroCorrespondance: doc.motCle || doc.reference || '',
                    expediteur: doc.description?.split(' - ')[0] || 'Non renseigné',
                    objet: doc.titre || '',
                    serviceDestinataire: doc.categorie || 'PNLP',
                    statut: (doc.etat as 'EN_ATTENTE' | 'EN_TRAITEMENT' | 'TRAITE' | 'CLOTURE') || 'EN_ATTENTE',
                    dateCreation: doc.dateCreation || '',
                    categorie: doc.categorie,
                    cheminFichierOriginal: doc.cheminFichierOriginal
                })));
            } else {
                setCouriers([]);
            }
            setError('');
        } catch (err) {
            console.error('Erreur de chargement:', err);
            setError('❌ Erreur lors du chargement des courriers. Vérifiez que le serveur est démarré.');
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

    const resetPage = useCallback(() => {
        setCurrentPage(1);
    }, []);

    useEffect(() => {
        resetPage();
    }, [searchExpediteur, searchObjet, searchService, searchStatut, searchMois, searchAnnee, resetPage]);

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
            if (data.fichier) {
                formData.append('fichier', data.fichier);
            }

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
                statut: 'EN_ATTENTE',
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
            setError('❌ Erreur lors de l\'enregistrement. Vérifiez que le serveur est démarré.');
            alert('❌ Erreur lors de l\'enregistrement. Vérifiez que le serveur est démarré.');
        }
    };

    const handleDelete = async (id: number) => {
        if (window.confirm('Voulez-vous vraiment supprimer ce courrier ?')) {
            try {
                await documentService.deleteDocument(id);
                await loadCouriers();
            } catch (err) {
                console.error('Erreur de suppression:', err);
                setError('❌ Erreur lors de la suppression');
            }
        }
    };

    const handleTraiter = (courier: CourierArrive) => {
        setSelectedCourier(courier);
        setShowTraitementModal(true);
    };

    const handleSaveTraitement = async (data: TraitementData) => {
        try {
            const formData = new FormData();
            formData.append('titre', `Traitement - ${selectedCourier?.objet || 'Courrier'}`);
            formData.append('description', `Traitement du courrier ${selectedCourier?.numeroCorrespondance}`);
            formData.append('contenu', JSON.stringify(data, null, 2));
            formData.append('categorie', 'TRAITEMENT_COURRIER');
            formData.append('motCle', selectedCourier?.numeroCorrespondance || '');

            await documentService.createDocument(formData);
            alert('✅ Traitement enregistré avec succès !');
            setShowTraitementModal(false);
        } catch (err) {
            console.error('Erreur lors de l\'enregistrement du traitement:', err);
            alert('❌ Erreur lors de l\'enregistrement du traitement');
        }
    };

    const getStatutBadge = (statut: string) => {
        const colors: Record<string, string> = {
            'EN_ATTENTE': 'bg-yellow-100 text-yellow-800 border-yellow-200',
            'EN_TRAITEMENT': 'bg-blue-100 text-blue-800 border-blue-200',
            'TRAITE': 'bg-green-100 text-green-800 border-green-200',
            'CLOTURE': 'bg-gray-100 text-gray-800 border-gray-200'
        };
        const labels: Record<string, string> = {
            'EN_ATTENTE': 'En attente',
            'EN_TRAITEMENT': 'En traitement',
            'TRAITE': 'Traité',
            'CLOTURE': 'Clôturé'
        };
        return (
            <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${colors[statut] || 'bg-gray-100'}`}>
                {labels[statut] || statut}
            </span>
        );
    };

    const filteredCouriers = couriers.filter((c: CourierArrive) => {
        const matchExpediteur = c.expediteur.toLowerCase().includes(searchExpediteur.toLowerCase());
        const matchObjet = c.objet.toLowerCase().includes(searchObjet.toLowerCase());
        const matchService = !searchService || c.serviceDestinataire === searchService;
        const matchStatut = !searchStatut || c.statut === searchStatut;

        let matchDate = true;
        if (searchMois || searchAnnee) {
            const date = new Date(c.dateArrivee);
            const mois = String(date.getMonth() + 1).padStart(2, '0');
            const annee = String(date.getFullYear());
            if (searchMois && mois !== searchMois) matchDate = false;
            if (searchAnnee && annee !== searchAnnee) matchDate = false;
        }

        return matchExpediteur && matchObjet && matchService && matchStatut && matchDate;
    });

    const totalItems = filteredCouriers.length;
    const paginatedCouriers = filteredCouriers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const servicesOptions = [...new Set(couriers.map((c: CourierArrive) => c.serviceDestinataire))];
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
                    <button
                        onClick={() => { setEditingCourier(null); setShowModal(true); }}
                        className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-105"
                        title="Nouveau courrier"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                        {error}
                    </div>
                )}

                <div className="bg-white rounded-xl shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Expéditeur</label>
                            <input
                                type="text"
                                placeholder="Rechercher..."
                                value={searchExpediteur}
                                onChange={(e) => setSearchExpediteur(e.target.value)}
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
                                {servicesOptions.map((service) => (
                                    <option key={service} value={service}>{service}</option>
                                ))}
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
                                        {statut === 'EN_ATTENTE' ? 'En attente' :
                                            statut === 'EN_TRAITEMENT' ? 'En traitement' :
                                                statut === 'TRAITE' ? 'Traité' : 'Clôturé'}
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
                                        {mois === '01' ? 'Janvier' :
                                            mois === '02' ? 'Février' :
                                                mois === '03' ? 'Mars' :
                                                    mois === '04' ? 'Avril' :
                                                        mois === '05' ? 'Mai' :
                                                            mois === '06' ? 'Juin' :
                                                                mois === '07' ? 'Juillet' :
                                                                    mois === '08' ? 'Août' :
                                                                        mois === '09' ? 'Septembre' :
                                                                            mois === '10' ? 'Octobre' :
                                                                                mois === '11' ? 'Novembre' : 'Décembre'}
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
                                {anneeOptions.map((annee) => (
                                    <option key={annee} value={annee}>{annee}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-gray-200">
                        <button
                            onClick={() => {
                                setSearchExpediteur('');
                                setSearchObjet('');
                                setSearchService('');
                                setSearchStatut('');
                                setSearchMois('');
                                setSearchAnnee('');
                            }}
                            className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg"
                        >
                            Réinitialiser les filtres
                        </button>
                        <span className="text-sm text-gray-500 self-center">
                            {totalItems} résultat(s)
                        </span>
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
                        <p className="text-gray-500">Aucun courrier enregistré</p>
                        <button onClick={() => setShowModal(true)} className="mt-4 text-blue-600 hover:text-blue-800">Enregistrer un nouveau courrier</button>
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
                                                <button
                                                    onClick={() => handleViewDetail(courier.id)}
                                                    className="text-blue-600 hover:text-blue-800 transition-colors"
                                                    title="Voir le courrier"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                </button>
                                                <button onClick={() => handleTraiter(courier)} className="text-purple-600 hover:text-purple-800 transition-colors" title="Traiter">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={() => handleEdit(courier.id)}
                                                    className="text-green-600 hover:text-green-800 transition-colors"
                                                    title="Modifier"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                    </svg>
                                                </button>
                                                <button onClick={() => handleDelete(courier.id)} className="text-red-600 hover:text-red-800 transition-colors" title="Supprimer">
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

            <DocumentDetailModal
                isOpen={showDetailModal}
                onClose={() => { setShowDetailModal(false); setSelectedDocument(null); }}
                document={selectedDocument}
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