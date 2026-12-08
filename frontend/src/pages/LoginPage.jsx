import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Stethoscope, Shield, Pill, ArrowRight, Lock, Mail } from 'lucide-react';
import { useAuth, getHomePathByRole } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ROLES = [
  { id: 'PATIENT', label: 'Patient', desc: 'Book doctors, view Rx, order medicines & labs', icon: User, demoEmail: 'priya@medicare.in', demoPass: 'patient123' },
  { id: 'DOCTOR', label: 'Doctor', desc: "Manage today's queue & write prescriptions", icon: Stethoscope, demoEmail: 'dr.rao@medicare.in', demoPass: 'doctor123' },
  { id: 'ADMIN', label: 'Admin', desc: 'Hospital analytics, staff & operations', icon: Shield, demoEmail: 'admin@medicare.in', demoPass: 'admin123' },
  { id: 'PHARMACIST', label: 'Pharmacist', desc: 'Medicine stock, expiry alerts & order fulfilment', icon: Pill, demoEmail: 'pharma@medicare.in', demoPass: 'pharma123' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('PATIENT');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRoleSelect = (roleObj) => {
    setSelectedRole(roleObj.id);
    setError('');
  };

  const fillDemo = (roleObj) => {
    setSelectedRole(roleObj.id);
    setEmail(roleObj.demoEmail);
    setPassword(roleObj.demoPass);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`);
      navigate(getHomePathByRole(user.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeRoleObj = ROLES.find((r) => r.id === selectedRole);

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-5xl w-full bg-white rounded-3xl shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-slate-200">
        {/* Left Role Selection Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-brand-800 to-brand-900 text-white p-7 sm:p-9 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center font-bold text-xl">
                +
              </div>
              <span className="text-xl font-bold tracking-tight">MediCare</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
              Your health, organised.
            </h2>
            <p className="text-brand-100/80 text-sm mt-2">
              Appointments, digital prescriptions, lab reports, and pharmacy stock in one connected platform.
            </p>

            <div className="mt-7 space-y-2.5">
              <p className="text-xs uppercase tracking-wider text-brand-200/80 font-semibold mb-2">
                Select Portal Role
              </p>
              {ROLES.map((r) => {
                const Icon = r.icon;
                const active = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleSelect(r)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition ${
                      active
                        ? 'bg-white text-slate-900 border-white shadow-md'
                        : 'bg-brand-800/50 text-white border-brand-700/60 hover:bg-brand-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active ? 'bg-brand-50 text-brand-600' : 'bg-brand-700/60 text-brand-100'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">{r.label}</p>
                        <p className={`text-xs truncate ${active ? 'text-slate-500' : 'text-brand-200/75'}`}>
                          {r.desc}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className={`w-4 h-4 shrink-0 ${active ? 'text-brand-600' : 'text-brand-200/60'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-brand-200/70 mt-6">
            Role-based access enforced on every API with JWT & PostgreSQL.
          </p>
        </div>

        {/* Right Login Form */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
            <p className="text-sm text-slate-500 mt-1">
              Sign in to continue to MediCare as <span className="font-semibold text-brand-700">{activeRoleObj?.label}</span>
            </p>

            {error && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@medicare.in"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => showToast('Please contact hospital admin to reset your password.', 'info')}
                    className="text-xs font-medium text-brand-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Selected Role</label>
                <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700">
                  {activeRoleObj?.label} Portal
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In'} <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="text-center text-sm text-slate-600 mt-5">
              New patient?{' '}
              <Link to="/register" className="font-semibold text-brand-600 hover:underline">
                Create an account
              </Link>
            </p>

            {/* Demo accounts quick-fill */}
            <div className="mt-7 p-4 rounded-2xl bg-brand-50 border border-brand-200">
              <p className="text-xs font-semibold text-brand-800 mb-2">
                Demo accounts (click to quick-fill):
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => fillDemo(r)}
                    className="text-left px-3 py-2 rounded-xl bg-white hover:bg-brand-100/60 border border-brand-200/80 transition"
                  >
                    <p className="text-xs font-bold text-slate-800">{r.label}</p>
                    <p className="text-[11px] text-slate-500 truncate">{r.demoEmail}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
