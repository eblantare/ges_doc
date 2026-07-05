import api from './api';

export interface Task {
    id: string;
    name: string;
    assignee: string;
    createTime: string;
    processInstanceId: string;
    processDefinitionId: string;
    taskDefinitionKey: string;
    documentId?: number;
    documentTitle?: string;
}

export interface TaskListResponse {
    count: number;
    tasks: Task[];
}

export const workflowService = {
    // Récupérer les tâches de l'utilisateur connecté
    async getMyTasks(): Promise<TaskListResponse> {
        const response = await api.get<TaskListResponse>('/workflow/tasks');
        return response.data;
    },

    // Récupérer les détails d'une tâche
    async getTaskDetails(taskId: string): Promise<Task> {
        const response = await api.get<Task>(`/workflow/tasks/${taskId}`);
        return response.data;
    },

    // Action du Chef de bureau
    async chefBureauAction(taskId: string, conforme: boolean, observations: string): Promise<void> {
        await api.post(`/workflow/actions/chef-bureau/${taskId}`, { conforme, observations });
    },

    // Action du Chef de service
    async chefServiceAction(taskId: string, approuve: boolean, commentaire: string): Promise<void> {
        await api.post(`/workflow/actions/chef-service/${taskId}`, { approuve, commentaire });
    },

    // Action du Directeur
    async directeurAction(taskId: string, valider: boolean, signature: string, cachet: string, commentaire: string): Promise<void> {
        await api.post(`/workflow/actions/directeur/${taskId}`, { valider, signature, cachet, commentaire });
    },

    // Action du DG
    async dgAction(taskId: string, approuve: boolean, signature: string, cachetFinal: string, remarques: string): Promise<void> {
        await api.post(`/workflow/actions/dg/${taskId}`, { approuve, signature, cachetFinal, remarques });
    },

    // Archivage
    async archiver(taskId: string, reference: string): Promise<void> {
        await api.post(`/workflow/actions/archiver/${taskId}`, { reference });
    },
};