import { useState, useEffect } from 'react';
import { workflowService, Task } from '../../services/workflow.service';

interface TaskListProps {
  onSelectTask: (task: Task) => void;
}

export default function TaskList({ onSelectTask }: TaskListProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const data = await workflowService.getMyTasks();
      setTasks(data.tasks);
    } catch (err) {
      setError('Erreur lors du chargement des tâches');
    } finally {
      setLoading(false);
    }
  };

  const getTaskIcon = (taskName: string) => {
    if (taskName.includes('Enregistrement')) return '📝';
    if (taskName.includes('Rédaction')) return '✏️';
    if (taskName.includes('Vérification')) return '🔍';
    if (taskName.includes('Approbation')) return '✅';
    if (taskName.includes('Avis')) return '💬';
    if (taskName.includes('Validation')) return '⭐';
    if (taskName.includes('Expédition')) return '📧';
    if (taskName.includes('Archivage')) return '📁';
    return '📋';
  };

  const getTaskColor = (taskName: string) => {
    if (taskName.includes('Vérification')) return 'border-yellow-400 bg-yellow-50';
    if (taskName.includes('Approbation')) return 'border-orange-400 bg-orange-50';
    if (taskName.includes('Avis')) return 'border-blue-400 bg-blue-50';
    if (taskName.includes('Validation')) return 'border-purple-400 bg-purple-50';
    if (taskName.includes('Signature')) return 'border-green-400 bg-green-50';
    return 'border-gray-300 bg-white';
  };

  if (loading) {
    return <div className="text-center py-8">Chargement des tâches...</div>;
  }

  if (error) {
    return <div className="text-center py-8 text-red-500">{error}</div>;
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p>Aucune tâche en attente</p>
        <p className="text-sm mt-1">Vous n'avez aucune action à effectuer pour le moment.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold text-gray-800 mb-4">Mes tâches ({tasks.length})</h2>
      {tasks.map((task) => (
        <div
          key={task.id}
          onClick={() => onSelectTask(task)}
          className={`p-4 border-l-4 rounded-lg shadow-sm cursor-pointer transition hover:shadow-md ${getTaskColor(task.name)}`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-2xl">{getTaskIcon(task.name)}</span>
              <div>
                <h3 className="font-semibold text-gray-800">{task.name}</h3>
                <p className="text-sm text-gray-500">
                  Document #{task.documentId || 'N/A'} • Reçu le {new Date(task.createTime).toLocaleDateString()}
                </p>
              </div>
            </div>
            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              Traiter →
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}