// frontend/src/components/Layout/Header.tsx

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '../../types/auth.types';
import authService from '../../services/auth.service';
import { menuService } from '../../services/menu.service';
import { MenuItem } from '../../types/menu.types';

interface HeaderProps {
    user: User | null;
}

export default function Header({ user }: HeaderProps) {
    const navigate = useNavigate();
    const [userMenus, setUserMenus] = useState<MenuItem[]>([]);
    const [loadingMenus, setLoadingMenus] = useState(true);
    const [showAdminMenu, setShowAdminMenu] = useState(false);
    const [showUserMenu, setShowUserMenu] = useState(false);
    const [showArchivesMenu, setShowArchivesMenu] = useState(false);
    const [showDocumentsMenu, setShowDocumentsMenu] = useState(false);

    const adminMenuRef = useRef<HTMLDivElement>(null);
    const userMenuRef = useRef<HTMLDivElement>(null);
    const archivesMenuRef = useRef<HTMLDivElement>(null);
    const documentsMenuRef = useRef<HTMLDivElement>(null);
    const adminButtonRef = useRef<HTMLButtonElement>(null);
    const userButtonRef = useRef<HTMLDivElement>(null);
    const archivesButtonRef = useRef<HTMLButtonElement>(null);
    const documentsButtonRef = useRef<HTMLButtonElement>(null);

    // Charger les menus de l'utilisateur
    useEffect(() => {
        const loadUserMenus = async () => {
            if (!user) return;
            try {
                const menus = await menuService.getMyMenus();
                setUserMenus(menus);
            } catch (error) {
                console.error('Erreur lors du chargement des menus', error);
                setUserMenus([]);
            } finally {
                setLoadingMenus(false);
            }
        };
        loadUserMenus();
    }, [user]);

    // Vérifier si un menu est accessible
    const hasMenuAccess = (menuId: string): boolean => {
        if (!userMenus || userMenus.length === 0) {
            return user?.roles?.includes('ROLE_ADMIN') ?? false;
        }
        return userMenus.some(menu => menu.id === menuId) ||
            userMenus.some(menu => menu.children?.some(child => child.id === menuId));
    };

    // Vérifier si un sous-menu est accessible
    const hasSubMenuAccess = (menuId: string): boolean => {
        return hasMenuAccess(menuId);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (adminMenuRef.current && !adminMenuRef.current.contains(event.target as Node) &&
                adminButtonRef.current && !adminButtonRef.current.contains(event.target as Node)) {
                setShowAdminMenu(false);
            }
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node) &&
                userButtonRef.current && !userButtonRef.current.contains(event.target as Node)) {
                setShowUserMenu(false);
            }
            if (archivesMenuRef.current && !archivesMenuRef.current.contains(event.target as Node) &&
                archivesButtonRef.current && !archivesButtonRef.current.contains(event.target as Node)) {
                setShowArchivesMenu(false);
            }
            if (documentsMenuRef.current && !documentsMenuRef.current.contains(event.target as Node) &&
                documentsButtonRef.current && !documentsButtonRef.current.contains(event.target as Node)) {
                setShowDocumentsMenu(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        authService.logout();
        navigate('/login');
    };

    const isAdmin = user?.roles?.includes('ROLE_ADMIN') ?? false;
    const userRole = user?.roles?.[0] || 'USER';

    const getInitials = () => {
        return `${user?.prenom?.charAt(0) || ''}${user?.nom?.charAt(0) || ''}`.toUpperCase();
    };

    // Définir les catégories de documents en fonction des menus de l'utilisateur
    const getDocumentCategories = () => {
        const allCategories = [
            { id: 'couriers-arrives', label: 'Courriers arrivés', icon: '📥', route: '/documents/couriers-arrives', menuId: 'documents.couriers-arrives' },
            { id: 'couriers-depart', label: 'Courriers départ', icon: '📤', route: '/documents/couriers-depart', menuId: 'documents.couriers-depart' },
            { id: 'tdr', label: 'TDR', icon: '📋', route: '/documents/tdr', menuId: 'documents.tdr' },
            { id: 'ordres-mission', label: 'Ordres de mission', icon: '📋', route: '/documents/ordres-mission', menuId: 'documents.ordres-mission' },
            { id: 'lettres-invitation', label: 'Lettres d\'invitation', icon: '📩', route: '/documents/lettres-invitation', menuId: 'documents.lettres-invitation' },
            { id: 'permissions', label: 'Permissions', icon: '🔑', route: '/documents/permissions', menuId: 'documents.permissions' },
            { id: 'conges', label: 'Congés', icon: '🏖️', route: '/documents/conges', menuId: 'documents.conges' },
        ];
        return allCategories.filter(cat => hasSubMenuAccess(cat.menuId));
    };

    // Définir les catégories d'archives
    const getArchiveCategories = () => {
        const allCategories = [
            { id: 'courriers-arrives-archives', label: 'Courriers arrivés', icon: '📥', menuId: 'archives.courriers-arrives' },
            { id: 'courriers-depart-archives', label: 'Courriers départ', icon: '📤', menuId: 'archives.courriers-depart' },
            { id: 'rapport-reunion-personnel', label: 'Rapport réunion personnel', icon: '📋', menuId: 'archives.rapport-reunion' },
            { id: 'psn', label: 'PSN', icon: '📊', menuId: 'archives.psn' },
            { id: 'pse', label: 'PSE', icon: '📈', menuId: 'archives.pse' },
            { id: 'rapport-annuelle', label: 'Rapport annuelle', icon: '📅', menuId: 'archives.rapport-annuelle' },
            { id: 'pta', label: 'PTA', icon: '📑', menuId: 'archives.pta' },
            { id: 'rapport-campagne', label: 'Rapport Campagne', icon: '📣', menuId: 'archives.rapport-campagne' },
            { id: 'autres-rapports', label: 'Autres rapports', icon: '📁', menuId: 'archives.autres-rapports' },
        ];
        return allCategories.filter(cat => hasSubMenuAccess(cat.menuId));
    };

    if (loadingMenus) {
        return (
            <header className="bg-white shadow-md sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 py-3">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-3">
                            <div className="bg-blue-600 p-2 rounded-lg">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 21h16M12 21v-8M8 21v-4M16 21v-4M12 3L3 8v3h18V8l-9-5z" />
                                </svg>
                            </div>
                            <span className="font-bold text-xl text-gray-800">Gestion Documentaire</span>
                        </div>
                        <div className="animate-pulse text-sm text-gray-500">Chargement des menus...</div>
                    </div>
                </div>
            </header>
        );
    }

    return (
        <header className="bg-white shadow-md sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-4 py-3">
                <div className="flex justify-between items-center">
                    {/* Logo et titre */}
                    <div
                        className="flex items-center space-x-3 cursor-pointer"
                        onClick={() => navigate('/dashboard')}
                    >
                        <div className="bg-blue-600 p-2 rounded-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 21h16M12 21v-8M8 21v-4M16 21v-4M12 3L3 8v3h18V8l-9-5z" />
                            </svg>
                        </div>
                        <span className="font-bold text-xl text-gray-800">Gestion Documentaire</span>
                    </div>

                    {/* Menu principal horizontal */}
                    <div className="flex items-center space-x-6">
                        {/* Dashboard - accessible à tous */}
                        {hasSubMenuAccess('dashboard') && (
                            <button
                                onClick={() => navigate('/dashboard')}
                                className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 font-medium"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                                </svg>
                                <span>Dashboard</span>
                            </button>
                        )}

                        {/* Menu Documents */}
                        {hasSubMenuAccess('documents') && (
                            <div className="relative">
                                <button
                                    ref={documentsButtonRef}
                                    onClick={() => setShowDocumentsMenu(!showDocumentsMenu)}
                                    className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 font-medium"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <span>Documents</span>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {showDocumentsMenu && (
                                    <div ref={documentsMenuRef} className="absolute left-0 mt-2 w-64 bg-white rounded-md shadow-lg py-1 z-50 border">
                                        <div className="px-4 py-2 border-b bg-gray-50">
                                            <p className="text-xs font-semibold text-gray-500 uppercase">Types de documents</p>
                                        </div>
                                        {getDocumentCategories().map((cat) => (
                                            <button
                                                key={cat.id}
                                                onClick={() => {
                                                    navigate(cat.route);
                                                    setShowDocumentsMenu(false);
                                                }}
                                                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 flex items-center gap-2"
                                            >
                                                <span>{cat.icon}</span>
                                                {cat.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Mes tâches */}
                        {hasSubMenuAccess('tasks') && (
                            <button
                                onClick={() => navigate('/tasks')}
                                className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 font-medium"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                                <span>Mes tâches</span>
                            </button>
                        )}

                        {/* Menu Archives */}
                        {hasSubMenuAccess('archives') && (
                            <div className="relative">
                                <button
                                    ref={archivesButtonRef}
                                    onClick={() => setShowArchivesMenu(!showArchivesMenu)}
                                    className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 font-medium"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                    </svg>
                                    <span>Archives</span>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {showArchivesMenu && (
                                    <div ref={archivesMenuRef} className="absolute left-0 mt-2 w-64 bg-white rounded-md shadow-lg py-1 z-50 border">
                                        <div className="px-4 py-2 border-b bg-gray-50">
                                            <p className="text-xs font-semibold text-gray-500 uppercase">Catégories d'archives</p>
                                        </div>
                                        {getArchiveCategories().map((cat) => (
                                            <button
                                                key={cat.id}
                                                onClick={() => {
                                                    navigate(`/archives/${cat.id}`);
                                                    setShowArchivesMenu(false);
                                                }}
                                                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 flex items-center gap-2"
                                            >
                                                <span>{cat.icon}</span>
                                                {cat.label}
                                            </button>
                                        ))}
                                        <hr className="my-1" />
                                        <button
                                            onClick={() => {
                                                navigate('/archives');
                                                setShowArchivesMenu(false);
                                            }}
                                            className="block w-full text-left px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 font-medium flex items-center gap-2"
                                        >
                                            <span>📂</span>
                                            Toutes les archives
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Menu Administration - visible seulement pour ADMIN */}
                        {isAdmin && hasSubMenuAccess('admin') && (
                            <div className="relative">
                                <button
                                    ref={adminButtonRef}
                                    onClick={() => setShowAdminMenu(!showAdminMenu)}
                                    className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 font-medium"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                    <span>Administration</span>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {showAdminMenu && (
                                    <div ref={adminMenuRef} className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg py-1 z-50 border">
                                        <button
                                            onClick={() => {
                                                navigate('/admin/users');
                                                setShowAdminMenu(false);
                                            }}
                                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                        >
                                            👥 Utilisateurs
                                        </button>
                                        <button
                                            onClick={() => {
                                                navigate('/admin/roles');
                                                setShowAdminMenu(false);
                                            }}
                                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                        >
                                            🔐 Rôles et permissions
                                        </button>
                                        <hr className="my-1" />
                                        <button
                                            onClick={() => {
                                                navigate('/admin/audit');
                                                setShowAdminMenu(false);
                                            }}
                                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                        >
                                            📋 Journal d'audit
                                        </button>
                                        <button
                                            onClick={() => {
                                                navigate('/admin/settings');
                                                setShowAdminMenu(false);
                                            }}
                                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                        >
                                            ⚙️ Paramètres
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Menu utilisateur */}
                        <div className="relative" ref={userButtonRef}>
                            <button
                                onClick={() => setShowUserMenu(!showUserMenu)}
                                className="focus:outline-none"
                            >
                                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition">
                                    <span className="text-white font-semibold text-sm">
                                        {getInitials()}
                                    </span>
                                </div>
                            </button>

                            {showUserMenu && (
                                <div ref={userMenuRef} className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg py-1 z-50 border">
                                    <div className="px-4 py-2 border-b">
                                        <p className="text-sm font-medium text-gray-900">{user?.prenom} {user?.nom}</p>
                                        <p className="text-xs text-gray-500">@{user?.username}</p>
                                        <p className="text-xs text-blue-600 mt-1">{userRole.replace('ROLE_', '')}</p>
                                    </div>
                                    <button
                                        onClick={() => {
                                            navigate('/profile');
                                            setShowUserMenu(false);
                                        }}
                                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    >
                                        👤 Mon profil
                                    </button>
                                    <button
                                        onClick={() => {
                                            navigate('/profile/change-password');
                                            setShowUserMenu(false);
                                        }}
                                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    >
                                        🔒 Changer mot de passe
                                    </button>
                                    <hr className="my-1" />
                                    <button
                                        onClick={handleLogout}
                                        className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                                    >
                                        🚪 Déconnexion
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}