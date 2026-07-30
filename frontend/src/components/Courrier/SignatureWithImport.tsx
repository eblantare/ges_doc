import { useState, useEffect, useRef } from 'react';

interface SignatureWithImportProps {
    onSave: (data: string) => void;
    onClear: () => void;
    documentPreview?: string;
}

export const SignatureWithImport = ({ onSave, onClear, documentPreview }: SignatureWithImportProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasSignature, setHasSignature] = useState(false);
    const [context, setContext] = useState<CanvasRenderingContext2D | null>(null);
    const [importedImage, setImportedImage] = useState<HTMLImageElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
    const [showPreview, setShowPreview] = useState(false);
    const [canvasWidth, setCanvasWidth] = useState(500);
    const [canvasHeight, setCanvasHeight] = useState(300);

    // Initialiser le canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const width = rect.width || 500;
        const height = 300;

        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        canvas.width = width;
        canvas.height = height;

        setCanvasWidth(width);
        setCanvasHeight(height);

        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 2.5;
            setContext(ctx);

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
        }

        const handleResize = () => {
            const newRect = canvas.getBoundingClientRect();
            const newWidth = newRect.width || 500;
            const imageData = ctx?.getImageData(0, 0, canvas.width, canvas.height);

            canvas.style.width = `${newWidth}px`;
            canvas.width = newWidth;
            canvas.height = height;
            setCanvasWidth(newWidth);

            if (ctx) {
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = '#1a1a1a';
                ctx.lineWidth = 2.5;
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, newWidth, height);

                if (imageData && hasSignature) {
                    ctx.putImageData(imageData, 0, 0);
                }

                if (importedImage) {
                    ctx.drawImage(importedImage, dragPosition.x, dragPosition.y, 150, 60);
                }
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [hasSignature, importedImage, dragPosition]);

    // Redessiner quand l'image importée change
    useEffect(() => {
        if (!context || !importedImage) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        context.clearRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(importedImage, dragPosition.x, dragPosition.y, 150, 60);
        setHasSignature(true);
    }, [importedImage, dragPosition, context]);

    const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };

        const rect = canvas.getBoundingClientRect();
        let clientX: number, clientY: number;

        if ('touches' in e) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }

        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    };

    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        e.preventDefault();
        if (!context || importedImage) return;

        const { x, y } = getCoordinates(e);
        setIsDrawing(true);
        setHasSignature(true);
        context.beginPath();
        context.moveTo(x, y);
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        e.preventDefault();
        if (!isDrawing || !context || importedImage) return;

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

    // Gestion de l'import d'image
    const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
        if (!validTypes.includes(file.type)) {
            alert('❌ Veuillez importer une image PNG, JPG ou JPEG.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = canvasRef.current;
                if (!canvas || !context) return;

                const x = (canvas.width - 150) / 2;
                const y = canvas.height - 80;

                setDragPosition({ x, y });
                setImportedImage(img);
                setHasSignature(true);

                context.clearRect(0, 0, canvas.width, canvas.height);
                context.fillStyle = '#ffffff';
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.drawImage(img, x, y, 150, 60);
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    // GLISSER-DÉPOSER DE LA SIGNATURE
    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!importedImage) return;
        setIsDragging(true);
        const { x, y } = getCoordinates(e);
        setDragPosition({
            x: x - 75,
            y: y - 30
        });
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDragging || !importedImage || !context) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const { x, y } = getCoordinates(e);
        const newX = Math.max(0, Math.min(canvas.width - 150, x - 75));
        const newY = Math.max(0, Math.min(canvas.height - 60, y - 30));

        setDragPosition({ x: newX, y: newY });

        context.clearRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(importedImage, newX, newY, 150, 60);
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    // ACTIONS
    const clearSignature = () => {
        const canvas = canvasRef.current;
        if (!canvas || !context) return;

        context.clearRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        setHasSignature(false);
        setImportedImage(null);
        setDragPosition({ x: 0, y: 0 });
        onClear();
        context.beginPath();

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const saveSignature = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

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

    const togglePreview = () => {
        setShowPreview(!showPreview);
    };

    // Gestionnaire pour les événements tactiles
    const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
        if (importedImage) {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = canvasRef.current?.getBoundingClientRect();
            if (!rect) return;
            const x = (touch.clientX - rect.left) - 75;
            const y = (touch.clientY - rect.top) - 30;
            setDragPosition({ x: Math.max(0, x), y: Math.max(0, y) });
            setIsDragging(true);
        } else {
            startDrawing(e);
        }
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
        if (importedImage && isDragging) {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = canvasRef.current?.getBoundingClientRect();
            if (!rect || !context) return;
            const canvas = canvasRef.current;
            if (!canvas) return;

            const x = Math.max(0, Math.min(canvas.width - 150, (touch.clientX - rect.left) - 75));
            const y = Math.max(0, Math.min(canvas.height - 60, (touch.clientY - rect.top) - 30));

            setDragPosition({ x, y });

            context.clearRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            if (importedImage) {
                context.drawImage(importedImage, x, y, 150, 60);
            }
        } else {
            draw(e);
        }
    };

    const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
        if (importedImage && isDragging) {
            setIsDragging(false);
        } else {
            endDrawing(e);
        }
    };

    return (
        <div className="space-y-4">
            {/* Barre d'outils */}
            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 text-sm bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center gap-2"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0l-4 4m4-4v12" />
                    </svg>
                    Importer signature
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleFileImport}
                    className="hidden"
                />

                {documentPreview && (
                    <button
                        type="button"
                        onClick={togglePreview}
                        className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-2"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        {showPreview ? 'Masquer aperçu' : 'Aperçu document'}
                    </button>
                )}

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

            {/* Zone de dessin / signature */}
            <div className="relative border-2 border-gray-300 rounded-xl overflow-hidden bg-white shadow-inner" style={{ width: '100%' }}>
                <canvas
                    ref={canvasRef}
                    onMouseDown={importedImage ? handleMouseDown : startDrawing}
                    onMouseMove={importedImage ? handleMouseMove : draw}
                    onMouseUp={importedImage ? handleMouseUp : endDrawing}
                    onMouseLeave={importedImage ? handleMouseUp : endDrawing}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className="w-full touch-none signature-canvas"
                    style={{
                        touchAction: 'none',
                        height: '300px',
                        display: 'block',
                        cursor: importedImage ? 'grab' : 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'1.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z\'/%3E%3C/svg%3E") 0 22, crosshair'
                    }}
                />

                {!hasSignature && !importedImage && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="text-center text-gray-400 select-none">
                            <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                            <p className="text-sm">Dessinez votre signature</p>
                            <p className="text-xs text-gray-400 mt-1">ou importez une image</p>
                        </div>
                    </div>
                )}

                {importedImage && isDragging && (
                    <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 bg-blue-500 text-white text-xs px-3 py-1 rounded-full opacity-75">
                        Déplacez la signature
                    </div>
                )}
            </div>

            {/* Aperçu du document */}
            {showPreview && documentPreview && (
                <div className="border-2 border-gray-200 rounded-xl overflow-hidden">
                    <div className="bg-gray-100 px-4 py-2 border-b border-gray-200 flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-700">📄 Aperçu du document</span>
                        <button onClick={togglePreview} className="text-gray-400 hover:text-gray-600">
                            ✕
                        </button>
                    </div>
                    <div className="p-4 bg-white max-h-96 overflow-auto">
                        {documentPreview.startsWith('data:image') ? (
                            <img src={documentPreview} alt="Aperçu" className="max-w-full" />
                        ) : documentPreview.endsWith('.pdf') ? (
                            <iframe src={documentPreview} className="w-full h-80" title="Aperçu PDF" />
                        ) : (
                            <div className="text-center text-gray-400 py-8">
                                <p>Aperçu non disponible</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};