// frontend/src/App.tsx

import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import authService from './services/auth.service';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import UsersList from './pages/admin/UsersList';
import UserForm from './pages/admin/UserForm';
import RolesList from './pages/admin/RolesList';
import MyTasksPage from './pages/workflow/MyTasksPage';
import DocumentsPage from './pages/DocumentsPage';
import DocumentFormPage from "./pages/DocumentFormPage/DocumentFormPage";
import DocumentDetailPage from "./pages/DocumentDetailPage";
import ArchivesPage from './pages/ArchivesPage';
import CouriersArrivesPage from './pages/CouriersArrivesPage';
import CouriersDepartPage from './pages/CouriersDepartPage';
import TdrPage from './pages/TdrPage';
import AutresDocumentsPage from './pages/AutresDocumentsPage';
import OrdresMissionPage from './pages/OrdresMissionPage';
import LettresInvitationPage from './pages/LettresInvitationPage';
import PermissionsPage from './pages/PermissionsPage';
import CongesPage from './pages/CongesPage';
import DemandePermissionPage from './pages/permissions/DemandePermissionPage';
// 🔥 Importer les pages de congés
import DemandeCongePage from '@pages/conges/DemandeCongePage';
import DetailCongePage from '@pages/conges/DetailCongePage';

// 🔥 Importer le nouveau formulaire Ordre de mission
import OrdreMissionForm from './pages/OrdresMission/OrdreMissionForm';

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
    const isAuth = authService.isAuthenticated();
    console.log('PrivateRoute - isAuthenticated:', isAuth);
    return isAuth ? <>{children}</> : <Navigate to="/login" />;
};

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
    const user = authService.getCurrentUser();
    const isAdmin = user?.roles?.includes('ROLE_ADMIN') ?? false;
    console.log('AdminRoute - isAdmin:', isAdmin);
    return isAdmin ? <>{children}</> : <Navigate to="/dashboard" />;
};

function App() {
    console.log('App - isAuthenticated:', authService.isAuthenticated());
    console.log('App - currentUser:', authService.getCurrentUser());

    return (
        <>
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 5000,
                    style: {
                        background: '#363636',
                        color: '#fff',
                    },
                    success: {
                        duration: 3000,
                        style: {
                            background: '#22c55e',
                            color: '#fff',
                        },
                    },
                    error: {
                        duration: 5000,
                        style: {
                            background: '#ef4444',
                            color: '#fff',
                        },
                    },
                }}
            />

            <Routes>
                {/* Routes publiques */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                {/* Routes protégées */}
                <Route path="/dashboard" element={
                    <PrivateRoute>
                        <DashboardPage />
                    </PrivateRoute>
                } />

                {/* Routes Admin */}
                <Route path="/admin/users" element={
                    <PrivateRoute>
                        <AdminRoute>
                            <UsersList />
                        </AdminRoute>
                    </PrivateRoute>
                } />
                <Route path="/admin/users/new" element={
                    <PrivateRoute>
                        <AdminRoute>
                            <UserForm />
                        </AdminRoute>
                    </PrivateRoute>
                } />
                <Route path="/admin/users/:id" element={
                    <PrivateRoute>
                        <AdminRoute>
                            <UserForm />
                        </AdminRoute>
                    </PrivateRoute>
                } />
                <Route path="/admin/users/:id/edit" element={
                    <PrivateRoute>
                        <AdminRoute>
                            <UserForm />
                        </AdminRoute>
                    </PrivateRoute>
                } />
                <Route path="/admin/roles" element={
                    <PrivateRoute>
                        <AdminRoute>
                            <RolesList />
                        </AdminRoute>
                    </PrivateRoute>
                } />

                {/* Routes Workflow */}
                <Route path="/tasks" element={
                    <PrivateRoute>
                        <MyTasksPage />
                    </PrivateRoute>
                } />

                {/* Routes Documents */}
                <Route path="/documents" element={
                    <PrivateRoute>
                        <DocumentsPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/couriers-depart" element={
                    <PrivateRoute>
                        <CouriersDepartPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/couriers-arrives" element={
                    <PrivateRoute>
                        <CouriersArrivesPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/tdr" element={
                    <PrivateRoute>
                        <TdrPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/nouveau" element={
                    <PrivateRoute>
                        <DocumentFormPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/:id" element={
                    <PrivateRoute>
                        <DocumentDetailPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/:id/modifier" element={
                    <PrivateRoute>
                        <DocumentFormPage />
                    </PrivateRoute>
                } />

                {/* Routes Archives */}
                <Route path="/archives" element={
                    <PrivateRoute>
                        <ArchivesPage />
                    </PrivateRoute>
                } />
                <Route path="/archives/:categoryId" element={
                    <PrivateRoute>
                        <ArchivesPage />
                    </PrivateRoute>
                } />

                {/* Routes Autres documents */}
                <Route path="/documents/autres" element={
                    <PrivateRoute>
                        <AutresDocumentsPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/ordres-mission" element={
                    <PrivateRoute>
                        <OrdresMissionPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/lettres-invitation" element={
                    <PrivateRoute>
                        <LettresInvitationPage />
                    </PrivateRoute>
                } />

                {/* 🔥 ROUTES ORDRES DE MISSION AJOUTÉES */}
                <Route path="/ordres-mission/nouveau" element={
                    <PrivateRoute>
                        <OrdreMissionForm />
                    </PrivateRoute>
                } />
                <Route path="/ordres-mission/modifier/:id" element={
                    <PrivateRoute>
                        <OrdreMissionForm />
                    </PrivateRoute>
                } />

                {/* Routes Permissions */}
                <Route path="/documents/permissions" element={
                    <PrivateRoute>
                        <PermissionsPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/permissions/demande" element={
                    <PrivateRoute>
                        <DemandePermissionPage />
                    </PrivateRoute>
                } />
                <Route path="/documents/permissions/:id" element={
                    <PrivateRoute>
                        <PermissionsPage />
                    </PrivateRoute>
                } />

                {/* 🔥 Routes Congés */}
                <Route path="/documents/conges" element={
                    <PrivateRoute>
                        <CongesPage />
                    </PrivateRoute>
                } />

                {/* Route pour la création/modification d'une demande de congé */}
                <Route path="/documents/conges/demande" element={
                    <PrivateRoute>
                        <DemandeCongePage />
                    </PrivateRoute>
                } />

                {/* Route pour le détail d'une demande de congé */}
                <Route path="/documents/conges/:id" element={
                    <PrivateRoute>
                        <DetailCongePage />
                    </PrivateRoute>
                } />

                {/* Redirections */}
                <Route path="/" element={<Navigate to="/dashboard" />} />
                <Route path="*" element={<Navigate to="/dashboard" />} />
            </Routes>
        </>
    );
}

export default App;