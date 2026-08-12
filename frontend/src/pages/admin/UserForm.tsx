// frontend/src/pages/admin/UserForm.tsx

import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Header from '../../components/Layout/Header';
import { userService } from '../../services/user.service';
import { menuService } from '../../services/menu.service';
import { MenuItem } from '../../types/menu.types';
import api from '../../services/api';
import authService from '../../services/auth.service';

interface FormData {
    username: string;
    nom: string;
    prenom: string;
    email: string;
    password: string;
    roles: string[];
    menuIds: string[];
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

// Structure des menus disponibles
const AVAILABLE_MENUS: MenuItem[] = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        icon: '🏠',
        route: '/dashboard'
    },
    {
        id: 'documents',
        label: 'Documents',
        icon: '📄',
        children: [
            { id: 'documents.couriers-arrives', label: 'Courriers arrivés', icon: '📥', route: '/documents/couriers-arrives' },
            { id: 'documents.couriers-depart', label: 'Courriers départ', icon: '📤', route: '/documents/couriers-depart' },
            { id: 'documents.tdr', label: 'TDR', icon: '📋', route: '/documents/tdr' },
            { id: 'documents.ordres-mission', label: 'Ordres de mission', icon: '📋', route: '/documents/ordres-mission' },
            { id: 'documents.lettres-invitation', label: 'Lettres d\'invitation', icon: '📩', route: '/documents/lettres-invitation' },
            { id: 'documents.permissions', label: 'Permissions', icon: '🔑', route: '/documents/permissions' },
            { id: 'documents.conges', label: 'Congés', icon: '🏖️', route: '/documents/conges' },
        ]
    },
    {
        id: 'tasks',
        label: 'Mes tâches',
        icon: '✅',
        route: '/tasks'
    },
    {
        id: 'archives',
        label: 'Archives',
        icon: '📂',
        children: [
            { id: 'archives.courriers-arrives', label: 'Courriers arrivés', icon: '📥', route: '/archives/courriers-arrives-archives' },
            { id: 'archives.courriers-depart', label: 'Courriers départ', icon: '📤', route: '/archives/courriers-depart-archives' },
            { id: 'archives.rapport-reunion', label: 'Rapport réunion personnel', icon: '📋', route: '/archives/rapport-reunion-personnel' },
            { id: 'archives.psn', label: 'PSN', icon: '📊', route: '/archives/psn' },
            { id: 'archives.pse', label: 'PSE', icon: '📈', route: '/archives/pse' },
            { id: 'archives.rapport-annuelle', label: 'Rapport annuelle', icon: '📅', route: '/archives/rapport-annuelle' },
            { id: 'archives.pta', label: 'PTA', icon: '📑', route: '/archives/pta' },
            { id: 'archives.rapport-campagne', label: 'Rapport Campagne', icon: '📣', route: '/archives/rapport-campagne' },
            { id: 'archives.autres-rapports', label: 'Autres rapports', icon: '📁', route: '/archives/autres-rapports' },
        ]
    },
    {
        id: 'admin',
        label: 'Administration',
        icon: '⚙️',
        children: [
            { id: 'admin.users', label: 'Utilisateurs', route: '/admin/users' },
            { id: 'admin.roles', label: 'Rôles et permissions', route: '/admin/roles' },
            { id: 'admin.audit', label: 'Journal d\'audit', route: '/admin/audit' },
            { id: 'admin.settings', label: 'Paramètres', route: '/admin/settings' },
        ],
        permission: 'ROLE_ADMIN'
    }
];

