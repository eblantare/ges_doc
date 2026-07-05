// frontend/src/pages/admin/UserForm.tsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Header from '../../components/Layout/Header';
import { userService } from '../../services/user.service';
import api from '../../services/api';
import authService from '../../services/auth.service';

interface FormData {
  username: string;
  nom: string;
  prenom: string;
  email: string;
  password: string;
  roles: string[];
  actif: boolean;
}

interface Role {
  id: number;
  name: string;
  description: string;
}

interface ValidationErrors {
  username?: string;
  password?: string;
  email?: string;
}

export default function UserForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [roles, setRoles] = useState<Role[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [formData, setFormData] = useState<FormData>({
    username: '',
    nom: '',
    prenom: '',
    email: '',
    password: '',
    roles: [],
    actif: true
  });

  const isEditMode = !!id && window.location.pathname.includes('/edit');
  const isViewMode = !!id && !window.location.pathname.includes('/edit');
  const canEdit = user?.roles?.includes('ROLE_ADMIN') ?? false;

  const validateUsername = (username: string): string | null => {
    if (username.length < 8) {
      return "Le nom d'utilisateur doit contenir au moins 8 caractères";
    }
    return null;
  };

  const validateEmail = (email: string): string | null => {
    const emailRegex = /^[^\s@]+@([^\s@.,]+\.)+[^\s@.,]{2,}$/;
    if (!emailRegex.test(email)) {
      return "L'email doit être valide (ex: nom@domaine.com)";
    }
    return null;
  };

  const validatePassword = (password: string): string | null => {
    if (password.length < 8) {
      return "Le mot de passe doit contenir au moins 8 caractères";
    }
    if (!/[A-Z]/.test(password)) {
      return "Le mot de passe doit contenir au moins une lettre majuscule";
    }
    if (!/[0-9]/.test(password)) {
      return "Le mot de passe doit contenir au moins un chiffre";
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      return "Le mot de passe doit contenir au moins un caractère spécial (!@#$%^&*...)";
    }
    return null;
  };

  const validateForm = (): boolean => {
    const errors: ValidationErrors = {};

    const usernameError = validateUsername(formData.username);
    if (usernameError) errors.username = usernameError;

    const emailError = validateEmail(formData.email);
    if (emailError) errors.email = emailError;

    if (!isEditMode && !isViewMode) {
      const passwordError = validatePassword(formData.password);
      if (passwordError) errors.password = passwordError;
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  useEffect(() => {
    const loadRoles = async () => {
      try {
        const response = await api.get('/roles');
        if (response.data.success && response.data.data) {
          setRoles(response.data.data);
        }
      } catch (err) {
        console.error('Erreur lors du chargement des rôles', err);
      } finally {
        setLoadingRoles(false);
      }
    };
    loadRoles();
  }, []);

  const loadUser = async () => {
    try {
      const data = await userService.getUserById(Number(id));
      setFormData({
        username: data.username,
        nom: data.nom,
        prenom: data.prenom,
        email: data.email,
        password: '',
        roles: data.roles || [],
        actif: data.actif
      });
    } catch {
      setError('Erreur lors du chargement de l\'utilisateur');
      navigate('/admin/users');
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (id && isAuthenticated) {
      loadUser();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isAuthenticated]);

  const handleRoleToggle = (roleName: string) => {
    setFormData(prev => {
      const currentRoles = prev.roles || [];
      if (currentRoles.includes(roleName)) {
        return { ...prev, roles: currentRoles.filter(r => r !== roleName) };
      } else {
        return { ...prev, roles: [...currentRoles, roleName] };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      if (isEditMode) {
        // ✅ Structure exacte pour UserUpdateDTO
        const updateData = {
          nom: formData.nom,
          prenom: formData.prenom,
          email: formData.email,
          actif: formData.actif,
          roles: formData.roles
        };

        // ✅ Ajouter le mot de passe seulement s'il est rempli
        if (formData.password && formData.password.trim().length > 0) {
          Object.assign(updateData, { password: formData.password });
        }

        console.log('🟡 Données envoyées pour modification:', updateData);
        await userService.updateUser(Number(id), updateData);
      } else {
        // ✅ Structure exacte pour UserCreateDTO
        const createData = {
          username: formData.username,
          nom: formData.nom,
          prenom: formData.prenom,
          email: formData.email,
          password: formData.password,
          roles: formData.roles,
          actif: formData.actif
        };

        console.log('🟡 Données envoyées pour création:', createData);
        await userService.createUser(createData);
      }

      // ✅ Rafraîchir les données du token
      await authService.refreshUser();
      navigate('/admin/users');
    } catch (err: any) {
      console.error('❌ Erreur lors de l\'enregistrement:', err);

      // ✅ Afficher le message d'erreur détaillé
      if (err.response?.data) {
        if (err.response.data.message) {
          setError(err.response.data.message);
        } else if (err.response.data.errors) {
          const errorMessages = Object.values(err.response.data.errors).flat().join(', ');
          setError(errorMessages);
        } else if (typeof err.response.data === 'string') {
          setError(err.response.data);
        } else {
          setError('Erreur lors de l\'enregistrement');
        }
      } else {
        setError('Erreur lors de l\'enregistrement');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string | boolean | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === 'username') setValidationErrors(prev => ({ ...prev, username: undefined }));
    if (field === 'email') setValidationErrors(prev => ({ ...prev, email: undefined }));
    if (field === 'password') setValidationErrors(prev => ({ ...prev, password: undefined }));
  };

  if (!user) return null;

  return (
      <div className="min-h-screen bg-gray-50">
        <Header user={user} />

        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-2xl font-bold text-gray-900">
                {isViewMode ? "Détails de l'utilisateur" : (isEditMode ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur')}
              </h1>
              {isViewMode && canEdit && (
                  <button
                      onClick={() => navigate(`/admin/users/${id}/edit`)}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition"
                  >
                    Modifier
                  </button>
              )}
            </div>

            {error && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom d'utilisateur *
                </label>
                <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => handleInputChange('username', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        validationErrors.username ? 'border-red-500' : 'border-gray-300'
                    }`}
                    required
                    disabled={isViewMode || isEditMode}
                />
                {validationErrors.username && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.username}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Prénom *
                  </label>
                  <input
                      type="text"
                      value={formData.prenom}
                      onChange={(e) => handleInputChange('prenom', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                      disabled={isViewMode}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom *
                  </label>
                  <input
                      type="text"
                      value={formData.nom}
                      onChange={(e) => handleInputChange('nom', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                      disabled={isViewMode}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        validationErrors.email ? 'border-red-500' : 'border-gray-300'
                    }`}
                    required
                    disabled={isViewMode}
                />
                {validationErrors.email && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.email}</p>
                )}
              </div>

              {!isViewMode && !isEditMode && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mot de passe *
                    </label>
                    <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => handleInputChange('password', e.target.value)}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            validationErrors.password ? 'border-red-500' : 'border-gray-300'
                        }`}
                        required
                        minLength={8}
                    />
                    {validationErrors.password ? (
                        <p className="text-red-500 text-xs mt-1">{validationErrors.password}</p>
                    ) : (
                        <p className="text-xs text-gray-500 mt-1">
                          Minimum 8 caractères, une majuscule, un chiffre et un caractère spécial (!@#$%^&*...)
                        </p>
                    )}
                  </div>
              )}

              {/* Section Rôles */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rôles
                </label>
                {loadingRoles ? (
                    <div className="text-sm text-gray-500">Chargement des rôles...</div>
                ) : (
                    <div className="space-y-2">
                      {roles.map((role) => {
                        const roleName = role.name.replace('ROLE_', '');
                        const isChecked = formData.roles?.includes(role.name) || false;
                        return (
                            <label
                                key={role.id}
                                className={`flex items-center p-3 border rounded-lg cursor-pointer transition ${
                                    isChecked
                                        ? 'bg-blue-50 border-blue-400'
                                        : 'border-gray-300 hover:bg-gray-50'
                                } ${isViewMode ? 'cursor-default' : ''}`}
                            >
                              <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => !isViewMode && handleRoleToggle(role.name)}
                                  disabled={isViewMode}
                                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              />
                              <span className="ml-3 text-sm font-medium text-gray-700">
                          {roleName}
                        </span>
                              {role.description && (
                                  <span className="ml-2 text-xs text-gray-500">
                            - {role.description}
                          </span>
                              )}
                            </label>
                        );
                      })}
                    </div>
                )}
                {formData.roles && formData.roles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {formData.roles.map((role) => (
                          <span
                              key={role}
                              className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full"
                          >
                      {role.replace('ROLE_', '')}
                    </span>
                      ))}
                    </div>
                )}
              </div>

              <div className="flex items-center">
                <input
                    type="checkbox"
                    id="actif"
                    checked={formData.actif}
                    onChange={(e) => handleInputChange('actif', e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    disabled={isViewMode}
                />
                <label htmlFor="actif" className="ml-2 block text-sm text-gray-700">
                  Compte actif
                </label>
              </div>

              {!isViewMode && (
                  <div className="flex justify-end space-x-3 pt-4">
                    <button
                        type="button"
                        onClick={() => navigate('/admin/users')}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition"
                    >
                      Annuler
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition disabled:opacity-50"
                    >
                      {loading ? 'Enregistrement...' : (isEditMode ? 'Modifier' : 'Créer')}
                    </button>
                  </div>
              )}

              {isViewMode && (
                  <div className="flex justify-end pt-4">
                    <button
                        type="button"
                        onClick={() => navigate('/admin/users')}
                        className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition"
                    >
                      Retour à la liste
                    </button>
                  </div>
              )}
            </form>
          </div>
        </div>
      </div>
  );
}