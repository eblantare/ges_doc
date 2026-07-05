// frontend/src/pages/TdrPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Layout/Header';
import Footer from '../components/Layout/Footer';
import { documentService } from '../services/document.service';
import Pagination from '../components/Table/Pagination';

interface Tdr {
    id: number;
    titre: string;
    description: string;
    dateDebut: string;
    dateFin: string;
    responsable: string;
    statut: 'BROUILLON' | 'EN_COURS' | 'VALIDE' | 'CLOTURE';
    dateCreation: string;
    categorie?: string;
}

const MOCK_TDR: Tdr[] = [
    {
        id: 1,
        titre: 'Évaluation de la campagne de vaccination',
        description: 'Évaluation de l\'impact de la campagne de vaccination 2024',
        dateDebut: '2024-07-01',
        dateFin: '2024-07-31',
        responsable: 'Dr. Koffi',
        statut: 'EN_COURS',
        dateCreation: '2024-06-15T10:00:00',
        categorie: 'TDR'
    },
    {
        id: 2,
        titre: 'Formation des agents de santé',
        description: 'Formation sur les nouvelles directives du programme',
        dateDebut: '2024-08-01',
        dateFin: '2024-08-15',
        responsable: 'Dr. Ama',
        statut: 'BROUILLON',
        dateCreation: '2024-06-20T14:30:00',
        categorie: 'TDR'
    },
    {
        id: 3,
        titre: 'Campagne de sensibilisation communautaire',
        description: 'Sensibilisation des communautés sur les mesures préventives',
        dateDebut: '2024-07-15',
        dateFin: '2024-08-30',
        responsable: 'Dr. Boni',
        statut: 'VALIDE',
        dateCreation: '2024-06-10T08:00:00',
        categorie: 'TDR'
    }
];

