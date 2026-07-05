// frontend/src/components/SignaturePad/SignaturePad.tsx
import { useState, useRef } from 'react';

interface SignaturePadProps {
    onSave: (signatureData: string) => void;
    onCancel: () => void;
    title?: string;
    size?: 'sm' | 'md' | 'lg';
}

export default function SignaturePad({ onSave, onCancel, title = "Signez ici", size = 'md' }: SignaturePadProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [lastX, setLastX] = useState(0);
    const [lastY, setLastY] = useState(0);
    const [hasSignature, setHasSignature] = useState(false);

    const sizes = {
        sm: { width: 300, height: 120 },
        md: { width: 400, height: 160 },
        lg: { width: 500, height: 200 }
    };

    const { width, height } = sizes[size];

    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
        const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

        setIsDrawing(true);
        setLastX(x);
        setLastY(y);
        setHasSignature(true);
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const rect = canvas.getBoundingClientRect();
        const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
        const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(x, y);
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        setLastX(x);
        setLastY(y);
    };

    const endDrawing = () => {
        setIsDrawing(false);
    };

    const clearSignature = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setHasSignature(false);
    };

    const saveSignature = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const signatureData = canvas.toDataURL('image/png');
        onSave(signatureData);
    };

    return (
        <div className="bg-white rounded-xl shadow-lg p-6 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span>✍️</span>
                    <span>Dessinez votre signature</span>
                </div>
            </div>

            <div className="border-2 border-gray-200 rounded-lg overflow-hidden bg-white">
                <canvas
                    ref={canvasRef}
                    width={width}
                    height={height}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={endDrawing}
                    onMouseLeave={endDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={endDrawing}
                    className="w-full cursor-crosshair touch-none"
                    style={{ touchAction: 'none' }}
                />
            </div>

            <div className="flex justify-between items-center mt-4">
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={clearSignature}
                        className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50"
                    >
                        Effacer
                    </button>
                    {hasSignature && (
                        <span className="text-xs text-green-600 self-center">✓ Signature dessinée</span>
                    )}
                </div>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 border rounded hover:bg-gray-50"
                    >
                        Annuler
                    </button>
                    <button
                        type="button"
                        onClick={saveSignature}
                        disabled={!hasSignature}
                        className={`px-4 py-2 rounded font-medium ${
                            hasSignature
                                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                    >
                        Valider la signature
                    </button>
                </div>
            </div>
        </div>
    );
}