// frontend/src/pages/admin/RolesList.tsx

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Header from '../../components/Layout/Header';
import Footer from '../../components/Layout/Footer';
import api from '../../services/api';
import toast from 'react-hot-toast';
import Pagination from '../../components/Table/Pagination';

interface Role {
  id: number;
  name: string;
  description: string;
  userCount: number;
}

interface ApiErrorResponse {
  response?: {
    data?: {
      message?: string;
    };
  };
  message?: string;
}

export default function RolesList() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [roles, setRoles] = useState<Role[]>([]);
  const [filteredRoles, setFilteredRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  // États pour la pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // États pour les filtres
  const [searchTerm, setSearchTerm] = useState('');
  const [filterHasUsers, setFilterHasUsers] = useState('');
  const [filterRoleType, setFilterRoleType] = useState('');

  const isAdmin = user?.roles?.includes('ROLE_ADMIN') ?? false;

  // Types de rôles pour le filtre
  const roleTypes = [
    { value: '', label: 'Tous les rôles' },
    { value: 'ADMIN', label: 'Administrateur' },
    { value: 'CHEF', label: 'Chef' },
    { value: 'DIRECTEUR', label: 'Directeur' },
    { value: 'SECRETAIRE', label: 'Secrétaire' },
    { value: 'ARCHIVISTE', label: 'Archiviste' },
    { value: 'CHEF_BUREAU', label: 'Chef de bureau' },
    { value: 'CHEF_SERVICE', label: 'Chef de service' },
    { value: 'DG', label: 'Directeur Général' },
    { value: 'AUTRE', label: 'Autre' },
  ];

  const loadRoles = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/roles');
      setRoles(response.data.data);
      setFilteredRoles(response.data.data);
      setTotalItems(response.data.data.length);
      setError('');
    } catch (err) {
      const error = err as ApiErrorResponse;
      setError(error.response?.data?.message || 'Erreur lors du chargement des rôles');
      toast.error('❌ ' + (error.response?.data?.message || 'Erreur de chargement'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Appliquer les filtres
  const applyFilters = useCallback(() => {
    let filtered = [...roles];

    // Filtre par recherche (nom ou description)
    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(r =>
          r.name.toLowerCase().includes(search) ||
          r.description?.toLowerCase().includes(search)
      );
    }

    // Filtre par type de rôle
    if (filterRoleType) {
      filtered = filtered.filter(r => {
        const roleName = r.name.replace('ROLE_', '');
        if (filterRoleType === 'AUTRE') {
          return !['ADMIN', 'CHEF', 'DIRECTEUR', 'SECRETAIRE', 'ARCHIVISTE', 'CHEF_BUREAU', 'CHEF_SERVICE', 'DG'].includes(roleName);
        }
        return roleName === filterRoleType;
      });
    }

    // Filtre par présence d'utilisateurs
    if (filterHasUsers) {
      const hasUsers = filterHasUsers === 'oui';
      filtered = filtered.filter(r => hasUsers ? r.userCount > 0 : r.userCount === 0);
    }

    setFilteredRoles(filtered);
    setTotalItems(filtered.length);
    setCurrentPage(1);
  }, [roles, searchTerm, filterRoleType, filterHasUsers]);

  // Appliquer les filtres quand ils changent
  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  // Pagination
  const paginatedRoles = filteredRoles.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
  );

  // Réinitialiser la page quand les items par page changent
  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      loadRoles();
    }
  }, [isAuthenticated, isAdmin, loadRoles]);

  // Réinitialiser tous les filtres
  const resetFilters = () => {
    setSearchTerm('');
    setFilterRoleType('');
    setFilterHasUsers('');
  };

  const handleSave = async (): Promise<void> => {
    try {
      if (editingRole) {
        await api.put(`/roles/${editingRole.id}`, {
          name: editingRole.name,
          description: formData.description
        });
        toast.success('✅ Rôle modifié avec succès');
      } else {
        await api.post('/roles', {
          name: formData.name,
          description: formData.description
        });
        toast.success('✅ Rôle créé avec succès');
      }
      setShowModal(false);
      setEditingRole(null);
      setFormData({ name: '', description: '' });
      await loadRoles();
    } catch (err) {
      const error = err as ApiErrorResponse;
      const errorMessage = error.response?.data?.message || "Erreur lors de l'enregistrement";
      setError(errorMessage);
      toast.error('❌ ' + errorMessage);
    }
  };

  const handleDelete = async (id: number, roleName: string): Promise<void> => {
    const role = roles.find(r => r.id === id);
    if (!role) return;

    if (role.name === 'ROLE_ADMIN' || role.name === 'ROLE_CHEF' || role.name === 'ROLE_DIRECTEUR') {
      toast.error('❌ Ce rôle est un rôle système et ne peut pas être supprimé');
      return;
    }

    if (role.userCount > 0) {
      toast.error(`❌ Ce rôle est associé à ${role.userCount} utilisateur(s). Impossible de le supprimer.`);
      return;
    }

    if (!window.confirm(`⚠️ Voulez-vous vraiment supprimer le rôle "${roleName}" ?`)) {
      return;
    }

    try {
      await api.delete(`/roles/${id}`);
      await loadRoles();
      toast.success(`✅ Rôle "${roleName}" supprimé avec succès`);
    } catch (err) {
      const error = err as ApiErrorResponse;
      const errorMessage = error.response?.data?.message || 'Erreur lors de la suppression';
      setError(errorMessage);
      toast.error('❌ ' + errorMessage);
    }
  };

  const getRoleColor = (roleName: string): string => {
    const colors: Record<string, string> = {
      'ROLE_ADMIN': 'bg-purple-100 text-purple-800',
      'ROLE_CHEF': 'bg-blue-100 text-blue-800',
      'ROLE_DIRECTEUR': 'bg-green-100 text-green-800',
      'ROLE_SECRETAIRE': 'bg-indigo-100 text-indigo-800',
      'ROLE_ARCHIVISTE': 'bg-yellow-100 text-yellow-800',
      'ROLE_CHEF_BUREAU': 'bg-orange-100 text-orange-800',
      'ROLE_CHEF_SERVICE': 'bg-pink-100 text-pink-800',
      'ROLE_DG': 'bg-red-100 text-red-800',
    };
    return colors[roleName] || 'bg-gray-100 text-gray-800';
  };

  if (!user || !isAdmin) return null;

  return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header user={user} />

        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Gestion des rôles</h1>
                <p className="text-sm text-gray-500">
                  {totalItems} rôle(s) trouvé(s)
                </p>
              </div>
              <button
                  onClick={() => {
                    setEditingRole(null);
                    setFormData({ name: '', description: '' });
                    setShowModal(true);
                  }}
                  className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center transition shadow-md hover:shadow-lg"
                  title="Nouveau rôle"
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

            {/* Barre de filtres */}
            <div className="bg-white rounded-lg shadow p-4 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Recherche */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Recherche</label>
                  <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Nom, description..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Filtre par type de rôle */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Type de rôle</label>
                  <select
                      value={filterRoleType}
                      onChange={(e) => setFilterRoleType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {roleTypes.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>

                {/* Filtre par présence d'utilisateurs */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Utilisateurs</label>
                  <select
                      value={filterHasUsers}
                      onChange={(e) => setFilterHasUsers(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Tous</option>
                    <option value="oui">Avec utilisateurs</option>
                    <option value="non">Sans utilisateurs</option>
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
                  <p className="text-gray-500">Chargement des rôles...</p>
                </div>
            ) : filteredRoles.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg shadow">
                  <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-gray-500">Aucun rôle trouvé</p>
                  {searchTerm || filterRoleType || filterHasUsers ? (
                      <button
                          onClick={resetFilters}
                          className="mt-4 text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Réinitialiser les filtres
                      </button>
                  ) : (
                      <button
                          onClick={() => {
                            setEditingRole(null);
                            setFormData({ name: '', description: '' });
                            setShowModal(true);
                          }}
                          className="mt-4 text-blue-600 hover:text-blue-800 font-medium"
                      >
                        + Créer un rôle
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
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nom</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Utilisateurs</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                        {paginatedRoles.map((role) => {
                          const isSystemRole = role.name === 'ROLE_ADMIN' || role.name === 'ROLE_CHEF' || role.name === 'ROLE_DIRECTEUR';
                          const hasUsers = role.userCount > 0;
                          const canDelete = !isSystemRole && !hasUsers;

                          return (
                              <tr key={role.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 py-1 inline-flex text-xs leading-4 font-semibold rounded-full ${getRoleColor(role.name)}`}>
                                {role.name?.replace('ROLE_', '')}
                              </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                                  {role.description || '-'}
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-600">
                                  {role.userCount > 0 ? (
                                      <span className="text-blue-600 font-medium">{role.userCount}</span>
                                  ) : (
                                      <span className="text-gray-400">0</span>
                                  )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                  <div className="flex justify-end space-x-3">
                                    <button
                                        onClick={() => {
                                          setEditingRole(role);
                                          setFormData({ name: role.name, description: role.description || '' });
                                          setShowModal(true);
                                        }}
                                        className={`${isSystemRole ? 'text-gray-300 cursor-not-allowed' : 'text-green-600 hover:text-green-800'} transition`}
                                        disabled={isSystemRole}
                                        title={isSystemRole ? 'Le rôle ADMIN ne peut pas être modifié' : 'Modifier'}
                                    >
                                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                      </svg>
                                    </button>
                                    {canDelete ? (
                                        <button
                                            onClick={() => handleDelete(role.id, role.name)}
                                            className="text-red-600 hover:text-red-800 transition"
                                            title="Supprimer"
                                        >
                                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                          </svg>
                                        </button>
                                    ) : (
                                        <button
                                            disabled
                                            className="text-gray-300 cursor-not-allowed"
                                            title={isSystemRole ? 'Rôle système non supprimable' : `Associé à ${role.userCount} utilisateur(s)`}
                                        >
                                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                          </svg>
                                        </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                          );
                        })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Pagination */}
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
        </main>

        <Footer />

        {/* Modal de création/édition */}
        {showModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h2 className="text-xl font-bold mb-4">{editingRole ? 'Modifier le rôle' : 'Nouveau rôle'}</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom du rôle</label>
                    <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value.toUpperCase().replace(/[^A-Z_]/g, '') })}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="ROLE_EXEMPLE"
                        disabled={!!editingRole}
                    />
                    <p className="text-xs text-gray-500 mt-1">Format: ROLE_NOM (ex: ROLE_SECRETAIRE)</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                        placeholder="Description du rôle..."
                    />
                  </div>
                  <div className="flex justify-end space-x-3 pt-4">
                    <button
                        onClick={() => {
                          setShowModal(false);
                          setEditingRole(null);
                          setFormData({ name: '', description: '' });
                        }}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Annuler
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={!formData.name}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Enregistrer
                    </button>
                  </div>
                </div>
              </div>
            </div>
        )}
      </div>
  );
}