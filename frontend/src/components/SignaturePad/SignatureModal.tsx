// frontend/src/components/SignaturePad/SignatureModal.tsx
import { useState } from 'react';
import SignaturePad from './SignaturePad';

interface SignatureModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSign: (signatureData: string, commentaire?: string) => void;
    documentTitle?: string;
    signerRole?: string;
}

export default function SignatureModal({
                                           isOpen,
                                           onClose,
                                           onSign,
                                           documentTitle = 'Document',
                                           signerRole = 'Signataire'
                                       }: SignatureModalProps) {
    const [showPad, setShowPad] = useState(false);
    const [commentaire, setCommentaire] = useState('');

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-2xl font-bold text-gray-900">
                            Signer le document
                        </h2>
                        <button
                            type="button"
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            ✕
                        </button>
                    </div>

                    <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">
                            <strong>Document :</strong> {documentTitle}
                        </p>
                        <p className="text-sm text-gray-600">
                            <strong>Rôle :</strong> {signerRole}
                        </p>
                    </div>

                    {!showPad ? (
                        <div className="space-y-4">
                            <button
                                type="button"
                                onClick={() => setShowPad(true)}
                                className="w-full p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center gap-3"
                            >
                                <span className="text-2xl">✍️</span>
                                <span>Cliquez pour signer</span>
                            </button>
                            <p className="text-xs text-gray-500 text-center">
                                Vous pouvez signer avec votre souris ou votre doigt (sur mobile)
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <SignaturePad
                                onSave={(signatureData) => {
                                    onSign(signatureData, commentaire || undefined);
                                }}
                                onCancel={() => setShowPad(false)}
                                title="Signez ici"
                            />
                            <div>
                                <label className="block text-sm font-medium mb-1">Commentaire (optionnel)</label>
                                <textarea
                                    value={commentaire}
                                    onChange={(e) => setCommentaire(e.target.value)}
                                    className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                                    rows={2}
                                    placeholder="Ajoutez un commentaire..."
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}