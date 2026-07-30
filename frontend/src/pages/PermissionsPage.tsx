// frontend/src/pages/PermissionsPage.tsx

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import Header from '@components/Layout/Header';
import Footer from '@components/Layout/Footer';
import { PermissionRequest, PermissionFiltres } from '@/types/permission.types';
import { permissionService } from '@/services/permission.service';
import Pagination from '@components/Table/Pagination';
import PermissionDetailModal from '@/components/Modal/PermissionDetailModal';

export default function PermissionsPage() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [loading, setLoading] = useState(true);
    const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
    const [error, setError] = useState('');

    // 🔥 États pour le modal de détail
    const [selectedPermission, setSelectedPermission] = useState<PermissionRequest | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

    // 🔥 Filtres
    const [filtres, setFiltres] = useState<PermissionFiltres>({
        search: '',
        statut: '',
        dateDebut: '',
        dateFin: ''
    });

    // 🔥 Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [totalItems, setTotalItems] = useState(0);

    const loadPermissions = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const data = await permissionService.getAllPermissions(filtres);
            setPermissions(data);
            setTotalItems(data.length);
        } catch (err) {
            console.error('Erreur:', err);
            setError('Erreur lors du chargement des permissions');
        } finally {
            setLoading(false);
        }
    }, [filtres]);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }
        loadPermissions();
    }, [isAuthenticated, navigate, loadPermissions]);

    // 🔥 Réinitialiser la page quand les filtres changent
    useEffect(() => {
        setCurrentPage(1);
    }, [filtres]);

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFiltres(prev => ({ ...prev, [name]: value }));
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Voulez-vous vraiment supprimer cette demande de permission ?')) {
            return;
        }
        try {
            await permissionService.deletePermission(id);
            await loadPermissions();
            alert('✅ Demande supprimée avec succès');
        } catch (err) {
            console.error('Erreur:', err);
            alert('❌ Erreur lors de la suppression');
        }
    };

    const handleEdit = (id: number) => {
        navigate(`/documents/permissions/demande?id=${id}`);
    };

    // 🔥 Fonction pour ouvrir le modal de détail
    const handleViewDetail = (permission: PermissionRequest) => {
        setSelectedPermission(permission);
        setShowDetailModal(true);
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

    const getStatutOptions = () => {
        return [
            { value: '', label: 'Tous les statuts' },
            { value: 'BROUILLON', label: 'Brouillon' },
            { value: 'SOUMIS', label: 'Soumis' },
            { value: 'EN_ATTENTE', label: 'En attente' },
            { value: 'APPROUVE', label: 'Approuvé' },
            { value: 'REFUSE', label: 'Refusé' },
            { value: 'ANNULE', label: 'Annulé' }
        ];
    };

    // 🔥 Pagination
    const paginatedPermissions = permissions.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">📋 Demandes de permission</h1>
                        <p className="text-sm text-gray-500">
                            {totalItems} demande(s) au total
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/documents/permissions/demande')}
                        className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-105"
                        title="Nouvelle demande de permission"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {/* 🔥 Filtres */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Recherche</label>
                            <input
                                type="text"
                                name="search"
                                value={filtres.search || ''}
                                onChange={handleFilterChange}
                                placeholder="Nom, matricule..."
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Statut</label>
                            <select
                                name="statut"
                                value={filtres.statut || ''}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                {getStatutOptions().map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Date début</label>
                            <input
                                type="date"
                                name="dateDebut"
                                value={filtres.dateDebut || ''}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Date fin</label>
                            <input
                                type="date"
                                name="dateFin"
                                value={filtres.dateFin || ''}
                                onChange={handleFilterChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Chargement des demandes...</p>
                    </div>
                ) : permissions.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow">
                        <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-gray-500">Aucune demande de permission</p>
                        <button
                            onClick={() => navigate('/documents/permissions/demande')}
                            className="mt-4 text-blue-600 hover:text-blue-800"
                        >
                            Faire une demande
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Demandeur
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Matricule
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Période
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Motif
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Statut
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Date demande
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                {paginatedPermissions.map((permission) => (
                                    <tr key={permission.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {permission.prenom} {permission.nom}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            {permission.matricule}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            {new Date(permission.dateDepart).toLocaleDateString('fr-FR')} → {new Date(permission.dateRetour).toLocaleDateString('fr-FR')}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                                            {permission.motif}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getStatutBadge(permission.statut)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {new Date(permission.dateDemande).toLocaleDateString('fr-FR')}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex justify-end space-x-2">
                                                {/* 🔥 BOUTON DÉTAIL */}
                                                <button
                                                    onClick={() => handleViewDetail(permission)}
                                                    className="text-blue-600 hover:text-blue-800"
                                                    title="Voir les détails"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                </button>
                                                {(permission.statut === 'BROUILLON' || permission.statut === 'SOUMIS') && (
                                                    <>
                                                        <button
                                                            onClick={() => handleEdit(permission.id!)}
                                                            className="text-green-600 hover:text-green-800"
                                                            title="Modifier"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(permission.id!)}
                                                            className="text-red-600 hover:text-red-800"
                                                            title="Supprimer"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </>
                                                )}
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

            {/* 🔥 MODAL DE DÉTAIL */}
            {showDetailModal && selectedPermission && (
                <PermissionDetailModal
                    isOpen={showDetailModal}
                    onClose={() => {
                        setShowDetailModal(false);
                        setSelectedPermission(null);
                    }}
                    permission={selectedPermission}
                    onUpdate={() => {
                        loadPermissions();
                    }}
                />
            )}
        </div>
    );
}