// frontend/src/components/Courrier/SignaturePad.tsx

import { useState, useEffect, useRef, useCallback } from 'react';

interface SignaturePadProps {
    onSave: (data: string) => void;
    onClear: () => void;
    existingSignature?: string;
}

export const SignaturePad = ({ onSave, onClear, existingSignature }: SignaturePadProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasSignature, setHasSignature] = useState(false);
    const [context, setContext] = useState<CanvasRenderingContext2D | null>(null);
    const [mode, setMode] = useState<'draw' | 'import'>('draw');
    const [signatureData, setSignatureData] = useState<string | null>(null);

    // 🔥 Initialisation du canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) {
            console.log('⏳ Canvas pas encore disponible');
            return;
        }

        console.log('✅ Canvas trouvé, initialisation...');

        const rect = canvas.getBoundingClientRect();
        const width = Math.max(rect.width || 500, 300);
        const height = 200;

        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 2.5;
            setContext(ctx);

            // Fond blanc
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, width, height);
        }

        // Si une signature existe déjà, la charger
        if (existingSignature) {
            loadExistingSignature(existingSignature);
        }

        return () => {
            // Nettoyer
            setContext(null);
        };
    }, [existingSignature]);

    // 🔥 Recharger la signature si elle change
    useEffect(() => {
        if (existingSignature && context) {
            loadExistingSignature(existingSignature);
        }
    }, [existingSignature, context]);

    const loadExistingSignature = (signatureData: string) => {
        const canvas = canvasRef.current;
        if (!canvas || !context) return;

        const img = new Image();
        img.onload = () => {
            context.clearRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = 'white';
            context.fillRect(0, 0, canvas.width, canvas.height);

            // Centrer l'image
            const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
            const x = (canvas.width - img.width * scale) / 2;
            const y = (canvas.height - img.height * scale) / 2;
            context.drawImage(img, x, y, img.width * scale, img.height * scale);
            setHasSignature(true);
            setSignatureData(signatureData);
            console.log('✅ Signature existante chargée');
        };
        img.onerror = () => {
            console.error('❌ Erreur lors du chargement de la signature');
        };
        img.src = signatureData;
    };

    const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };

        const rect = canvas.getBoundingClientRect();
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    };

    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        if (mode !== 'draw') return;
        e.preventDefault();
        if (!context) return;

        const { x, y } = getCoordinates(e);
        setIsDrawing(true);
        setHasSignature(true);
        setSignatureData(null);
        context.beginPath();
        context.moveTo(x, y);
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        if (mode !== 'draw') return;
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
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        setHasSignature(false);
        setSignatureData(null);
        onClear();
        context.beginPath();
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // 🔥 CORRECTION : Utiliser un état local pour la signature
    const saveSignature = () => {
        console.log('📤 Tentative de sauvegarde de la signature...');

        // Si on a déjà une signature en mémoire, l'utiliser
        if (signatureData) {
            console.log('✅ Utilisation de la signature en mémoire');
            onSave(signatureData);
            return;
        }

        // Sinon, récupérer depuis le canvas
        const canvas = canvasRef.current;
        if (!canvas) {
            console.error('❌ Canvas non trouvé');
            alert('❌ Erreur: Le canvas n\'est pas disponible. Veuillez réessayer.');
            return;
        }

        try {
            // Vérifier que le canvas a une taille valide
            if (canvas.width === 0 || canvas.height === 0) {
                console.error('❌ Canvas a une taille invalide');
                alert('❌ Le canvas n\'est pas correctement initialisé.');
                return;
            }

            // Récupérer les données du canvas
            const dataUrl = canvas.toDataURL('image/png');
            console.log('📸 Canvas exporté, taille:', dataUrl.length);

            // Vérifier que l'image n'est pas vide
            const emptyDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
            if (!dataUrl || dataUrl === emptyDataUrl || dataUrl.length < 1000) {
                alert('⚠️ Veuillez dessiner ou importer une signature avant de valider.');
                return;
            }

            // Sauvegarder dans l'état local
            setSignatureData(dataUrl);
            console.log('✅ Signature sauvegardée en mémoire');
            onSave(dataUrl);

        } catch (error) {
            console.error('❌ Erreur lors de la sauvegarde:', error);
            alert('❌ Erreur lors de la sauvegarde de la signature');
        }
    };

    const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            loadExistingSignature(dataUrl);
            setHasSignature(true);
            setSignatureData(dataUrl);
            console.log('✅ Signature importée avec succès');
        };
        reader.onerror = () => {
            alert('❌ Erreur lors de la lecture du fichier');
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="space-y-3">
            {/* Sélecteur de mode */}
            <div className="flex gap-2 bg-gray-100 rounded-lg p-1">
                <button
                    type="button"
                    onClick={() => setMode('draw')}
                    className={`flex-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                        mode === 'draw'
                            ? 'bg-white text-gray-800 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    ✍️ Dessiner
                </button>
                <button
                    type="button"
                    onClick={() => setMode('import')}
                    className={`flex-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                        mode === 'import'
                            ? 'bg-white text-gray-800 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    📁 Importer
                </button>
            </div>

            {/* Zone de dessin ou d'import */}
            {mode === 'draw' ? (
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
                            cursor: mode === 'draw'
                                ? 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'1.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z\'/%3E%3C/svg%3E") 0 22, crosshair'
                                : 'default'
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
            ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center bg-gray-50 hover:bg-gray-100 transition-colors">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileImport}
                        className="hidden"
                    />
                    <div className="flex flex-col items-center gap-2">
                        <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <p className="text-sm text-gray-600">Cliquez pour importer une image de signature</p>
                        <p className="text-xs text-gray-400">PNG, JPG, JPEG (fond transparent recommandé)</p>
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                        >
                            Choisir une image
                        </button>
                        {hasSignature && (
                            <p className="text-sm text-green-600 mt-2">✓ Signature importée</p>
                        )}
                    </div>
                </div>
            )}

            {/* Boutons d'action */}
            <div className="flex items-center gap-3 flex-wrap">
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