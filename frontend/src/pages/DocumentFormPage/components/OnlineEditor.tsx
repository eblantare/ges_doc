// components/OnlineEditor.tsx
import { useState } from 'react';

interface OnlineEditorProps {
    content: string;
    onChange: (content: string) => void;
}

export const OnlineEditor = ({ content, onChange }: OnlineEditorProps) => {
    const [isPreview, setIsPreview] = useState(false);

    const insertTag = (openTag: string, closeTag?: string) => {
        const textarea = document.getElementById('htmlContent') as HTMLTextAreaElement;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = content.substring(start, end);
        const closingTag = closeTag || openTag.replace('<', '</');
        const newText = content.substring(0, start) + openTag + selectedText + closingTag + content.substring(end);
        onChange(newText);

        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + openTag.length, end + openTag.length);
        }, 0);
    };

    return (
        <div className="border border-gray-300 rounded-lg overflow-hidden">
            <div className="bg-gray-100 px-4 py-2 border-b flex flex-wrap gap-2 items-center">
                <div className="flex gap-1">
                    <button type="button" onClick={() => insertTag('<h1>', '</h1>')} className="px-2 py-1 bg-white rounded text-sm font-bold">H1</button>
                    <button type="button" onClick={() => insertTag('<h2>', '</h2>')} className="px-2 py-1 bg-white rounded text-sm font-bold">H2</button>
                    <button type="button" onClick={() => insertTag('<strong>', '</strong>')} className="px-2 py-1 bg-white rounded text-sm font-bold">B</button>
                    <button type="button" onClick={() => insertTag('<em>', '</em>')} className="px-2 py-1 bg-white rounded text-sm italic">I</button>
                    <button type="button" onClick={() => insertTag('<p>', '</p>')} className="px-2 py-1 bg-white rounded text-sm">P</button>
                </div>
                <div className="flex-1"></div>
                <button
                    type="button"
                    onClick={() => setIsPreview(!isPreview)}
                    className={`px-3 py-1 text-sm rounded ${isPreview ? 'bg-blue-600 text-white' : 'bg-white'}`}
                >
                    {isPreview ? 'Éditer' : 'Aperçu'}
                </button>
            </div>

            {isPreview ? (
                <div className="p-4 min-h-[400px] bg-white" dangerouslySetInnerHTML={{ __html: content || '<p class="text-gray-400">Aucun contenu</p>' }} />
            ) : (
                <textarea
                    id="htmlContent"
                    value={content}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full p-4 font-mono text-sm min-h-[400px] focus:outline-none"
                    placeholder="<h1>Mon document</h1><p>Commencez à rédiger...</p>"
                />
            )}
        </div>
    );
};