// components/DocumentPreview.tsx
import { DocumentPreviewData } from '../types';

interface DocumentPreviewProps {
    document: DocumentPreviewData;
    onConfirm: () => void;
    onModify: () => void;
}

export const DocumentPreview = ({ document, onConfirm, onModify }: DocumentPreviewProps) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-green-600 to-teal-600 px-6 py-4 flex justify-between">
                    <h2 className="text-xl font-bold text-white">Aperçu du document</h2>
                    <button onClick={onModify} className="text-white">✕</button>
                </div>
                <div className="p-6">
                    <div className="mb-6 pb-4 border-b">
                        <h3 className="text-2xl font-bold">{document.titre || 'Sans titre'}</h3>
                        {document.categorie && (
                            <span className="inline-block mt-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                                {document.categorie}
                            </span>
                        )}
                        <p className="text-xs text-gray-400 mt-2">Source: {document.source}</p>
                    </div>
                    <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: document.contenu }} />
                    <div className="mt-6 pt-4 border-t flex justify-end gap-3">
                        <button onClick={onModify} className="px-4 py-2 border rounded">Modifier</button>
                        <button onClick={onConfirm} className="px-4 py-2 bg-green-600 text-white rounded">Valider</button>
                    </div>
                </div>
            </div>
        </div>
    );
};