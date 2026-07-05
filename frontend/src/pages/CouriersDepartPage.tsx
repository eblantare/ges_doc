// frontend/src/pages/CouriersDepartPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Layout/Header';
import Footer from '../components/Layout/Footer';
import { documentService } from '../services/document.service';
import Pagination from '../components/Table/Pagination';

interface CourierDepart {
    id: number;
    dateDepart: string;
    dateCorrespondance: string;
    numeroCorrespondance: string;
    destinataire: string;
    objet: string;
    serviceEmetteur: string;
    statut: 'EN_ATTENTE' | 'ENVOYE' | 'RECU' | 'CLOTURE';
    dateCreation: string;
    categorie?: string;
}

const MOCK_COURIERS_DEPART: CourierDepart[] = [
    {
        id: 1,
        dateDepart: '2024-06-20',
        dateCorrespondance: '2024-06-18',
        numeroCorrespondance: '2024/010/PNLP',
        destinataire: 'OMS Togo',
        objet: 'Demande d\'appui technique pour la campagne',
        serviceEmetteur: 'PNLP',
        statut: 'ENVOYE',
        dateCreation: '2024-06-20T09:00:00',
        categorie: 'COURRIER_DEPART'
    },
    {
        id: 2,
        dateDepart: '2024-06-18',
        dateCorrespondance: '2024-06-15',
        numeroCorrespondance: '2024/011/PNLP',
        destinataire: 'UNICEF',
        objet: 'Transmission du rapport d\'activités',
        serviceEmetteur: 'DLMPSP',
        statut: 'RECU',
        dateCreation: '2024-06-18T14:30:00',
        categorie: 'COURRIER_DEPART'
    }
];

