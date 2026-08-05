// frontend/src/utils/documentUtils.ts

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const getDocumentPreview = async (file: File, pageNumber: number = 1): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('page', pageNumber.toString());

    const response = await fetch(`${API_BASE_URL}/api/preview/convert`, {
        method: 'POST',
        body: formData,
    });

    if (!response.ok) {
        throw new Error('Erreur lors de la conversion du document');
    }

    const result = await response.json();
    return result.data;
};

export const addSignatureToDocument = async (
    documentId: number,
    signatureBase64: string,
    x: number,
    y: number,
    width: number,
    height: number
): Promise<void> => {
    const formData = new FormData();
    formData.append('documentId', documentId.toString());
    formData.append('signature', signatureBase64);
    formData.append('x', x.toString());
    formData.append('y', y.toString());
    formData.append('width', width.toString());
    formData.append('height', height.toString());

    const response = await fetch(`${API_BASE_URL}/api/preview/signature`, {
        method: 'POST',
        body: formData,
    });

    if (!response.ok) {
        throw new Error('Erreur lors de l\'ajout de la signature');
    }
};

export const isDocumentSupported = (filename: string): boolean => {
    const supportedExtensions = ['pdf', 'docx', 'xlsx', 'pptx', 'png', 'jpg', 'jpeg', 'gif', 'bmp'];
    const extension = filename.split('.').pop()?.toLowerCase() || '';
    return supportedExtensions.includes(extension);
};

export const getFileType = (filename: string): string => {
    const extension = filename.split('.').pop()?.toLowerCase() || '';
    const types: Record<string, string> = {
        'pdf': 'PDF',
        'docx': 'Word',
        'xlsx': 'Excel',
        'pptx': 'PowerPoint',
        'png': 'Image',
        'jpg': 'Image',
        'jpeg': 'Image',
        'gif': 'Image',
        'bmp': 'Image'
    };
    return types[extension] || 'Document';
};