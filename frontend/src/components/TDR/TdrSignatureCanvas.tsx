// frontend/src/components/TDR/TdrSignatureCanvas.tsx

import { useState, useRef, useEffect } from 'react';
import { toast } from 'react-hot-toast';

interface TdrSignatureCanvasProps {
    documentImage: string;
    existingSignature?: string | null;
    existingCachet?: string | null;
    onSignatureSave: (signatureData: string, x: number, y: number, width: number, height: number) => void;
    onCachetSave: (cachetData: string, x: number, y: number, width: number, height: number) => void;
    readonly?: boolean;
    isSigned?: boolean;
}

export default function TdrSignatureCanvas({
                                               documentImage,
                                               existingSignature,
                                               existingCachet,
                                               onSignatureSave,
                                               onCachetSave,
                                               readonly = false,
                                               isSigned = false
                                           }: TdrSignatureCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [drawMode, setDrawMode] = useState<'signature' | 'cachet' | null>(null);
    const [lastPosition, setLastPosition] = useState({ x: 0, y: 0 });

    // 🔥 Positions fixes pour la signature et le cachet
    // Ces valeurs peuvent être modifiées par l'utilisateur via le drag & drop si implémenté
    const signaturePosition = { x: 100, y: 100, width: 150, height: 80 };
    const cachetPosition = { x: 300, y: 300, width: 120, height: 120 };

    // Déclarer les fonctions avant de les utiliser dans useEffect
    const drawExistingSignature = (ctx: CanvasRenderingContext2D, signatureData: string) => {
        const img = new Image();
        img.onload = () => {
            ctx.drawImage(img, signaturePosition.x, signaturePosition.y, signaturePosition.width, signaturePosition.height);
        };
        img.src = signatureData;
    };

    const drawExistingCachet = (ctx: CanvasRenderingContext2D, cachetData: string) => {
        const img = new Image();
        img.onload = () => {
            ctx.drawImage(img, cachetPosition.x, cachetPosition.y, cachetPosition.width, cachetPosition.height);
        };
        img.src = cachetData;
    };

    // Charger l'image du document
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const img = new Image();
        img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);

            // Dessiner les signatures existantes
            if (existingSignature) {
                drawExistingSignature(ctx, existingSignature);
            }
            if (existingCachet) {
                drawExistingCachet(ctx, existingCachet);
            }
        };
        img.src = documentImage;
    }, [documentImage, existingSignature, existingCachet]);

    // Gestion du dessin
    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (readonly || isSigned || !drawMode) return;
        setIsDrawing(true);
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
            setLastPosition({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            });
        }
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing || !drawMode) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        ctx.beginPath();
        ctx.moveTo(lastPosition.x, lastPosition.y);
        ctx.lineTo(x, y);
        ctx.strokeStyle = drawMode === 'signature' ? '#2563eb' : '#ea580c';
        ctx.lineWidth = drawMode === 'signature' ? 2 : 4;
        ctx.stroke();

        setLastPosition({ x, y });
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    // Sauvegarder la signature
    const saveSignature = () => {
        const canvas = canvasRef.current;
        if (!canvas) {
            toast.error('❌ Erreur: Canvas non disponible');
            return;
        }

        // Extraire la signature du canvas
        const signatureData = canvas.toDataURL('image/png');
        onSignatureSave(
            signatureData,
            signaturePosition.x,
            signaturePosition.y,
            signaturePosition.width,
            signaturePosition.height
        );
        toast.success('✅ Signature enregistrée');
    };

    // Sauvegarder le cachet
    const saveCachet = () => {
        const canvas = canvasRef.current;
        if (!canvas) {
            toast.error('❌ Erreur: Canvas non disponible');
            return;
        }

        // Extraire le cachet du canvas
        const cachetData = canvas.toDataURL('image/png');
        onCachetSave(
            cachetData,
            cachetPosition.x,
            cachetPosition.y,
            cachetPosition.width,
            cachetPosition.height
        );
        toast.success('✅ Cachet enregistré');
    };

    return (
        <div ref={containerRef} className="relative">
            <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-2">
                <button
                    onClick={() => setDrawMode('signature')}
                    className={`px-3 py-2 rounded-lg text-sm font-medium ${
                        drawMode === 'signature'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                    ✍️ Signature
                </button>
                <button
                    onClick={() => setDrawMode('cachet')}
                    className={`px-3 py-2 rounded-lg text-sm font-medium ${
                        drawMode === 'cachet'
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                    📜 Cachet
                </button>
                {drawMode && (
                    <button
                        onClick={() => setDrawMode(null)}
                        className="px-3 py-2 rounded-lg text-sm font-medium bg-red-100 text-red-700 hover:bg-red-200"
                    >
                        ❌ Arrêter
                    </button>
                )}
                {!readonly && !isSigned && drawMode === 'signature' && (
                    <button
                        onClick={saveSignature}
                        className="px-3 py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700"
                    >
                        💾 Sauvegarder signature
                    </button>
                )}
                {!readonly && !isSigned && drawMode === 'cachet' && (
                    <button
                        onClick={saveCachet}
                        className="px-3 py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700"
                    >
                        💾 Sauvegarder cachet
                    </button>
                )}
            </div>

            <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                className="max-w-full h-auto"
                style={{ cursor: drawMode ? 'crosshair' : 'default' }}
            />
        </div>
    );
}