// Modal de création/édition
const CourierDepartModal = ({
                                isOpen,
                                onClose,
                                onSave,
                                editingCourier
                            }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: Omit<CourierDepart, 'id' | 'statut' | 'dateCreation' | 'categorie'>) => void;
    editingCourier?: CourierDepart | null;
}) => {
    const [formData, setFormData] = useState({
        dateDepart: '',
        dateCorrespondance: '',
        numeroCorrespondance: '',
        destinataire: '',
        objet: '',
        serviceEmetteur: ''
    });

    useEffect(() => {
        if (editingCourier) {
            setFormData({
                dateDepart: editingCourier.dateDepart || '',
                dateCorrespondance: editingCourier.dateCorrespondance || '',
                numeroCorrespondance: editingCourier.numeroCorrespondance || '',
                destinataire: editingCourier.destinataire || '',
                objet: editingCourier.objet || '',
                serviceEmetteur: editingCourier.serviceEmetteur || ''
            });
        } else {
            setFormData({
                dateDepart: new Date().toISOString().split('T')[0],
                dateCorrespondance: '',
                numeroCorrespondance: '',
                destinataire: '',
                objet: '',
                serviceEmetteur: ''
            });
        }
    }, [editingCourier]);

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
                        {editingCourier ? 'Modifier le courrier départ' : 'Nouveau courrier départ'}
                    </h2>
                    <button type="button" onClick={onClose} className="text-white hover:text-gray-200">✕</button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date départ *</label>
                            <input type="date" value={formData.dateDepart} onChange={(e) => setFormData({ ...formData, dateDepart: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date correspondance *</label>
                            <input type="date" value={formData.dateCorrespondance} onChange={(e) => setFormData({ ...formData, dateCorrespondance: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">N° correspondance *</label>
                            <input type="text" value={formData.numeroCorrespondance} onChange={(e) => setFormData({ ...formData, numeroCorrespondance: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Ex: 2024/001/PNLP" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Service émetteur *</label>
                            <select value={formData.serviceEmetteur} onChange={(e) => setFormData({ ...formData, serviceEmetteur: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" required>
                                <option value="">Sélectionner...</option>
                                <option value="PNLP">PNLP</option>
                                <option value="DLMPSP">DLMPSP</option>
                                <option value="DGAS">DGAS</option>
                                <option value="SG">Secrétariat Général</option>
                                <option value="MSHP">Ministère de la Santé</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Destinataire *</label>
                        <input type="text" value={formData.destinataire} onChange={(e) => setFormData({ ...formData, destinataire: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Nom du destinataire" required />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Objet *</label>
                        <input type="text" value={formData.objet} onChange={(e) => setFormData({ ...formData, objet: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Objet du courrier" required />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
                        <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg">{editingCourier ? 'Modifier' : 'Enregistrer'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default function CouriersDepartPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [couriers, setCouriers] = useState<CourierDepart[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingCourier, setEditingCourier] = useState<CourierDepart | null>(null);

    // Filtres
    const [searchDestinataire, setSearchDestinataire] = useState('');
    const [searchObjet, setSearchObjet] = useState('');
    const [searchService, setSearchService] = useState('');
    const [searchStatut, setSearchStatut] = useState('');
    const [searchMois, setSearchMois] = useState('');
    const [searchAnnee, setSearchAnnee] = useState('');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const loadCouriers = useCallback(async () => {
        try {
            setLoading(true);
            await new Promise(resolve => setTimeout(resolve, 500));
            setCouriers(MOCK_COURIERS_DEPART);
            setError('');
        } catch {
            setError('Erreur lors du chargement des courriers départ');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        loadCouriers();
    }, [isAuthenticated, navigate, loadCouriers]);

    // Réinitialiser la page quand les filtres changent
    useEffect(() => {
        setCurrentPage(1);
    }, [searchDestinataire, searchObjet, searchService, searchStatut, searchMois, searchAnnee]);

    const handleSave = async (data: Omit<CourierDepart, 'id' | 'statut' | 'dateCreation' | 'categorie'>) => {
        try {
            const formData = new FormData();
            formData.append('titre', data.objet || 'Courrier départ');
            formData.append('description', `${data.destinataire} - ${data.numeroCorrespondance}`);
            formData.append('contenu', `<p>Destinataire: ${data.destinataire}</p><p>N°: ${data.numeroCorrespondance}</p><p>Objet: ${data.objet}</p>`);
            formData.append('categorie', 'COURRIER_DEPART');
            formData.append('motCle', data.destinataire);

            if (editingCourier) {
                await documentService.updateDocument(editingCourier.id, formData);
                setCouriers(prev => prev.map(c =>
                    c.id === editingCourier.id ? { ...c, ...data } : c
                ));
            } else {
                const newDoc = await documentService.createDocument(formData);
                const newCourier: CourierDepart = {
                    id: newDoc.id,
                    ...data,
                    statut: 'EN_ATTENTE',
                    categorie: 'COURRIER_DEPART',
                    dateCreation: new Date().toISOString()
                };
                setCouriers(prev => [newCourier, ...prev]);
            }
            setShowModal(false);
            setEditingCourier(null);
        } catch {
            alert('Erreur lors de l\'enregistrement');
        }
    };

    const handleDelete = (id: number) => {
        if (window.confirm('Voulez-vous vraiment supprimer ce courrier ?')) {
            setCouriers(prev => prev.filter(c => c.id !== id));
        }
    };

    const getStatutBadge = (statut: string) => {
        const colors: Record<string, string> = {
            'EN_ATTENTE': 'bg-yellow-100 text-yellow-800',
            'ENVOYE': 'bg-blue-100 text-blue-800',
            'RECU': 'bg-green-100 text-green-800',
            'CLOTURE': 'bg-gray-100 text-gray-800'
        };
        const labels: Record<string, string> = {
            'EN_ATTENTE': 'En attente',
            'ENVOYE': 'Envoyé',
            'RECU': 'Reçu',
            'CLOTURE': 'Clôturé'
        };
        return (
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${colors[statut] || 'bg-gray-100'}`}>
                {labels[statut] || statut}
            </span>
        );
    };

    // Filtrer les courriers
    const filteredCouriers = couriers.filter(c => {
        const matchDestinataire = c.destinataire.toLowerCase().includes(searchDestinataire.toLowerCase());
        const matchObjet = c.objet.toLowerCase().includes(searchObjet.toLowerCase());
        const matchService = !searchService || c.serviceEmetteur === searchService;
        const matchStatut = !searchStatut || c.statut === searchStatut;

        let matchDate = true;
        if (searchMois || searchAnnee) {
            const date = new Date(c.dateDepart);
            const mois = String(date.getMonth() + 1).padStart(2, '0');
            const annee = String(date.getFullYear());
            if (searchMois && mois !== searchMois) matchDate = false;
            if (searchAnnee && annee !== searchAnnee) matchDate = false;
        }

        return matchDestinataire && matchObjet && matchService && matchStatut && matchDate;
    });

    // Pagination
    const totalItems = filteredCouriers.length;
    const paginatedCouriers = filteredCouriers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Générer les options pour les filtres
    const servicesOptions = [...new Set(couriers.map(c => c.serviceEmetteur))];
    const statutOptions = [...new Set(couriers.map(c => c.statut))];
    const moisOptions = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
    const anneeOptions = [...new Set(couriers.map(c => new Date(c.dateDepart).getFullYear().toString()))];

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Registre - Courriers départ</h1>
                        <p className="text-sm text-gray-500">Gestion des courriers sortants</p>
                    </div>
                    <button onClick={() => { setEditingCourier(null); setShowModal(true); }} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Nouveau courrier
                    </button>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
                )}

                {/* Filtres avancés */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Destinataire</label>
                            <input
                                type="text"
                                placeholder="Rechercher..."
                                value={searchDestinataire}
                                onChange={(e) => setSearchDestinataire(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Objet</label>
                            <input
                                type="text"
                                placeholder="Rechercher..."
                                value={searchObjet}
                                onChange={(e) => setSearchObjet(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Service</label>
                            <select
                                value={searchService}
                                onChange={(e) => setSearchService(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Tous</option>
                                {servicesOptions.map((service) => (
                                    <option key={service} value={service}>{service}</option>
                                ))}
                            </select>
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
                                        {statut === 'EN_ATTENTE' ? 'En attente' :
                                            statut === 'ENVOYE' ? 'Envoyé' :
                                                statut === 'RECU' ? 'Reçu' : 'Clôturé'}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Mois</label>
                            <select
                                value={searchMois}
                                onChange={(e) => setSearchMois(e.target.value)}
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
                            <label className="block text-xs font-medium text-gray-700 mb-1">Année</label>
                            <select
                                value={searchAnnee}
                                onChange={(e) => setSearchAnnee(e.target.value)}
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
                                setSearchDestinataire('');
                                setSearchObjet('');
                                setSearchService('');
                                setSearchStatut('');
                                setSearchMois('');
                                setSearchAnnee('');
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
                ) : filteredCouriers.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow">
                        <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-gray-500">Aucun courrier correspondant aux filtres</p>
                        <button onClick={() => setShowModal(true)} className="mt-4 text-blue-600 hover:text-blue-800">Enregistrer un nouveau courrier</button>
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">N° Correspondance</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date départ</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Destinataire</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Objet</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                {paginatedCouriers.map((courier) => (
                                    <tr key={courier.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{courier.numeroCorrespondance}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(courier.dateDepart).toLocaleDateString('fr-FR')}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{courier.destinataire}</td>
                                        <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">{courier.objet}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{courier.serviceEmetteur}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">{getStatutBadge(courier.statut)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => { setEditingCourier(courier); setShowModal(true); }} className="text-green-600 hover:text-green-800" title="Modifier">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                    </svg>
                                                </button>
                                                <button onClick={() => handleDelete(courier.id)} className="text-red-600 hover:text-red-800" title="Supprimer">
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

            <CourierDepartModal
                isOpen={showModal}
                onClose={() => { setShowModal(false); setEditingCourier(null); }}
                onSave={handleSave}
                editingCourier={editingCourier}
            />
        </div>
    );
}