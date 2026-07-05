export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 py-4 mt-auto">
      <div className="max-w-7xl mx-auto px-4 text-center">
        <p className="text-sm text-gray-500">
          © pnlp {new Date().getFullYear()} - Tous droits réservés
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Système de Gestion Documentaire - Version 1.0.0
        </p>
      </div>
    </footer>
  );
}