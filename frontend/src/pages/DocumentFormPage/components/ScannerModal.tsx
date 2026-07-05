// ScannerModal.tsx
import { useState } from 'react';

interface ScannerModalProps {
    onClose: () => void;
    onScanComplete: (content: string) => void;
}

export const ScannerModal = ({ onClose, onScanComplete }: ScannerModalProps) => {
    const [scanning, setScanning] = useState(false);
    const [scannedText, setScannedText] = useState('');

    const startScan = () => {
        setScanning(true);
        setTimeout(() => {
            const ocrContent = `<h1>Document scanné</h1><p>Date: ${new Date().toLocaleDateString()}</p><p>Contenu extrait du document scanné.</p>`;
            setScannedText(ocrContent);
            setScanning(false);
        }, 3000);
    };

    const handleConfirm = () => {
        onScanComplete(scannedText);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full">
                <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-4 flex justify-between">
                    <h2 className="text-xl font-bold text-white">Scanner un document</h2>
                    <button onClick={onClose} className="text-white">✕</button>
                </div>
                <div className="p-6">
                    {!scanning && !scannedText && (
                        <div className="text-center">
                            <div className="text-6xl mb-4">📠</div>
                            <p className="mb-4">Placez votre document dans le scanneur</p>
                            <button onClick={startScan} className="bg-purple-600 text-white px-6 py-2 rounded">Démarrer le scan</button>
                        </div>
                    )}
                    {scanning && (
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
                            <p>Scan en cours...</p>
                        </div>
                    )}
                    {scannedText && !scanning && (
                        <div>
                            <div className="bg-gray-100 p-3 rounded mb-4 max-h-60 overflow-auto">
                                <pre className="text-sm">{scannedText}</pre>
                            </div>
                            <button onClick={handleConfirm} className="w-full bg-green-600 text-white py-2 rounded">Utiliser ce document</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};