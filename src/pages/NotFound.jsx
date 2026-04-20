import { Link } from "react-router-dom";
import { useEffect } from "react";

export default function NotFound() {
  useEffect(() => {
    document.title = "404 Not Found | Birthdex";
    return () => { document.title = "Birthdex | SST"; };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center text-center px-4 font-['Outfit',sans-serif]">
      <p className="text-8xl mb-6 select-none">🎂</p>
      <h1 className="text-5xl font-extrabold text-gray-800 mb-3">404</h1>
      <p className="text-xl text-gray-500 mb-8">Page not found</p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-xl shadow-lg shadow-purple-200 hover:shadow-purple-300 hover:from-purple-700 hover:to-indigo-700 transition-all"
      >
        ← Back to Home
      </Link>
    </div>
  );
}
