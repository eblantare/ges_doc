// frontend/src/pages/admin/UsersList.tsx

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Header from '../../components/Layout/Header';
import { userService } from '../../services/user.service';
import { User } from '../../types/auth.types';
import Pagination from '../../components/Table/Pagination';

export default function UsersList() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // 🔥 États pour la pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [totalItems, setTotalItems] = useState(0);

    // 🔥 États pour les filtres
    const [searchTerm, setSearchTerm] = useState('');
    const [filterRole, setFilterRole] = useState('');
    const [filterStatus, setFilterStatus] = useState('');

    const isAdmin = user?.roles?.includes('ROLE_ADMIN') ?? false;

    // 🔥 Récupérer la liste des rôles uniques
    const getUniqueRoles = (): string[] => {
        const rolesSet = new Set<string>();
        users.forEach(u => {
            u.roles?.forEach(r => rolesSet.add(r));
        });
        return Array.from(rolesSet);
    };

    // 🔥 Appliquer les filtres
    const applyFilters = useCallback(() => {
        let filtered = [...users];

        // Filtre par recherche (nom, prénom, email, username)
        if (searchTerm.trim()) {
            const search = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(u =>
                u.nom?.toLowerCase().includes(search) ||
                u.prenom?.toLowerCase().includes(search) ||
                u.email?.toLowerCase().includes(search) ||
                u.username?.toLowerCase().includes(search)
            );
        }

        // Filtre par rôle
        if (filterRole) {
            filtered = filtered.filter(u =>
                u.roles?.some(r => r === filterRole)
            );
        }

        // Filtre par statut
        if (filterStatus) {
            const isActive = filterStatus === 'actif';
            filtered = filtered.filter(u => u.actif === isActive);
        }

        setFilteredUsers(filtered);
        setTotalItems(filtered.length);
        setCurrentPage(1);
    }, [users, searchTerm, filterRole, filterStatus]);

    // 🔥 Appliquer les filtres quand ils changent
    useEffect(() => {
        applyFilters();
    }, [applyFilters]);

    // 🔥 Pagination
    const paginatedUsers = filteredUsers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const loadUsers = useCallback(async () => {
        try {
            setLoading(true);
            const data = await userService.getAllUsers();
            setUsers(data);
            setFilteredUsers(data);
            setTotalItems(data.length);
            setError('');
        } catch {
            setError('Erreur lors du chargement des utilisateurs');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
        }
    }, [isAuthenticated, navigate]);

    useEffect(() => {
        if (isAuthenticated) {
            loadUsers();
        }
    }, [isAuthenticated, loadUsers]);

    // 🔥 Réinitialiser la page quand les items par page changent
    useEffect(() => {
        setCurrentPage(1);
    }, [itemsPerPage]);

    const handleDelete = async (id: number, username: string) => {
        if (!isAdmin) {
            setError('Vous n\'êtes pas autorisé à effectuer cette action');
            return;
        }

        if (username === user?.username) {
            setError('Vous ne pouvez pas supprimer votre propre compte');
            return;
        }

        const firstChoice = window.confirm(
            `Voulez-vous supprimer définitivement l'utilisateur "${username}" ?\n\n` +
            `⚠️ Attention : Cette action est irréversible et supprimera toutes les données associées.\n\n` +
            `Cliquez sur "OK" pour une suppression définitive.\n` +
            `Cliquez sur "Annuler" pour le rendre inactif (soft delete).`
        );

        if (firstChoice) {
            const confirmDelete = window.confirm(
                `⚠️ CONFIRMATION SUPPRESSION DÉFINITIVE ⚠️\n\n` +
                `Êtes-vous ABSOLUMENT sûr de vouloir supprimer définitivement "${username}" ?\n` +
                `Toutes ses données seront perdues et cette action est irréversible.`
            );

            if (confirmDelete) {
                setLoading(true);
                try {
                    await userService.deleteUserPermanently(id);
                    await loadUsers();
                    alert(`✅ L'utilisateur "${username}" a été supprimé définitivement.`);
                } catch {
                    setError('Erreur lors de la suppression définitive');
                } finally {
                    setLoading(false);
                }
            }
        } else {
            const confirmInactive = window.confirm(
                `Souhaitez-vous rendre l'utilisateur "${username}" INACTIF ?\n\n` +
                `Il pourra être réactivé ultérieurement.`
            );

            if (confirmInactive) {
                setLoading(true);
                try {
                    await userService.deactivateUser(id);
                    await loadUsers();
                    alert(`✅ L'utilisateur "${username}" a été désactivé.`);
                } catch {
                    setError('Erreur lors de la désactivation');
                } finally {
                    setLoading(false);
                }
            }
        }
    };

    const getInitials = (prenom: string, nom: string) => {
        return `${prenom?.charAt(0) || ''}${nom?.charAt(0) || ''}`.toUpperCase();
    };

    const getRoleColors = (roles: string[]): string => {
        if (!roles || roles.length === 0) return 'bg-gray-100 text-gray-800';
        if (roles.length === 1) {
            const colors: Record<string, string> = {
                'ROLE_ADMIN': 'bg-purple-100 text-purple-800',
                'ROLE_DIRECTEUR': 'bg-red-100 text-red-800',
                'ROLE_SUPERIEUR': 'bg-orange-100 text-orange-800',
                'ROLE_SECRETAIRE': 'bg-green-100 text-green-800',
                'ROLE_ARCHIVISTE': 'bg-blue-100 text-blue-800',
                'ROLE_CHEF_BUREAU': 'bg-indigo-100 text-indigo-800',
                'ROLE_CHEF_SERVICE': 'bg-pink-100 text-pink-800',
                'ROLE_DG': 'bg-yellow-100 text-yellow-800',
            };
            return colors[roles[0]] || 'bg-gray-100 text-gray-800';
        }
        return 'bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800';
    };

    // 🔥 Réinitialiser tous les filtres
    const resetFilters = () => {
        setSearchTerm('');
        setFilterRole('');
        setFilterStatus('');
    };

    if (!user) return null;

    return (
        <div className="min-h-screen bg-gray-50">
            <Header user={user} />

            <div className="max-w-7xl mx-auto px-4 py-6">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Gestion des utilisateurs</h1>
                        <p className="text-sm text-gray-500">
                            {totalItems} utilisateur(s) trouvé(s)
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/admin/users/new')}
                        className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center transition shadow-md hover:shadow-lg"
                        title="Nouvel utilisateur"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                </div>

                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {/* 🔥 Barre de filtres */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        {/* Recherche */}
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Recherche</label>
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Nom, prénom, email..."
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>

                        {/* Filtre par rôle */}
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Rôle</label>
                            <select
                                value={filterRole}
                                onChange={(e) => setFilterRole(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                                <option value="">Tous les rôles</option>
                                {getUniqueRoles().map(role => (
                                    <option key={role} value={role}>{role.replace('ROLE_', '')}</option>
                                ))}
                            </select>
                        </div>

                        {/* Filtre par statut */}
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Statut</label>
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                                <option value="">Tous les statuts</option>
                                <option value="actif">Actif</option>
                                <option value="inactif">Inactif</option>
                            </select>
                        </div>

                        {/* Bouton Réinitialiser */}
                        <div className="flex items-end">
                            <button
                                onClick={resetFilters}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm transition-colors"
                            >
                                🔄 Réinitialiser les filtres
                            </button>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-500">Chargement des utilisateurs...</p>
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow">
                        <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                        <p className="text-gray-500">Aucun utilisateur trouvé</p>
                        {searchTerm || filterRole || filterStatus ? (
                            <button
                                onClick={resetFilters}
                                className="mt-4 text-blue-600 hover:text-blue-800 font-medium"
                            >
                                Réinitialiser les filtres
                            </button>
                        ) : (
                            <button
                                onClick={() => navigate('/admin/users/new')}
                                className="mt-4 text-blue-600 hover:text-blue-800 font-medium"
                            >
                                + Ajouter un utilisateur
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Utilisateur
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Email
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Rôles
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Statut
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Actions
                                        </th>
                                    </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                    {paginatedUsers.map((u) => (
                                        <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-10 w-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-sm">
                              <span className="text-white font-medium text-sm">
                                {getInitials(u.prenom, u.nom)}
                              </span>
                                                    </div>
                                                    <div className="ml-3">
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {u.prenom} {u.nom}
                                                        </div>
                                                        <div className="text-xs text-gray-500">@{u.username}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                {u.email}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {u.roles && u.roles.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1">
                                                        {u.roles.map((role) => (
                                                            <span
                                                                key={role}
                                                                className={`px-2 py-1 inline-flex text-xs leading-4 font-semibold rounded-full ${getRoleColors([role])}`}
                                                            >
                                  {role.replace('ROLE_', '')}
                                </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="px-2 py-1 inline-flex text-xs leading-4 font-semibold rounded-full bg-red-100 text-red-800">
                              À définir
                            </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 inline-flex text-xs leading-4 font-semibold rounded-full ${
                              u.actif ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {u.actif ? 'Actif' : 'Inactif'}
                          </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <div className="flex justify-end space-x-3">
                                                    <button
                                                        onClick={() => navigate(`/admin/users/${u.id}`)}
                                                        className="text-blue-600 hover:text-blue-800 transition"
                                                        title="Voir les détails"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                        </svg>
                                                    </button>

                                                    <button
                                                        onClick={() => navigate(`/admin/users/${u.id}/edit`)}
                                                        className="text-green-600 hover:text-green-800 transition"
                                                        title="Modifier"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                        </svg>
                                                    </button>

                                                    <button
                                                        onClick={() => handleDelete(u.id, u.username)}
                                                        className="text-red-600 hover:text-red-800 transition"
                                                        title="Supprimer"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                        </div>

                        {/* 🔥 Pagination */}
                        <Pagination
                            currentPage={currentPage}
                            totalItems={totalItems}
                            itemsPerPage={itemsPerPage}
                            onPageChange={setCurrentPage}
                            onItemsPerPageChange={setItemsPerPage}
                        />
                    </>
                )}
            </div>
        </div>
    );
}