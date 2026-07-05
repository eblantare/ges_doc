// frontend/src/pages/admin/RolesList.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Header from '../../components/Layout/Header';
import Footer from '../../components/Layout/Footer';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface Role {
  id: number;
  name: string;
  description: string;
  userCount: number;  // ✅ Nombre d'utilisateurs associés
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  const isAdmin = user?.roles?.includes('ROLE_ADMIN') ?? false;

  const loadRoles = useCallback(async () => {
    try {
      const response = await api.get('/roles');
      setRoles(response.data.data);
      setError('');
    } catch (err) {
      const error = err as ApiErrorResponse;
      setError(error.response?.data?.message || 'Erreur lors du chargement des rôles');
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
    if (isAuthenticated && isAdmin) {
      loadRoles();
    }
  }, [isAuthenticated, isAdmin, loadRoles]);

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

    if (!window.confirm(`⚠️ Voulez-vous vraiment supprimer le rôle "${role.name}" ?`)) {
      return;
    }

    try {
      await api.delete(`/roles/${id}`);
      await loadRoles();
      toast.success(`✅ Rôle "${role.name}" supprimé avec succès`);
    } catch (err) {
      const error = err as ApiErrorResponse;
      const errorMessage = error.response?.data?.message || 'Erreur lors de la suppression';
      setError(errorMessage);
      toast.error('❌ ' + errorMessage);
    }
  };

  if (!user || !isAdmin) return null;

  return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header user={user} />

        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Gestion des rôles</h1>
              <button
                  onClick={() => {
                    setEditingRole(null);
                    setFormData({ name: '', description: '' });
                    setShowModal(true);
                  }}
                  className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center transition"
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

            {loading ? (
                <div className="text-center py-8">Chargement...</div>
            ) : (
                <div className="bg-white rounded-lg shadow overflow-hidden">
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
                    {roles.map((role) => {
                      // ✅ Déterminer si le bouton de suppression doit être masqué
                      const isSystemRole = role.name === 'ROLE_ADMIN' || role.name === 'ROLE_CHEF' || role.name === 'ROLE_DIRECTEUR';
                      const hasUsers = role.userCount > 0;
                      const canDelete = !isSystemRole && !hasUsers;

                      return (
                          <tr key={role.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 py-1 inline-flex text-xs leading-4 font-semibold rounded-full ${
                                                        role.name === 'ROLE_ADMIN' ? 'bg-purple-100 text-purple-800' :
                                                            role.name === 'ROLE_CHEF' ? 'bg-blue-100 text-blue-800' :
                                                                role.name === 'ROLE_DIRECTEUR' ? 'bg-green-100 text-green-800' :
                                                                    'bg-gray-100 text-gray-800'
                                                    }`}>
                                                        {role.name?.replace('ROLE_', '')}
                                                    </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">{role.description || '-'}</td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {role.userCount > 0 ? (
                                  <span className="text-blue-600 font-medium">{role.userCount}</span>
                              ) : (
                                  <span className="text-gray-400">0</span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <button
                                  onClick={() => {
                                    setEditingRole(role);
                                    setFormData({ name: role.name, description: role.description || '' });
                                    setShowModal(true);
                                  }}
                                  className="text-green-600 hover:text-green-800 mr-3"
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
                                      className="text-red-600 hover:text-red-800"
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
                            </td>
                          </tr>
                      );
                    })}
                    </tbody>
                  </table>
                </div>
            )}
          </div>
        </main>

        <Footer />

        {showModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-96">
                <h2 className="text-xl font-bold mb-4">{editingRole ? 'Modifier le rôle' : 'Nouveau rôle'}</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom du rôle</label>
                    <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value.toUpperCase().replace(/[^A-Z_]/g, '') })}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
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
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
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
                        className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                    >
                      Annuler
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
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