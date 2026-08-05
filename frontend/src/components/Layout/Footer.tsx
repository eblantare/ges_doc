// frontend/src/components/Layout/Footer.tsx

export default function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-gradient-to-r from-gray-800 to-gray-900 border-t border-gray-700 py-4 mt-auto">
            <div className="max-w-7xl mx-auto px-4">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
                    <div className="flex items-center space-x-2">
                        <div className="bg-blue-500/20 p-1.5 rounded-lg">
                            {/* Taille du logo réduite de h-10 à h-7 */}
                            <img src="/logo_pnlp.png" alt="Logo PNLP" className="h-5 w-auto object-contain bg-white/90 rounded-lg p-1" />
                        </div>
                        <p className="text-sm text-gray-300 font-medium">
                            © pnlp {currentYear} - Tous droits réservés
                        </p>
                    </div>

                    <div className="flex items-center space-x-4">
                        <span className="text-xs text-gray-400">
                            Système de Gestion Documentaire
                        </span>
                        <span className="text-xs text-gray-500">|</span>
                        <span className="text-xs text-gray-400 font-mono bg-gray-700/50 px-2 py-0.5 rounded">
                            v1.0.0
                        </span>
                        <div className="flex items-center space-x-1.5">
                            <span className="inline-block w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                            <span className="text-xs text-gray-500">En ligne</span>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}