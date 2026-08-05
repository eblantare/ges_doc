// frontend/src/components/TDR/SignatureEditor.tsx

import { useState, useRef } from 'react';

interface SignatureEditorProps {
    onSave: (data: string) => void;
    onCancel: () => void;
    existingSignature?: string;
    title?: string;
}

export default function SignatureEditor({
                                            onSave,
                                            onCancel,
                                            existingSignature,
                                            title: _title = 'Signature' // 🔥 CORRECTION : Ajouter underscore pour indiquer que le paramètre est volontairement non utilisé
                                        }: SignatureEditorProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [mode, setMode] = useState<'draw' | 'import'>('draw');
    const [signatureData, setSignatureData] = useState<string | null>(existingSignature || null);

    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) * (canvas.width / rect.width);
        const y = (e.clientY - rect.top) * (canvas.height / rect.height);

        setIsDrawing(true);
        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) * (canvas.width / rect.width);
        const y = (e.clientY - rect.top) * (canvas.height / rect.height);

        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    const endDrawing = () => {
        setIsDrawing(false);
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.beginPath();
        setSignatureData(canvas.toDataURL('image/png'));
    };

    const clearSignature = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        setSignatureData(null);
    };

    const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            setSignatureData(dataUrl);
            const canvas = canvasRef.current;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            const img = new Image();
            img.onload = () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            };
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    };

    const handleSave = () => {
        if (signatureData) {
            onSave(signatureData);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={() => setMode('draw')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        mode === 'draw'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                    ✍️ Dessiner
                </button>
                <button
                    type="button"
                    onClick={() => setMode('import')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        mode === 'import'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                    📁 Importer
                </button>
            </div>

            {mode === 'draw' ? (
                <div className="border-2 border-gray-300 rounded-lg overflow-hidden bg-white">
                    <canvas
                        ref={canvasRef}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={endDrawing}
                        onMouseLeave={endDrawing}
                        width={500}
                        height={150}
                        className="w-full touch-none cursor-crosshair"
                        style={{ height: '150px' }}
                    />
                </div>
            ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center bg-gray-50">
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
                        <p className="text-sm text-gray-600">Cliquez pour importer une signature</p>
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                        >
                            Choisir une image
                        </button>
                    </div>
                </div>
            )}

            {signatureData && (
                <div className="border rounded-lg p-2 bg-white inline-block">
                    <img src={signatureData} alt="Signature" className="h-12" />
                </div>
            )}

            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={clearSignature}
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm"
                >
                    Effacer
                </button>
                {signatureData && (
                    <button
                        type="button"
                        onClick={handleSave}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm"
                    >
                        ✅ Valider
                    </button>
                )}
                <button
                    type="button"
                    onClick={onCancel}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm"
                >
                    Annuler
                </button>
            </div>
        </div>
    );
}