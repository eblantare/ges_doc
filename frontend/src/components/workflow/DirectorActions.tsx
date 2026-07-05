import { useState } from 'react';
import { workflowService } from '../../services/workflow.service';

interface DirectorActionsProps {
    taskId: string;
    documentId: number;
    documentTitle?: string;
    onComplete: () => void;
    onCancel: () => void;
}

export default function DirectorActions({
                                            taskId,
                                            documentId,
                                            documentTitle,
                                            onComplete,
                                            onCancel
                                        }: DirectorActionsProps) {
    const [action, setAction] = useState<'approve' | 'reject'>('approve');
    const [signature, setSignature] = useState('');
    const [cachet, setCachet] = useState('');
    const [commentaire, setCommentaire] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (action === 'approve' && !signature) {
            alert('Veuillez apposer votre signature');
            return;
        }

        setLoading(true);
        try {
            await workflowService.directeurAction(
                taskId,
                action === 'approve',
                signature,
                cachet,
                commentaire
            );

            alert(action === 'approve'
                ? '✅ Document validé avec succès'
                : '📝 Document retourné pour modification');

            onComplete();
        } catch (error) {
            console.error('Erreur:', error);
            alert('Erreur lors du traitement. Veuillez réessayer.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-lg p-6 max-w-2xl mx-auto">
            <div className="border-b pb-4 mb-4">
                <h2 className="text-xl font-bold text-gray-800">Action du Directeur</h2>
                <p className="text-gray-500 text-sm mt-1">
                    Document #{documentId} {documentTitle && `- ${documentTitle}`}
                </p>
            </div>

            <div className="space-y-5">
                {/* Choix de l'action */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Décision
                    </label>
                    <div className="flex space-x-4">
                        <label className="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer hover:bg-green-50 flex-1">
                            <input
                                type="radio"
                                checked={action === 'approve'}
                                onChange={() => setAction('approve')}
                                className="h-4 w-4 text-green-600"
                            />
                            <span className="text-green-700 font-medium">✅ Valider et signer</span>
                        </label>
                        <label className="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer hover:bg-red-50 flex-1">
                            <input
                                type="radio"
                                checked={action === 'reject'}
                                onChange={() => setAction('reject')}
                                className="h-4 w-4 text-red-600"
                            />
                            <span className="text-red-700 font-medium">❌ Retourner pour modification</span>
                        </label>
                    </div>
                </div>

                {/* Signature (obligatoire si approbation) */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Signature électronique {action === 'approve' && <span className="text-red-500">*</span>}
                    </label>
                    <input
                        type="text"
                        value={signature}
                        onChange={(e) => setSignature(e.target.value)}
                        placeholder="Signer électroniquement..."
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                            action === 'approve' && !signature ? 'border-red-300' : 'border-gray-300'
                        }`}
                        required={action === 'approve'}
                    />
                    <p className="text-xs text-gray-400 mt-1">Signature électronique engageant la responsabilité du Directeur</p>
                </div>

                {/* Cachet */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Cachet officiel
                    </label>
                    <div className="flex items-center space-x-3">
                        <input
                            type="text"
                            value={cachet}
                            onChange={(e) => setCachet(e.target.value)}
                            placeholder="Apposer le cachet officiel..."
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            type="button"
                            onClick={() => setCachet("CACHET OFFICIEL - DIRECTION")}
                            className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                        >
                            Auto
                        </button>
                    </div>
                </div>

                {/* Commentaire */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Observations / Commentaire
                    </label>
                    <textarea
                        value={commentaire}
                        onChange={(e) => setCommentaire(e.target.value)}
                        placeholder={action === 'approve'
                            ? "Observations sur le document approuvé..."
                            : "Précisez les modifications à apporter..."}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        rows={3}
                    />
                </div>

                {/* Résumé de l'action */}
                <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-700 mb-2">Résumé de l'action</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                        <li>• Décision : {action === 'approve' ? 'Validation avec signature' : 'Retour pour modification'}</li>
                        {action === 'approve' && (
                            <>
                                <li>• Signature : {signature || '(à renseigner)'}</li>
                                <li>• Cachet : {cachet || '(non apposé)'}</li>
                            </>
                        )}
                        <li>• Commentaire : {commentaire || '(aucun)'}</li>
                    </ul>
                </div>

                {/* Boutons d'action */}
                <div className="flex justify-end space-x-3 pt-4">
                    <button
                        onClick={onCancel}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition"
                    >
                        Annuler
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={loading}
                        className={`px-6 py-2 rounded-lg text-white transition ${
                            action === 'approve'
                                ? 'bg-green-600 hover:bg-green-700'
                                : 'bg-orange-600 hover:bg-orange-700'
                        } disabled:opacity-50`}
                    >
                        {loading ? 'Traitement...' : (action === 'approve' ? '✓ Valider et Signer' : '↺ Retourner pour modification')}
                    </button>
                </div>
            </div>
        </div>
    );
}