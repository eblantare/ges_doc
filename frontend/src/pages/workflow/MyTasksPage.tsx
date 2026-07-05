import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import Header from '../../components/Layout/Header';
import Footer from '../../components/Layout/Footer';
import TaskList from '../../components/workflow/TaskList';
import DirectorActions from '../../components/workflow/DirectorActions';
import { Task } from '../../services/workflow.service';

export default function MyTasksPage() {
    const { user } = useAuth();  // Supprimer isAuthenticated non utilisé
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [view, setView] = useState<'list' | 'action'>('list');

    const handleSelectTask = (task: Task) => {
        setSelectedTask(task);
        setView('action');
    };

    const handleComplete = () => {
        setSelectedTask(null);
        setView('list');
    };

    const handleCancel = () => {
        setSelectedTask(null);
        setView('list');
    };

    if (!user) return null;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header user={user} />

            <main className="flex-1 max-w-7xl mx-auto px-4 py-6 w-full">
                {view === 'list' && (
                    <>
                        <div className="mb-6">
                            <h1 className="text-2xl font-bold text-gray-900">Mes tâches</h1>
                            <p className="text-gray-500">Gérez les documents en attente de votre action</p>
                        </div>
                        <TaskList onSelectTask={handleSelectTask} />
                    </>
                )}

                {view === 'action' && selectedTask && (
                    <>
                        <button
                            onClick={() => setView('list')}
                            className="mb-4 text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                            <span>Retour à la liste</span>
                        </button>

                        {user.roles?.includes('ROLE_DIRECTEUR') && (
                            <DirectorActions
                                taskId={selectedTask.id}
                                documentId={selectedTask.documentId || 0}
                                documentTitle={selectedTask.documentTitle}
                                onComplete={handleComplete}
                                onCancel={handleCancel}
                            />
                        )}
                    </>
                )}
            </main>

            <Footer />
        </div>
    );
}