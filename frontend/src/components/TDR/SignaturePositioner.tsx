// frontend/src/components/TDR/SignaturePositioner.tsx

import { useState, useRef, useEffect } from 'react';

interface SignaturePositionerProps {
    documentUrl: string;
    signatureData: string;
    onPositionSave: (x: number, y: number, width: number, height: number) => void;
    onCancel: () => void;
}

export default function SignaturePositioner({
                                                documentUrl,
                                                signatureData,
                                                onPositionSave,
                                                onCancel
                                            }: SignaturePositionerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState({ x: 0, y: 0, width: 150, height: 80 });
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

    useEffect(() => {
        if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            setPosition({
                x: rect.width / 2 - 75,
                y: rect.height / 2 - 40,
                width: 150,
                height: 80
            });
        }
    }, []);

    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) return;
        setIsDragging(true);
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
            setDragOffset({
                x: e.clientX - rect.left - position.x,
                y: e.clientY - rect.top - position.y
            });
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging && !isResizing) return;
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;

        if (isDragging) {
            setPosition(prev => ({
                ...prev,
                x: Math.max(0, Math.min(rect.width - prev.width, e.clientX - rect.left - dragOffset.x)),
                y: Math.max(0, Math.min(rect.height - prev.height, e.clientY - rect.top - dragOffset.y))
            }));
        }

        if (isResizing) {
            const newWidth = Math.max(50, e.clientX - rect.left - position.x);
            const newHeight = Math.max(30, newWidth * (position.height / position.width));
            setPosition(prev => ({
                ...prev,
                width: Math.min(rect.width - position.x, newWidth),
                height: Math.min(rect.height - position.y, newHeight)
            }));
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setIsResizing(false);
    };

    const handleSave = () => {
        onPositionSave(position.x, position.y, position.width, position.height);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-auto">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white">Positionner la signature</h2>
                    <button onClick={onCancel} className="text-white hover:text-gray-200">✕</button>
                </div>

                <div className="p-4">
                    <div
                        ref={containerRef}
                        className="relative bg-gray-100 rounded-lg overflow-hidden"
                        style={{ minHeight: '500px' }}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                    >
                        <img
                            src={documentUrl}
                            alt="Document"
                            className="w-full h-auto"
                            style={{ pointerEvents: 'none' }}
                        />

                        {/* Signature draggable */}
                        <div
                            className="absolute border-2 border-blue-500 border-dashed cursor-move bg-white bg-opacity-50"
                            style={{
                                left: position.x,
                                top: position.y,
                                width: position.width,
                                height: position.height,
                            }}
                            onMouseDown={handleMouseDown}
                        >
                            <img
                                src={signatureData}
                                alt="Signature"
                                className="w-full h-full object-contain"
                                draggable={false}
                            />

                            {/* Handle de redimensionnement */}
                            <div
                                className="absolute bottom-0 right-0 w-4 h-4 bg-blue-500 cursor-se-resize"
                                style={{ transform: 'translate(50%, 50%)' }}
                                onMouseDown={(e) => {
                                    e.stopPropagation();
                                    setIsResizing(true);
                                }}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 mt-4 pt-4 border-t">
                        <button
                            onClick={onCancel}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Annuler
                        </button>
                        <button
                            onClick={handleSave}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                        >
                            ✅ Appliquer la position
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}