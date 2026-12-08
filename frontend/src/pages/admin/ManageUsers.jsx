import { useEffect, useState } from 'react';
import { UserPlus, Search, X, ShieldCheck, Ban } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function ManageUsers() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'DOCTOR',
    specialization: 'Cardiologist',
    qualifications: 'MBBS, MD',
    experience_years: 5,
    consultation_fee: 700,
    bio: '',
  });

  const loadUsers = async (p = page) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users', { params: { role: roleFilter, search, page: p, limit: 10 } });
      setUsers(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers(page);
  }, [roleFilter, page]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', form);
      showToast(`${form.role} account created!`);
      setModalOpen(false);
      loadUsers(1);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create user.', 'error');
    }
  };

  const toggleActive = async (u) => {
    try {
      const nextActive = !u.is_active;
      await api.put(`/admin/users/${u.id}`, {
        is_active: nextActive,
        ...(u.role === 'DOCTOR' ? { is_available: nextActive } : {}),
      });
      showToast(`${u.name} ${nextActive ? 'activated' : 'deactivated'}.`);
      loadUsers(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update status.', 'error');
    }
  };

  return (
    <Layout
      title="Manage Doctors, Patients & Staff"
      subtitle="Add doctors or pharmacists, search users, and activate/deactivate accounts"
      actions={
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
        >
          <UserPlus className="w-4 h-4" /> Add Staff / User
        </button>
      }
    >
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'DOCTOR', 'PATIENT', 'PHARMACIST', 'ADMIN'].map((r) => (
            <button
              key={r}
              onClick={() => {
                setRoleFilter(r);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                roleFilter === r ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadUsers(1);
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, specialty..."
              className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Details</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email} · {u.phone}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={u.role} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {u.role === 'DOCTOR'
                        ? `${u.specialization} · ₹${u.consultation_fee} · ${u.experience_years} yrs`
                        : u.role === 'PATIENT'
                        ? `${u.age || '—'} yrs · ${u.gender || '—'} · ${u.blood_group || '—'}`
                        : 'Hospital Staff'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={u.is_active ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {u.role !== 'ADMIN' && (
                        <button
                          onClick={() => toggleActive(u)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                            u.is_active
                              ? 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                              : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {u.is_active ? <><Ban className="w-3.5 h-3.5" /> Deactivate</> : <><ShieldCheck className="w-3.5 h-3.5" /> Activate</>}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 pb-4">
            <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Provision New Account</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Role *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="DOCTOR">DOCTOR</option>
                  <option value="PHARMACIST">PHARMACIST</option>
                  <option value="PATIENT">PATIENT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">10-Digit Phone *</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password (min 6 chars) *</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                required
              />
            </div>

            {form.role === 'DOCTOR' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Specialization *</label>
                    <input
                      value={form.specialization}
                      onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Qualifications *</label>
                    <input
                      value={form.qualifications}
                      onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Experience (yrs)</label>
                    <input
                      type="number"
                      min="0"
                      value={form.experience_years}
                      onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Consultation Fee (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={form.consultation_fee}
                      onChange={(e) => setForm({ ...form, consultation_fee: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border text-sm">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
