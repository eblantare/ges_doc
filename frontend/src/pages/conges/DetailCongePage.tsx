// frontend/src/pages/conges/DetailCongePage.tsx

import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { CongeRequest } from '@/types/conges.types';
import { congeService } from '@/services/conge.service';
import { toast } from 'react-hot-toast';

export default function DetailCongePage() {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const { user, isAuthenticated } = useAuth();
    const [loading, setLoading] = useState(true);
    const [conge, setConge] = useState<CongeRequest | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }

        if (id) {
            loadConge(parseInt(id));
        } else {
            navigate('/documents/conges');
        }
    }, [id, isAuthenticated, navigate]);

    const loadConge = async (congeId: number) => {
        try {
            setLoading(true);
            setError('');
            const data = await congeService.getCongeById(congeId);
            setConge(data);
        } catch (err) {
            console.error('Erreur:', err);
            setError('Erreur lors du chargement de la demande');
            toast.error('❌ Erreur lors du chargement des détails');
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        navigate('/documents/conges');
    };

    const handleEdit = () => {
        if (conge?.id) {
            navigate(`/documents/conges/demande?id=${conge.id}`);
        }
    };

    const handleDelete = async () => {
        if (!conge?.id) return;
        if (!window.confirm('⚠️ Voulez-vous vraiment supprimer cette demande ?')) return;

        try {
            await congeService.deleteConge(conge.id);
            toast.success('✅ Demande supprimée avec succès');
            navigate('/documents/conges');
        } catch (err) {
            console.error('Erreur:', err);
            toast.error('❌ Erreur lors de la suppression');
        }
    };

    const handleSoumettre = async () => {
        if (!conge?.id) return;
        if (!window.confirm('📤 Voulez-vous soumettre cette demande ?')) return;

        try {
            await congeService.soumettreConge(conge.id);
            toast.success('✅ Demande soumise avec succès');
            loadConge(conge.id);
        } catch (err) {
            console.error('Erreur:', err);
            toast.error('❌ Erreur lors de la soumission');
        }
    };

    const getStatutBadge = (statut: string) => {
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-800 border-gray-200',
            'SOUMIS': 'bg-blue-100 text-blue-800 border-blue-200',
            'EN_ATTENTE': 'bg-yellow-100 text-yellow-800 border-yellow-200',
            'APPROUVE': 'bg-green-100 text-green-800 border-green-200',
            'REFUSE': 'bg-red-100 text-red-800 border-red-200',
            'ANNULE': 'bg-gray-100 text-gray-800 border-gray-200'
        };
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'SOUMIS': 'Soumis',
            'EN_ATTENTE': 'En attente',
            'APPROUVE': 'Approuvé',
            'REFUSE': 'Refusé',
            'ANNULE': 'Annulé'
        };
        return (
            <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${colors[statut] || 'bg-gray-100'}`}>
                {labels[statut] || statut}
            </span>
        );
    };

    const getNatureLabel = (nature: string) => {
        const labels: Record<string, string> = {
            'ADMINISTRATIF': 'Administratif',
            'MATERNITE': 'Maternité',
            'PATERNITE': 'Paternité',
            'MALADIE': 'Maladie',
            'CONVALESCENCE': 'Convalescence',
            'AFFAIRES_PERSONNELLES': 'Affaires personnelles',
            'EXAMEN': 'Examen',
            'AUTRE': 'Autre'
        };
        return labels[nature] || nature;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-gray-50">
                <Header user={user} />
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Chargement des détails...</p>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    if (error || !conge) {
        return (
            <div className="min-h-screen flex flex-col bg-gray-50">
                <Header user={user} />
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <p className="text-red-600 mb-4">{error || 'Demande non trouvée'}</p>
                        <button
                            onClick={handleBack}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            Retour à la liste
                        </button>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-4xl mx-auto px-4 py-6 w-full">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">📄 Détail de la demande de congé</h1>
                        <p className="text-sm text-gray-500">
                            Demandé par {conge.prenom} {conge.nom}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={handleBack}
                            className="px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            ← Retour
                        </button>
                        {(conge.statut === 'BROUILLON' || conge.statut === 'SOUMIS') && (
                            <>
                                <button
                                    onClick={handleEdit}
                                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                                >
                                    ✏️ Modifier
                                </button>
                                <button
                                    onClick={handleDelete}
                                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                                >
                                    🗑️ Supprimer
                                </button>
                            </>
                        )}
                        {conge.statut === 'BROUILLON' && (
                            <button
                                onClick={handleSoumettre}
                                className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors"
                            >
                                📤 Soumettre
                            </button>
                        )}
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <div className="p-6 space-y-6">
                        {/* Statut */}
                        <div className="flex justify-between items-center border-b pb-4">
                            <span className="font-medium text-gray-700">Statut</span>
                            {getStatutBadge(conge.statut)}
                        </div>

                        {/* Informations administratives */}
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800 mb-3">Informations administratives</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="text-sm text-gray-500">Ministère</label>
                                    <p className="font-medium">{conge.ministere || '-'}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Direction</label>
                                    <p className="font-medium">{conge.direction || '-'}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Service</label>
                                    <p className="font-medium">{conge.service || '-'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Informations de l'agent */}
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800 mb-3">Informations de l'agent</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="text-sm text-gray-500">Nom</label>
                                    <p className="font-medium">{conge.nom}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Prénom</label>
                                    <p className="font-medium">{conge.prenom}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Matricule</label>
                                    <p className="font-medium">{conge.matricule || '-'}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Grade</label>
                                    <p className="font-medium">{conge.grade || '-'}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Fonction</label>
                                    <p className="font-medium">{conge.fonction || '-'}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Téléphone</label>
                                    <p className="font-medium">{conge.telephone || '-'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Nature et période */}
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800 mb-3">Nature et période</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="text-sm text-gray-500">Nature</label>
                                    <p className="font-medium">{getNatureLabel(conge.nature)}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Date de début</label>
                                    <p className="font-medium">{new Date(conge.dateDebut).toLocaleDateString('fr-FR')}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Date de fin</label>
                                    <p className="font-medium">{new Date(conge.dateFin).toLocaleDateString('fr-FR')}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Nombre de jours</label>
                                    <p className="font-medium">{conge.nombreJours} jour(s)</p>
                                </div>
                            </div>
                        </div>

                        {/* Adresse et motif */}
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800 mb-3">Adresse et motif</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm text-gray-500">Adresse pendant le congé</label>
                                    <p className="font-medium">{conge.adresse || '-'}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Téléphone (adresse)</label>
                                    <p className="font-medium">{conge.telephoneAdresse || '-'}</p>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="text-sm text-gray-500">Motif</label>
                                    <p className="font-medium">{conge.motif || '-'}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Lieu</label>
                                    <p className="font-medium">{conge.lieu || '-'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Pièces jointes */}
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800 mb-3">Pièces jointes</h3>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                <div className="flex items-center space-x-2">
                                    <span className={`text-sm ${conge.piecesJointes?.acteNomination ? 'text-green-600' : 'text-gray-400'}`}>
                                        {conge.piecesJointes?.acteNomination ? '✅' : '❌'}
                                    </span>
                                    <span className="text-sm">Acte de nomination</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <span className={`text-sm ${conge.piecesJointes?.attestationPremierePriseService ? 'text-green-600' : 'text-gray-400'}`}>
                                        {conge.piecesJointes?.attestationPremierePriseService ? '✅' : '❌'}
                                    </span>
                                    <span className="text-sm">Attestation 1ère prise de service</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <span className={`text-sm ${conge.piecesJointes?.attestationDernierConge ? 'text-green-600' : 'text-gray-400'}`}>
                                        {conge.piecesJointes?.attestationDernierConge ? '✅' : '❌'}
                                    </span>
                                    <span className="text-sm">Attestation dernier congé</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <span className={`text-sm ${conge.piecesJointes?.certificatMedical ? 'text-green-600' : 'text-gray-400'}`}>
                                        {conge.piecesJointes?.certificatMedical ? '✅' : '❌'}
                                    </span>
                                    <span className="text-sm">Certificat médical</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <span className={`text-sm ${conge.piecesJointes?.autre ? 'text-green-600' : 'text-gray-400'}`}>
                                        {conge.piecesJointes?.autre ? '✅' : '❌'}
                                    </span>
                                    <span className="text-sm">Autre</span>
                                </div>
                            </div>
                        </div>

                        {/* Signature */}
                        {conge.signatureInteresse && (
                            <div>
                                <h3 className="text-lg font-semibold text-gray-800 mb-3">Signature</h3>
                                <div className="border rounded-lg p-4 bg-gray-50 inline-block">
                                    <img src={conge.signatureInteresse} alt="Signature" className="h-16" />
                                </div>
                            </div>
                        )}

                        {/* Métadonnées */}
                        <div className="text-sm text-gray-500 border-t pt-4">
                            <p>Créé le : {conge.createdAt ? new Date(conge.createdAt).toLocaleDateString('fr-FR') : '-'}</p>
                            <p>Dernière modification : {conge.updatedAt ? new Date(conge.updatedAt).toLocaleDateString('fr-FR') : '-'}</p>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}