// Modal de création/édition
const TdrModal = ({
                      isOpen,
                      onClose,
                      onSave,
                      editingTdr
                  }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: Omit<Tdr, 'id' | 'statut' | 'dateCreation' | 'categorie'>) => void;
    editingTdr?: Tdr | null;
}) => {
    const [formData, setFormData] = useState({
        titre: '',
        description: '',
        dateDebut: '',
        dateFin: '',
        responsable: ''
    });

    useEffect(() => {
        if (editingTdr) {
            setFormData({
                titre: editingTdr.titre || '',
                description: editingTdr.description || '',
                dateDebut: editingTdr.dateDebut || '',
                dateFin: editingTdr.dateFin || '',
                responsable: editingTdr.responsable || ''
            });
        } else {
            setFormData({
                titre: '',
                description: '',
                dateDebut: '',
                dateFin: '',
                responsable: ''
            });
        }
    }, [editingTdr]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white">
                        {editingTdr ? 'Modifier le TDR' : 'Nouveau TDR'}
                    </h2>
                    <button type="button" onClick={onClose} className="text-white hover:text-gray-200">✕</button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Titre du TDR *</label>
                        <input
                            type="text"
                            value={formData.titre}
                            onChange={(e) => setFormData({ ...formData, titre: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Titre du TDR"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date début *</label>
                            <input
                                type="date"
                                value={formData.dateDebut}
                                onChange={(e) => setFormData({ ...formData, dateDebut: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date fin *</label>
                            <input
                                type="date"
                                value={formData.dateFin}
                                onChange={(e) => setFormData({ ...formData, dateFin: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Responsable *</label>
                            <input
                                type="text"
                                value={formData.responsable}
                                onChange={(e) => setFormData({ ...formData, responsable: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Nom du responsable"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            rows={4}
                            placeholder="Description détaillée du TDR..."
                            required
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
                        <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg">{editingTdr ? 'Modifier' : 'Enregistrer'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default function TdrPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [tdrs, setTdrs] = useState<Tdr[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingTdr, setEditingTdr] = useState<Tdr | null>(null);

    // Filtres
    const [searchResponsable, setSearchResponsable] = useState('');
    const [searchStatut, setSearchStatut] = useState('');
    const [searchMoisDebut, setSearchMoisDebut] = useState('');
    const [searchAnneeDebut, setSearchAnneeDebut] = useState('');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const loadTdrs = useCallback(async () => {
        try {
            setLoading(true);
            await new Promise(resolve => setTimeout(resolve, 500));
            setTdrs(MOCK_TDR);
            setError('');
        } catch {
            setError('Erreur lors du chargement des TDR');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        loadTdrs();
    }, [isAuthenticated, navigate, loadTdrs]);

    // Réinitialiser la page quand les filtres changent
    useEffect(() => {
        setCurrentPage(1);
    }, [searchResponsable, searchStatut, searchMoisDebut, searchAnneeDebut]);

    const handleSave = async (data: Omit<Tdr, 'id' | 'statut' | 'dateCreation' | 'categorie'>) => {
        try {
            const formData = new FormData();
            formData.append('titre', data.titre);
            formData.append('description', data.description);
            formData.append('contenu', `<p>Titre: ${data.titre}</p><p>Responsable: ${data.responsable}</p><p>Période: ${data.dateDebut} - ${data.dateFin}</p>`);
            formData.append('categorie', 'TDR');
            formData.append('motCle', data.responsable);

            if (editingTdr) {
                await documentService.updateDocument(editingTdr.id, formData);
                setTdrs(prev => prev.map(t =>
                    t.id === editingTdr.id ? { ...t, ...data } : t
                ));
            } else {
                const newDoc = await documentService.createDocument(formData);
                const newTdr: Tdr = {
                    id: newDoc.id,
                    ...data,
                    statut: 'BROUILLON',
                    categorie: 'TDR',
                    dateCreation: new Date().toISOString()
                };
                setTdrs(prev => [newTdr, ...prev]);
            }
            setShowModal(false);
            setEditingTdr(null);
        } catch {
            alert('Erreur lors de l\'enregistrement');
        }
    };

    const handleDelete = (id: number) => {
        if (window.confirm('Voulez-vous vraiment supprimer ce TDR ?')) {
            setTdrs(prev => prev.filter(t => t.id !== id));
        }
    };

    const getStatutBadge = (statut: string) => {
        const colors: Record<string, string> = {
            'BROUILLON': 'bg-gray-100 text-gray-800',
            'EN_COURS': 'bg-blue-100 text-blue-800',
            'VALIDE': 'bg-green-100 text-green-800',
            'CLOTURE': 'bg-purple-100 text-purple-800'
        };
        const labels: Record<string, string> = {
            'BROUILLON': 'Brouillon',
            'EN_COURS': 'En cours',
            'VALIDE': 'Validé',
            'CLOTURE': 'Clôturé'
        };
        return (
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${colors[statut] || 'bg-gray-100'}`}>
                {labels[statut] || statut}
            </span>
        );
    };

    // Filtrer les TDR
    const filteredTdrs = tdrs.filter(t => {
        const matchResponsable = t.responsable.toLowerCase().includes(searchResponsable.toLowerCase());
        const matchStatut = !searchStatut || t.statut === searchStatut;

        let matchDate = true;
        if (searchMoisDebut || searchAnneeDebut) {
            const date = new Date(t.dateDebut);
            const mois = String(date.getMonth() + 1).padStart(2, '0');
            const annee = String(date.getFullYear());
            if (searchMoisDebut && mois !== searchMoisDebut) matchDate = false;
            if (searchAnneeDebut && annee !== searchAnneeDebut) matchDate = false;
        }

        return matchResponsable && matchStatut && matchDate;
    });

    // Pagination
    const totalItems = filteredTdrs.length;
    const paginatedTdrs = filteredTdrs.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Générer les options pour les filtres
    const statutOptions = [...new Set(tdrs.map(t => t.statut))];
    const moisOptions = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
    const anneeOptions = [...new Set(tdrs.map(t => new Date(t.dateDebut).getFullYear().toString()))];

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">TDR - Termes de Référence</h1>
                        <p className="text-sm text-gray-500">Gestion des termes de référence</p>
                    </div>
                    {/* ✅ Bouton + dans un rond */}
                    <button
                        onClick={() => { setEditingTdr(null); setShowModal(true); }}
                        className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-105"
                        title="Nouveau TDR"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
                )}

                {/* ✅ Filtres avancés */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Responsable</label>
                            <input
                                type="text"
                                placeholder="Rechercher un responsable..."
                                value={searchResponsable}
                                onChange={(e) => setSearchResponsable(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Statut</label>
                            <select
                                value={searchStatut}
                                onChange={(e) => setSearchStatut(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Tous</option>
                                {statutOptions.map((statut) => (
                                    <option key={statut} value={statut}>
                                        {statut === 'BROUILLON' ? 'Brouillon' :
                                            statut === 'EN_COURS' ? 'En cours' :
                                                statut === 'VALIDE' ? 'Validé' : 'Clôturé'}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Mois de début</label>
                            <select
                                value={searchMoisDebut}
                                onChange={(e) => setSearchMoisDebut(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Tous</option>
                                {moisOptions.map((mois) => (
                                    <option key={mois} value={mois}>
                                        {mois === '01' ? 'Janvier' :
                                            mois === '02' ? 'Février' :
                                                mois === '03' ? 'Mars' :
                                                    mois === '04' ? 'Avril' :
                                                        mois === '05' ? 'Mai' :
                                                            mois === '06' ? 'Juin' :
                                                                mois === '07' ? 'Juillet' :
                                                                    mois === '08' ? 'Août' :
                                                                        mois === '09' ? 'Septembre' :
                                                                            mois === '10' ? 'Octobre' :
                                                                                mois === '11' ? 'Novembre' : 'Décembre'}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Année de début</label>
                            <select
                                value={searchAnneeDebut}
                                onChange={(e) => setSearchAnneeDebut(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Toutes</option>
                                {anneeOptions.map((annee) => (
                                    <option key={annee} value={annee}>{annee}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-gray-200">
                        <button
                            onClick={() => {
                                setSearchResponsable('');
                                setSearchStatut('');
                                setSearchMoisDebut('');
                                setSearchAnneeDebut('');
                            }}
                            className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg"
                        >
                            Réinitialiser les filtres
                        </button>
                        <span className="text-sm text-gray-500 self-center">
                            {totalItems} résultat(s)
                        </span>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-8">Chargement...</div>
                ) : filteredTdrs.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow">
                        <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-gray-500">Aucun TDR correspondant aux filtres</p>
                        <button onClick={() => setShowModal(true)} className="mt-4 text-blue-600 hover:text-blue-800">Créer un nouveau TDR</button>
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Titre</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Responsable</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Période</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                {paginatedTdrs.map((tdr) => (
                                    <tr key={tdr.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">{tdr.titre}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{tdr.responsable}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {new Date(tdr.dateDebut).toLocaleDateString('fr-FR')} - {new Date(tdr.dateFin).toLocaleDateString('fr-FR')}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">{getStatutBadge(tdr.statut)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => { setEditingTdr(tdr); setShowModal(true); }}
                                                    className="text-green-600 hover:text-green-800"
                                                    title="Modifier"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(tdr.id)}
                                                    className="text-red-600 hover:text-red-800"
                                                    title="Supprimer"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>

                        <Pagination
                            currentPage={currentPage}
                            totalItems={totalItems}
                            itemsPerPage={itemsPerPage}
                            onPageChange={setCurrentPage}
                            onItemsPerPageChange={setItemsPerPage}
                        />
                    </>
                )}
            </main>

            <Footer />

            <TdrModal
                isOpen={showModal}
                onClose={() => { setShowModal(false); setEditingTdr(null); }}
                onSave={handleSave}
                editingTdr={editingTdr}
            />
        </div>
    );
}