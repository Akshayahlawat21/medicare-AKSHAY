import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { useAuth, getHomePathByRole } from '../context/AuthContext';

export default function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? getHomePathByRole(user.role) : '/login';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="text-center max-w-md bg-white border border-slate-200 rounded-3xl p-10 shadow-sm">
        <p className="text-5xl font-extrabold text-brand-600">404</p>
        <h1 className="text-xl font-bold text-slate-900 mt-3">Page Not Found</h1>
        <p className="text-sm text-slate-500 mt-2">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to={home}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
        >
          <Home className="w-4 h-4" /> Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