export default function UserForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const { user, isAuthenticated } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [roles, setRoles] = useState<Role[]>([]);
    const [loadingRoles, setLoadingRoles] = useState(true);
    const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
    const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set());

    const [showRolesSection, setShowRolesSection] = useState(false);
    const [showMenusSection, setShowMenusSection] = useState(false);

    const [usernameChecking, setUsernameChecking] = useState(false);
    const [emailChecking, setEmailChecking] = useState(false);
    const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
    const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);

    const [formData, setFormData] = useState<FormData>({
        username: '',
        nom: '',
        prenom: '',
        email: '',
        password: '',
        roles: [],
        actif: true,
        menuIds: []
    });

    const isEditMode = !!id && window.location.pathname.includes('/edit');
    const isViewMode = !!id && !window.location.pathname.includes('/edit');
    const canEdit = user?.roles?.includes('ROLE_ADMIN') ?? false;

    // 🔥 VALIDATION DES CHAMPS
    const validateUsername = (username: string): string | null => {
        if (username.length < 8) {
            return "Le nom d'utilisateur doit contenir au moins 8 caractères";
        }
        if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
            return "Le nom d'utilisateur ne peut contenir que des lettres, chiffres, tirets, underscores et points";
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

    // 🔥 VÉRIFICATIONS DE DISPONIBILITÉ
    const checkUsernameAvailability = async (username: string) => {
        if (username.length < 8) return;
        setUsernameChecking(true);
        try {
            const response = await api.get(`/users/check-username?username=${username}`);
            const available = response.data.data?.available ?? false;
            setUsernameAvailable(available);
            if (!available) {
                setValidationErrors(prev => ({
                    ...prev,
                    username: "Ce nom d'utilisateur est déjà pris"
                }));
            } else {
                setValidationErrors(prev => ({ ...prev, username: undefined }));
            }
        } catch (err) {
            console.error('Erreur vérification username:', err);
        } finally {
            setUsernameChecking(false);
        }
    };

    const checkEmailAvailability = async (email: string) => {
        if (!validateEmail(email)) return;
        setEmailChecking(true);
        try {
            const response = await api.get(`/users/check-email?email=${email}`);
            const available = response.data.data?.available ?? false;
            setEmailAvailable(available);
            if (!available) {
                setValidationErrors(prev => ({
                    ...prev,
                    email: "Cet email est déjà utilisé"
                }));
            } else {
                setValidationErrors(prev => ({ ...prev, email: undefined }));
            }
        } catch (err) {
            console.error('Erreur vérification email:', err);
        } finally {
            setEmailChecking(false);
        }
    };

    // 🔥 CHARGEMENT DES DONNÉES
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

    const loadUserMenus = async (userId: number) => {
        try {
            const userMenus = await menuService.getUserMenus(userId);
            console.log('📥 Menus chargés pour l\'utilisateur:', userMenus);
            setFormData(prev => ({
                ...prev,
                menuIds: userMenus.menuIds || []
            }));
        } catch (err) {
            console.error('Erreur lors du chargement des menus', err);
        }
    };

    const loadUser = async () => {
        try {
            const data = await userService.getUserById(Number(id));
            console.log('📥 Utilisateur chargé:', data);

            setFormData({
                username: data.username,
                nom: data.nom,
                prenom: data.prenom,
                email: data.email,
                password: '',
                roles: data.roles || [],
                actif: data.actif,
                menuIds: data.menuIds || []
            });

            // 🔥 Charger les menus séparément
            await loadUserMenus(Number(id));
        } catch (err) {
            console.error('Erreur de chargement:', err);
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

    // 🔥 GESTIONNAIRES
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

    const handleMenuToggle = (menuId: string) => {
        setFormData(prev => {
            const currentMenus = prev.menuIds || [];
            if (currentMenus.includes(menuId)) {
                return { ...prev, menuIds: currentMenus.filter(id => id !== menuId) };
            } else {
                return { ...prev, menuIds: [...currentMenus, menuId] };
            }
        });
    };

    const toggleMenuExpansion = (menuId: string) => {
        setExpandedMenus(prev => {
            const newSet = new Set(prev);
            if (newSet.has(menuId)) {
                newSet.delete(menuId);
            } else {
                newSet.add(menuId);
            }
            return newSet;
        });
    };

    const isMenuSelected = (menuId: string): boolean => {
        return formData.menuIds?.includes(menuId) || false;
    };

    const areAllChildrenSelected = (parentMenu: MenuItem): boolean => {
        if (!parentMenu.children) return false;
        return parentMenu.children.every(child => isMenuSelected(child.id));
    };

    const toggleAllChildren = (parentMenu: MenuItem) => {
        if (!parentMenu.children) return;

        const allSelected = areAllChildrenSelected(parentMenu);
        const childIds = parentMenu.children.map(child => child.id);

        setFormData(prev => {
            const currentMenus = prev.menuIds || [];
            if (allSelected) {
                return { ...prev, menuIds: currentMenus.filter(id => !childIds.includes(id)) };
            } else {
                const newMenus = [...currentMenus];
                childIds.forEach(id => {
                    if (!newMenus.includes(id)) {
                        newMenus.push(id);
                    }
                });
                return { ...prev, menuIds: newMenus };
            }
        });
    };

    // 🔥 RENDU DES MENUS
    const renderMenuItem = (menu: MenuItem) => {
        const menuId = menu.id;
        const isChecked = isMenuSelected(menuId);
        const hasChildren = menu.children && menu.children.length > 0;
        const isExpanded = expandedMenus.has(menuId);

        if (menu.permission && !user?.roles?.includes(menu.permission)) {
            return null;
        }

        return (
            <div key={menuId} className="ml-4">
                <div className="flex items-center py-1">
                    {hasChildren && (
                        <button
                            type="button"
                            onClick={() => toggleMenuExpansion(menuId)}
                            className="mr-2 text-gray-500 hover:text-gray-700"
                        >
                            {isExpanded ? '▼' : '▶'}
                        </button>
                    )}
                    <label className="flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleMenuToggle(menuId)}
                            disabled={isViewMode}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                            {menu.icon && <span className="mr-1">{menu.icon}</span>}
                            {menu.label}
                        </span>
                        {hasChildren && (
                            <button
                                type="button"
                                onClick={() => toggleAllChildren(menu)}
                                className="ml-2 text-xs text-blue-600 hover:text-blue-800"
                                disabled={isViewMode}
                            >
                                ({areAllChildrenSelected(menu) ? 'Désélectionner tout' : 'Sélectionner tout'})
                            </button>
                        )}
                    </label>
                </div>
                {hasChildren && isExpanded && (
                    <div className="ml-6 border-l-2 border-gray-200 pl-2">
                        {menu.children?.map(child => renderMenuItem(child))}
                    </div>
                )}
            </div>
        );
    };

    const renderMenuSection = () => {
        return (
            <div className="border rounded-lg p-4 mt-2">
                <div className="flex justify-between items-center">
                    <label className="text-sm font-medium text-gray-700">
                        📋 Menus accessibles ({formData.menuIds?.length || 0} sélectionné(s))
                    </label>
                </div>
                <div className="space-y-1 max-h-60 overflow-y-auto mt-2">
                    {AVAILABLE_MENUS.map(menu => renderMenuItem(menu))}
                </div>
            </div>
        );
    };

    const renderViewMenuSection = () => {
        return (
            <div className="border rounded-lg p-4 mt-2">
                <label className="text-sm font-medium text-gray-700 block">
                    📋 Menus accessibles
                </label>
                <div className="space-y-1 mt-2">
                    {AVAILABLE_MENUS.map(menu => {
                        const menuId = menu.id;
                        const isChecked = isMenuSelected(menuId);
                        if (menu.permission && !user?.roles?.includes(menu.permission)) return null;

                        return (
                            <div key={menuId} className="flex items-center py-1">
                                <span className="text-sm text-gray-700">
                                    {isChecked ? '✅' : '❌'}
                                    <span className="ml-2">
                                        {menu.icon && <span className="mr-1">{menu.icon}</span>}
                                        {menu.label}
                                    </span>
                                </span>
                                {menu.children && (
                                    <span className="ml-2 text-xs text-gray-400">
                                        ({menu.children.filter(c => isMenuSelected(c.id)).length}/{menu.children.length})
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    // 🔥 SOUMISSION - CORRIGÉE
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!validateForm()) {
            return;
        }

        setLoading(true);

        try {
            let userId: number;

            // 🔥 S'assurer que menuIds est un tableau
            const menuIdsToSave = formData.menuIds || [];
            console.log('📤 [UserForm] MenuIds à sauvegarder:', menuIdsToSave);

            if (isEditMode) {
                const updateData = {
                    nom: formData.nom,
                    prenom: formData.prenom,
                    email: formData.email,
                    actif: formData.actif,
                    roles: formData.roles,
                    menuIds: menuIdsToSave
                };

                if (formData.password && formData.password.trim().length > 0) {
                    Object.assign(updateData, { password: formData.password });
                }

                console.log('📤 [UserForm] Données de mise à jour:', JSON.stringify(updateData, null, 2));

                await userService.updateUser(Number(id), updateData);
                userId = Number(id);
            } else {
                const createData = {
                    username: formData.username,
                    nom: formData.nom,
                    prenom: formData.prenom,
                    email: formData.email,
                    password: formData.password,
                    roles: formData.roles,
                    actif: formData.actif,
                    menuIds: menuIdsToSave
                };

                console.log('📤 [UserForm] Données de création:', JSON.stringify(createData, null, 2));

                const newUser = await userService.createUser(createData);
                userId = newUser.id;
            }

            // 🔥 Sauvegarder les menus (avec fallback)
            console.log('📤 [UserForm] Sauvegarde des menus pour userId:', userId, menuIdsToSave);

            try {
                await menuService.assignMenusToUser(userId, menuIdsToSave);
                console.log('✅ Menus sauvegardés avec succès');
            } catch (menuError) {
                console.error('⚠️ Erreur lors de la sauvegarde des menus:', menuError);
                // On continue même si les menus ne sont pas sauvegardés
            }

            await authService.refreshUser();
            navigate('/admin/users');

        } catch (err: any) {
            console.error('❌ Erreur:', err);
            if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else {
                setError('Erreur lors de l\'enregistrement');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (field: keyof FormData, value: string | boolean | string[]) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (field === 'username') {
            setValidationErrors(prev => ({ ...prev, username: undefined }));
            setUsernameAvailable(null);
        }
        if (field === 'email') {
            setValidationErrors(prev => ({ ...prev, email: undefined }));
            setEmailAvailable(null);
        }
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
                        {/* Nom d'utilisateur */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Nom d'utilisateur *
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={formData.username}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        handleInputChange('username', value);
                                        if (value.length >= 8 && !isEditMode) {
                                            checkUsernameAvailability(value);
                                        }
                                    }}
                                    onBlur={() => {
                                        if (formData.username.length >= 8 && !isEditMode) {
                                            checkUsernameAvailability(formData.username);
                                        }
                                    }}
                                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                                        validationErrors.username ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    required
                                    disabled={isViewMode || isEditMode}
                                />
                                {usernameChecking && (
                                    <div className="absolute right-3 top-3">
                                        <div className="animate-spin h-4 w-4 border-2 border-blue-500 rounded-full border-t-transparent"></div>
                                    </div>
                                )}
                                {usernameAvailable === true && !validationErrors.username && !isEditMode && (
                                    <div className="absolute right-3 top-3 text-green-500">✓</div>
                                )}
                                {usernameAvailable === false && !isEditMode && (
                                    <div className="absolute right-3 top-3 text-red-500">✗</div>
                                )}
                            </div>
                            {validationErrors.username && (
                                <p className="text-red-500 text-xs mt-1">{validationErrors.username}</p>
                            )}
                        </div>

                        {/* Prénom et Nom */}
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

                        {/* Email et Mot de passe */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Email *
                                </label>
                                <div className="relative">
                                    <input
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            handleInputChange('email', value);
                                            if (validateEmail(value) && !isEditMode) {
                                                checkEmailAvailability(value);
                                            }
                                        }}
                                        onBlur={() => {
                                            if (formData.email && !isEditMode) {
                                                checkEmailAvailability(formData.email);
                                            }
                                        }}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                                            validationErrors.email ? 'border-red-500' : 'border-gray-300'
                                        }`}
                                        required
                                        disabled={isViewMode}
                                    />
                                    {emailChecking && (
                                        <div className="absolute right-3 top-3">
                                            <div className="animate-spin h-4 w-4 border-2 border-blue-500 rounded-full border-t-transparent"></div>
                                        </div>
                                    )}
                                    {emailAvailable === true && !validationErrors.email && !isEditMode && (
                                        <div className="absolute right-3 top-3 text-green-500">✓</div>
                                    )}
                                    {emailAvailable === false && !isEditMode && (
                                        <div className="absolute right-3 top-3 text-red-500">✗</div>
                                    )}
                                </div>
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
                                            8+ car., 1 maj., 1 chiffre, 1 spécial
                                        </p>
                                    )}
                                </div>
                            )}

                            {isEditMode && !isViewMode && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Mot de passe (optionnel)
                                    </label>
                                    <input
                                        type="password"
                                        value={formData.password}
                                        onChange={(e) => handleInputChange('password', e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        placeholder="Laisser vide pour ne pas modifier"
                                        minLength={8}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Laisser vide pour conserver le mot de passe actuel
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Section Rôles - Accordéon */}
                        <div className="border rounded-lg">
                            <button
                                type="button"
                                onClick={() => setShowRolesSection(!showRolesSection)}
                                className="w-full flex justify-between items-center p-3 hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex items-center">
                                    <span className="text-sm font-medium text-gray-700">🎯 Rôles</span>
                                    {formData.roles && formData.roles.length > 0 && (
                                        <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                            {formData.roles.length} sélectionné(s)
                                        </span>
                                    )}
                                </div>
                                <span className="text-gray-500">{showRolesSection ? '▼' : '▶'}</span>
                            </button>

                            {showRolesSection && (
                                <div className="p-4 pt-0 border-t">
                                    {loadingRoles ? (
                                        <div className="text-sm text-gray-500 py-2">Chargement des rôles...</div>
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
                                        <div className="mt-3 flex flex-wrap gap-1">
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
                            )}
                        </div>

                        {/* Section Menus - Accordéon */}
                        <div className="border rounded-lg">
                            <button
                                type="button"
                                onClick={() => setShowMenusSection(!showMenusSection)}
                                className="w-full flex justify-between items-center p-3 hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex items-center">
                                    <span className="text-sm font-medium text-gray-700">📋 Menus accessibles</span>
                                    {formData.menuIds && formData.menuIds.length > 0 && (
                                        <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                                            {formData.menuIds.length} sélectionné(s)
                                        </span>
                                    )}
                                </div>
                                <span className="text-gray-500">{showMenusSection ? '▼' : '▶'}</span>
                            </button>

                            {showMenusSection && (
                                <div className="p-4 pt-0 border-t">
                                    {!isViewMode ? renderMenuSection() : renderViewMenuSection()}
                                </div>
                            )}
                        </div>

                        {/* Compte actif */}
                        <div className="flex items-center py-2">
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

                        {/* Boutons d'action */}
                        {!isViewMode && (
                            <div className="flex justify-end space-x-3 pt-4 border-t">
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
                            <div className="flex justify-end pt-4 border-t">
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