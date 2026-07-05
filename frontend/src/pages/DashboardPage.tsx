import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Layout/Header';
import Footer from '../components/Layout/Footer';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading } = useAuth();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate('/login');
    }
  }, [loading, isAuthenticated, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">Chargement...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header user={user} />
      
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900">Documents</h3>
              <p className="text-3xl font-bold text-blue-600 mt-2">0</p>
              <p className="text-gray-500 mt-1">Total documents</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900">En attente</h3>
              <p className="text-3xl font-bold text-yellow-600 mt-2">0</p>
              <p className="text-gray-500 mt-1">Documents à approuver</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900">Archivés</h3>
              <p className="text-3xl font-bold text-green-600 mt-2">0</p>
              <p className="text-gray-500 mt-1">Documents archivés</p>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}