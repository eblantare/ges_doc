// frontend/src/components/TDR/TdrDocumentViewer.tsx

import { useState, useRef, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import { SignaturePad } from '../Courrier/SignaturePad';
import { documentConversionService } from '../../services/documentConversion.service';

interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface TdrDocumentViewerProps {
    documentUrl: string;
    documentFile?: File | null;
    signatureData?: string | null;
    cachetData?: string | null;
    signatureRect?: Rect | null;
    cachetRect?: Rect | null;
    onSignatureSave?: (signatureData: string, x: number, y: number, width: number, height: number) => void;
    onCachetSave?: (cachetData: string, x: number, y: number, width: number, height: number) => void;
    onSignatureFinalized?: () => void | Promise<void>;
    onClose: () => void;
    readonly?: boolean;
    statut?: string;
}

export default function TdrDocumentViewer({
                                              documentUrl,
                                              documentFile,
                                              signatureData: initialSignatureData,
                                              cachetData: initialCachetData,
                                              signatureRect,
                                              cachetRect,
                                              onSignatureSave,
                                              onCachetSave,
                                              onSignatureFinalized,
                                              onClose,
                                              readonly = false,
                                              statut = 'BROUILLON'
                                          }: TdrDocumentViewerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    // 🔥 Conteneur qui enveloppe TOUTES les pages empilées en DOM (plus un seul <img> géant) —
    // c'est toujours LA référence pour tout calcul de position/drag de la signature et du cachet,
    // mais sa hauteur n'est plus limitée par une taille de canvas puisqu'il n'y a plus de canvas
    // fusionné : chaque page est un élément <img> indépendant.
    const docWrapperRef = useRef<HTMLDivElement>(null);
    const pageRefs = useRef<(HTMLImageElement | null)[]>([]);
    const fileInputCachetRef = useRef<HTMLInputElement>(null);

    // 🔥 Un tableau d'images (une par page) au lieu d'une seule image fusionnée.
    const [documentPages, setDocumentPages] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fileType, setFileType] = useState<string>('');

    const [signatureData, setSignatureData] = useState<string | null>(initialSignatureData || null);
    const [signaturePosition, setSignaturePosition] = useState<Rect>(
        signatureRect ?? { x: 100, y: 100, width: 150, height: 80 }
    );
    const [isDraggingSignature, setIsDraggingSignature] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [showSignature, setShowSignature] = useState(true);
    const [showSignaturePad, setShowSignaturePad] = useState(false);

    const [cachetData, setCachetData] = useState<string | null>(initialCachetData || null);
    const [cachetPosition, setCachetPosition] = useState<Rect>(
        cachetRect ?? { x: 300, y: 300, width: 120, height: 120 }
    );
    const [isDraggingCachet, setIsDraggingCachet] = useState(false);
    const [cachetDragOffset, setCachetDragOffset] = useState({ x: 0, y: 0 });
    const [showCachet, setShowCachet] = useState(true);

    const [isSigned, setIsSigned] = useState(statut === 'SIGNE');

    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

    const getFileIcon = (type: string): string => {
        const icons: Record<string, string> = {
            'pdf': '📄', 'docx': '📝', 'doc': '📝', 'xlsx': '📊', 'xls': '📊',
            'pptx': '📑', 'ppt': '📑', 'png': '🖼️', 'jpg': '🖼️', 'jpeg': '🖼️',
            'gif': '🖼️', 'bmp': '🖼️'
        };
        return icons[type] || '📎';
    };

    useEffect(() => {
        const loadDocument = async () => {
            if (!documentUrl && !documentFile) return;

            setIsLoading(true);
            setError(null);
            loadedPagesCount.current = 0;

            try {
                let pages: string[];

                if (documentFile) {
                    setFileType(documentFile.name.split('.').pop()?.toLowerCase() || '');
                    pages = await documentConversionService.convertToPageImages(documentFile);
                    setDocumentPages(pages);
                    return;
                }

                if (documentUrl) {
                    const filename = documentUrl.split('/').pop() || '';
                    const ext = filename.split('.').pop()?.toLowerCase() || '';
                    setFileType(ext);

                    const fullUrl = documentUrl.startsWith('http')
                        ? documentUrl
                        : `${API_BASE_URL}${documentUrl}`;

                    if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg'].includes(ext)) {
                        setDocumentPages([fullUrl]);
                        return;
                    }

                    const response = await fetch(fullUrl, { credentials: 'include' });
                    if (!response.ok) {
                        throw new Error(`Impossible de télécharger le fichier (${response.status})`);
                    }
                    const blob = await response.blob();
                    const file = new File([blob], filename, { type: blob.type });
                    pages = await documentConversionService.convertToPageImages(file);
                    setDocumentPages(pages);
                }
            } catch (err) {
                console.error('❌ Erreur chargement document:', err);
                setError('Impossible de convertir le document.');
                toast.error('❌ Erreur lors du chargement du document');
            } finally {
                setIsLoading(false);
            }
        };

        loadDocument();
    }, [documentUrl, documentFile, API_BASE_URL]);

    useEffect(() => {
        if (signatureRect) setSignaturePosition(signatureRect);
    }, [signatureRect]);

    useEffect(() => {
        if (cachetRect) setCachetPosition(cachetRect);
    }, [cachetRect]);

    const hasAutoCenteredSignature = useRef(false);
    const hasAutoCenteredCachet = useRef(false);
    const loadedPagesCount = useRef(0);

    // 🔥 Ne recentre qu'une fois TOUTES les pages chargées (sinon docWrapperRef.height serait
    // encore incomplet et la signature atterrirait trop haut).
    const handlePageLoad = () => {
        loadedPagesCount.current += 1;
        if (loadedPagesCount.current === documentPages.length) {
            recenterOverlays();
        }
    };

    const recenterOverlays = () => {
        const rect = docWrapperRef.current?.getBoundingClientRect();
        if (!rect || rect.width === 0 || rect.height === 0) return;

        if (!signatureRect && !hasAutoCenteredSignature.current) {
            // 🔥 Position par défaut EN FIN DE DERNIÈRE PAGE (bas du document réel, quel que
            // soit le nombre de pages) — plus de risque d'atterrir "perdue" au milieu.
            setSignaturePosition({
                x: 40,
                y: Math.max(20, rect.height - 150),
                width: 150,
                height: 80
            });
            hasAutoCenteredSignature.current = true;
        }

        if (!cachetRect && !hasAutoCenteredCachet.current) {
            setCachetPosition({
                x: rect.width - 160,
                y: Math.max(20, rect.height - 160),
                width: 120,
                height: 120
            });
            hasAutoCenteredCachet.current = true;
        }
    };

    const handleSignatureMouseDown = (e: React.MouseEvent) => {
        if (readonly || isSigned) return;
        e.stopPropagation();
        setIsDraggingSignature(true);
        const rect = docWrapperRef.current?.getBoundingClientRect();
        if (rect) {
            setDragOffset({
                x: e.clientX - rect.left - signaturePosition.x,
                y: e.clientY - rect.top - signaturePosition.y
            });
        }
    };

    const handleCachetMouseDown = (e: React.MouseEvent) => {
        if (readonly || isSigned) return;
        e.stopPropagation();
        setIsDraggingCachet(true);
        const rect = docWrapperRef.current?.getBoundingClientRect();
        if (rect) {
            setCachetDragOffset({
                x: e.clientX - rect.left - cachetPosition.x,
                y: e.clientY - rect.top - cachetPosition.y
            });
        }
    };

    const handleSignatureSave = (signatureDataUrl: string) => {
        setSignatureData(signatureDataUrl);
        setShowSignaturePad(false);
        toast.success('✅ Signature créée avec succès');
    };

    const handleCachetImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            setCachetData(dataUrl);
            if (onCachetSave && !isSigned) {
                onCachetSave(dataUrl, cachetPosition.x, cachetPosition.y, cachetPosition.width, cachetPosition.height);
            }
            toast.success('✅ Cachet importé avec succès');
        };
        reader.readAsDataURL(file);
        if (fileInputCachetRef.current) {
            fileInputCachetRef.current.value = '';
        }
    };

    const handleSignDocument = async () => {
        if (!signatureData) {
            toast.error('⚠️ Veuillez ajouter une signature avant de signer');
            return;
        }
        if (onSignatureSave) {
            onSignatureSave(signatureData, signaturePosition.x, signaturePosition.y, signaturePosition.width, signaturePosition.height);
        }
        try {
            if (onSignatureFinalized) {
                await onSignatureFinalized();
            }
            setIsSigned(true);
            toast.success('✅ Document signé avec succès !');
        } catch (err) {
            console.error('Erreur lors de la finalisation de la signature:', err);
            toast.error('❌ La signature n\'a pas pu être enregistrée définitivement. Réessayez.');
        }
    };

    const loadImageEl = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });

    // 🔥 Télécharger le document signé — génère un vrai PDF MULTI-PAGES : une page PDF par
    // page source, chacune à sa taille native. Plus aucune limite de hauteur possible (chaque
    // page est traitée indépendamment), donc plus jamais de bas de dernière page coupé.
    const handleDownloadSigned = async () => {
        if (documentPages.length === 0 || !docWrapperRef.current) {
            toast.error('⚠️ Aucun document à télécharger');
            return;
        }
        try {
            let pdf: jsPDF | null = null;

            for (let i = 0; i < documentPages.length; i++) {
                const naturalImg = await loadImageEl(documentPages[i]);
                const pageW = naturalImg.naturalWidth;
                const pageH = naturalImg.naturalHeight;

                const canvas = document.createElement('canvas');
                canvas.width = pageW;
                canvas.height = pageH;
                const ctx = canvas.getContext('2d')!;
                ctx.drawImage(naturalImg, 0, 0);

                // Position/hauteur RÉELLEMENT affichées de cette page dans le viewer (via le DOM,
                // pas de calcul manuel) : sert à savoir si la signature/le cachet tombe dessus,
                // et à quelle position relative dans cette page précise.
                const pageEl = pageRefs.current[i];
                const displayTop = pageEl?.offsetTop ?? 0;
                const displayHeight = pageEl?.offsetHeight ?? pageH;
                const displayWidth = pageEl?.offsetWidth ?? pageW;
                const scale = pageW / displayWidth;

                const drawOverlayIfOnThisPage = async (data: string | null, show: boolean, pos: Rect) => {
                    if (!data || !show) return;
                    const overlayCenterY = pos.y + pos.height / 2;
                    if (overlayCenterY >= displayTop && overlayCenterY < displayTop + displayHeight) {
                        const overlayImg = await loadImageEl(data);
                        ctx.drawImage(
                            overlayImg,
                            pos.x * scale,
                            (pos.y - displayTop) * scale,
                            pos.width * scale,
                            pos.height * scale
                        );
                    }
                };

                await drawOverlayIfOnThisPage(signatureData, showSignature, signaturePosition);
                await drawOverlayIfOnThisPage(cachetData, showCachet, cachetPosition);

                const imgData = canvas.toDataURL('image/jpeg', 0.92);
                const orientation = pageW > pageH ? 'landscape' : 'portrait';

                if (!pdf) {
                    pdf = new jsPDF({ unit: 'px', format: [pageW, pageH], orientation });
                } else {
                    pdf.addPage([pageW, pageH], orientation);
                }
                pdf.addImage(imgData, 'JPEG', 0, 0, pageW, pageH);
            }

            pdf!.save(`document-signe-${Date.now()}.pdf`);
            toast.success('✅ Document téléchargé');
        } catch (err) {
            console.error('Erreur téléchargement document signé:', err);
            toast.error('❌ Erreur lors du téléchargement (image protégée par CORS ?)');
        }
    };

    useEffect(() => {
        const handleGlobalMouseMove = (e: MouseEvent) => {
            const rect = docWrapperRef.current?.getBoundingClientRect();
            if (!rect) return;

            if (isDraggingSignature) {
                setSignaturePosition(prev => ({
                    ...prev,
                    x: Math.max(0, Math.min(rect.width - prev.width, e.clientX - rect.left - dragOffset.x)),
                    y: Math.max(0, Math.min(rect.height - prev.height, e.clientY - rect.top - dragOffset.y))
                }));
            }

            if (isDraggingCachet) {
                setCachetPosition(prev => ({
                    ...prev,
                    x: Math.max(0, Math.min(rect.width - prev.width, e.clientX - rect.left - cachetDragOffset.x)),
                    y: Math.max(0, Math.min(rect.height - prev.height, e.clientY - rect.top - cachetDragOffset.y))
                }));
            }
        };

        const handleGlobalMouseUp = () => {
            if (isDraggingSignature) {
                setIsDraggingSignature(false);
                if (onSignatureSave && !readonly && !isSigned && signatureData) {
                    onSignatureSave(signatureData, signaturePosition.x, signaturePosition.y, signaturePosition.width, signaturePosition.height);
                }
            }
            if (isDraggingCachet) {
                setIsDraggingCachet(false);
                if (onCachetSave && !readonly && !isSigned && cachetData) {
                    onCachetSave(cachetData, cachetPosition.x, cachetPosition.y, cachetPosition.width, cachetPosition.height);
                }
            }
        };

        if (isDraggingSignature || isDraggingCachet) {
            document.addEventListener('mousemove', handleGlobalMouseMove);
            document.addEventListener('mouseup', handleGlobalMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleGlobalMouseMove);
            document.removeEventListener('mouseup', handleGlobalMouseUp);
        };
    }, [isDraggingSignature, isDraggingCachet, signatureData, cachetData, signaturePosition, cachetPosition, dragOffset, cachetDragOffset, onSignatureSave, onCachetSave, readonly, isSigned]);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[95vh] flex flex-col">
                {/* Header */}
                <div className="flex justify-between items-center p-4 border-b flex-wrap gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-xl font-bold text-gray-900">📄 Prévisualisation du document</h2>
                        {isSigned && (
                            <span className="px-2 py-1 text-xs font-semibold bg-green-600 text-white rounded-full">✅ Signé</span>
                        )}
                        {fileType && (
                            <span className="px-2 py-1 text-xs font-semibold bg-blue-100 text-blue-700 rounded-full">
                                {getFileIcon(fileType)} {fileType.toUpperCase()}
                            </span>
                        )}
                        {documentPages.length > 1 && (
                            <span className="px-2 py-1 text-xs font-semibold bg-gray-100 text-gray-700 rounded-full">
                                {documentPages.length} pages
                            </span>
                        )}
                        {isLoading && (
                            <span className="px-2 py-1 text-xs font-semibold bg-yellow-100 text-yellow-700 rounded-full">⏳ Conversion...</span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {(isSigned || statut === 'VALIDE') && (
                            <button
                                onClick={handleDownloadSigned}
                                className="px-3 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1"
                            >
                                ⬇️ Télécharger
                            </button>
                        )}
                        {!isSigned && !readonly && (
                            <>
                                <button
                                    onClick={() => setShowSignaturePad(true)}
                                    className="px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1"
                                >
                                    ✍️ Signature
                                </button>
                                <button
                                    onClick={() => fileInputCachetRef.current?.click()}
                                    className="px-3 py-1.5 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-lg flex items-center gap-1"
                                >
                                    📜 Cachet
                                </button>
                                <input
                                    ref={fileInputCachetRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleCachetImport}
                                    className="hidden"
                                />
                            </>
                        )}
                        {signatureData && (
                            <button
                                onClick={() => setShowSignature(!showSignature)}
                                className="px-3 py-1.5 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200"
                            >
                                {showSignature ? '🙈 Masquer signature' : '👁️ Afficher signature'}
                            </button>
                        )}
                        {cachetData && (
                            <button
                                onClick={() => setShowCachet(!showCachet)}
                                className="px-3 py-1.5 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200"
                            >
                                {showCachet ? '🙈 Masquer cachet' : '👁️ Afficher cachet'}
                            </button>
                        )}
                        {!isSigned && !readonly && signatureData && (
                            <button
                                onClick={handleSignDocument}
                                className="px-3 py-1.5 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center gap-1"
                            >
                                ✅ Signer
                            </button>
                        )}
                        <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
                            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Document Viewer */}
                <div
                    ref={containerRef}
                    className="flex-1 relative bg-gray-100 overflow-auto p-4"
                    style={{ minHeight: '500px' }}
                >
                    {isLoading ? (
                        <div className="flex items-center justify-center h-96">
                            <div className="text-center">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                                <p className="text-gray-500">Conversion du document en cours...</p>
                            </div>
                        </div>
                    ) : error ? (
                        <div className="flex items-center justify-center h-96">
                            <div className="text-center text-red-600">
                                <svg className="w-16 h-16 mx-auto mb-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                <p className="text-lg font-medium">{error}</p>
                            </div>
                        </div>
                    ) : documentPages.length > 0 ? (
                        <div
                            ref={docWrapperRef}
                            className="relative bg-white shadow-lg mx-auto flex flex-col"
                            style={{ display: 'inline-flex' }}
                        >
                            {documentPages.map((src, idx) => (
                                <img
                                    key={idx}
                                    ref={(el) => { pageRefs.current[idx] = el; }}
                                    src={src}
                                    alt={`Page ${idx + 1}`}
                                    className="w-full h-auto block"
                                    style={{ marginBottom: idx < documentPages.length - 1 ? 12 : 0 }}
                                    onLoad={handlePageLoad}
                                    onError={() => {
                                        console.error('❌ Erreur chargement page', idx + 1);
                                        setError('Erreur lors du chargement de l\'image');
                                        toast.error('❌ Erreur lors du chargement de l\'image');
                                    }}
                                />
                            ))}

                            {signatureData && showSignature && (() => {
                                const isLocked = readonly || isSigned;
                                return (
                                    <div
                                        className={`absolute ${isLocked ? '' : 'border-2 border-blue-500 border-dashed bg-white bg-opacity-50 cursor-move'}`}
                                        style={{
                                            left: signaturePosition.x,
                                            top: signaturePosition.y,
                                            width: signaturePosition.width,
                                            height: signaturePosition.height,
                                        }}
                                        onMouseDown={isLocked ? undefined : handleSignatureMouseDown}
                                    >
                                        <img
                                            src={signatureData}
                                            alt="Signature"
                                            className="w-full h-full object-contain pointer-events-none"
                                            draggable={false}
                                        />
                                        {!isLocked && (
                                            <>
                                                <div className="absolute inset-0 flex items-center justify-center text-xs text-blue-500 pointer-events-none">
                                                    ↕ Glisser
                                                </div>
                                                <div
                                                    className="absolute bottom-0 right-0 w-3 h-3 bg-blue-500 cursor-se-resize"
                                                    style={{ transform: 'translate(50%, 50%)' }}
                                                    onMouseDown={(e) => e.stopPropagation()}
                                                />
                                            </>
                                        )}
                                    </div>
                                );
                            })()}

                            {cachetData && showCachet && (() => {
                                const isLocked = readonly || isSigned;
                                return (
                                    <div
                                        className={`absolute ${isLocked ? '' : 'border-2 border-dashed border-orange-500 bg-white bg-opacity-30 cursor-move'}`}
                                        style={{
                                            left: cachetPosition.x,
                                            top: cachetPosition.y,
                                            width: cachetPosition.width,
                                            height: cachetPosition.height,
                                        }}
                                        onMouseDown={isLocked ? undefined : handleCachetMouseDown}
                                    >
                                        <img
                                            src={cachetData}
                                            alt="Cachet"
                                            className="w-full h-full object-contain pointer-events-none"
                                            draggable={false}
                                        />
                                        {!isLocked && (
                                            <div className="absolute inset-0 flex items-center justify-center text-xs text-orange-500 pointer-events-none">
                                                ↕ Glisser
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}
                        </div>
                    ) : (
                        <div className="flex items-center justify-center w-full h-96 bg-gray-200 text-gray-500">
                            <div className="text-center">
                                <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <p className="text-lg">Aucun document disponible</p>
                                <p className="text-sm text-gray-400">Veuillez importer un document</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t bg-gray-50">
                    {!isSigned && !readonly && (
                        <div className="flex flex-col gap-1 text-sm text-gray-600">
                            <div className="flex flex-wrap gap-4">
                                <span>💡 <strong>Signature :</strong> Cliquez sur <span className="bg-blue-600 text-white px-2 py-0.5 rounded text-xs">✍️ Signature</span> puis glissez-la sur le document</span>
                                <span>📜 <strong>Cachet :</strong> Cliquez sur <span className="bg-orange-500 text-white px-2 py-0.5 rounded text-xs">📜 Cachet</span> pour importer une image</span>
                                <span>✅ Puis cliquez sur <span className="bg-green-600 text-white px-2 py-0.5 rounded text-xs">✅ Signer</span> pour valider</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                ℹ️ Tous les documents sont convertis en image pour permettre l'ajout de signature et de cachet.
                            </p>
                        </div>
                    )}
                    {isSigned && (
                        <div className="flex flex-col gap-1">
                            <p className="text-sm text-green-700">✅ Ce document a été signé électroniquement.</p>
                            <button
                                onClick={handleDownloadSigned}
                                className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
                            >
                                ⬇️ Télécharger le document signé
                            </button>
                        </div>
                    )}
                    {(statut === 'VALIDE' && !isSigned) && (
                        <button
                            onClick={handleDownloadSigned}
                            className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
                        >
                            ⬇️ Télécharger le document signé
                        </button>
                    )}
                </div>
            </div>

            {/* Modal SignaturePad */}
            {showSignaturePad && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
                        <h3 className="text-lg font-bold mb-4">✍️ Créer une signature</h3>
                        <SignaturePad
                            onSave={handleSignatureSave}
                            onClear={() => setSignatureData(null)}
                            existingSignature={signatureData || undefined}
                        />
                        <div className="mt-4 flex justify-end">
                            <button
                                onClick={() => setShowSignaturePad(false)}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg"
                            >
                                Fermer
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
