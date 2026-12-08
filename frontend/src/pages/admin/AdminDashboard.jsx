import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { Download, AlertTriangle } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

const PIE_COLORS = ['#109677', '#0284c7', '#f59e0b', '#6366f1', '#ef4444', '#64748b'];

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => showToast(err.response?.data?.message || 'Failed to load admin overview.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleExport = async (type) => {
    try {
      const res = await api.get('/admin/export', { params: { type }, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `medicare_${type}_export.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Exported ${type} CSV.`);
    } catch {
      showToast('Export failed.', 'error');
    }
  };

  if (loading) {
    return (
      <Layout title="Admin Overview" subtitle="Live hospital performance at a glance">
        <LoadingSkeleton rows={5} />
      </Layout>
    );
  }

  const kpis = data?.kpis || {};
  const chart7Days = data?.appointmentsLast7Days || [];
  const deptStats = (data?.departmentStats || []).filter((d) => d.value > 0);
  const latestAppointments = data?.latestAppointments || [];
  const lowStock = data?.lowStockMedicines || [];
  const recentUsers = data?.recentRegistrations || [];

  return (
    <Layout
      title="Admin Overview"
      subtitle="Live hospital performance, revenue, and operational metrics"
      actions={
        <div className="flex gap-2">
          <button
            onClick={() => handleExport('appointments')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Export Appointments CSV
          </button>
          <button
            onClick={() => handleExport('patients')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Patients CSV
          </button>
        </div>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Patients</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{kpis.total_patients ?? 0}</p>
          <p className="text-xs text-emerald-600 font-medium mt-1">registered in system</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Doctors</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{kpis.active_doctors ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">{kpis.total_doctors ?? 0} total profiles</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Appointments</p>
          <p className="text-3xl font-extrabold text-brand-600 mt-1">{kpis.total_appointments ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">today: {kpis.today_appointments ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Revenue</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">
            ₹{Number(kpis.total_revenue || 0).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-1">consultations + pharmacy</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Appointments — Last 7 Days</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart7Days}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Appointments" fill="#109677" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Appointments by Department</h2>
          {deptStats.length === 0 ? (
            <p className="text-sm text-slate-500">No department appointment data yet.</p>
          ) : (
            <div className="h-64 flex items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deptStats}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {deptStats.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex flex-wrap gap-3 mt-2 justify-center">
            {deptStats.map((d, idx) => (
              <span key={d.name} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                {d.name} ({d.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Latest Appointments */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Latest Appointments</h2>
          <Link to="/admin/records" className="text-xs font-semibold text-brand-600 hover:underline">
            View all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3">Patient</th>
                <th className="px-6 py-3">Doctor</th>
                <th className="px-6 py-3">Date & Slot</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {latestAppointments.map((a) => (
                <tr key={a.id}>
                  <td className="px-6 py-3 font-semibold text-slate-900">{a.patient_name}</td>
                  <td className="px-6 py-3 text-slate-700">
                    {a.doctor_name} <span className="text-xs text-slate-400">({a.specialization})</span>
                  </td>
                  <td className="px-6 py-3 text-slate-600">
                    {a.appointment_date} · {a.slot_time}
                  </td>
                  <td className="px-6 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Low Stock + Recent Registrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Low-Stock & Expired Medicines
          </h2>
          {lowStock.length === 0 ? (
            <p className="text-sm text-slate-500">No pharmacy alerts.</p>
          ) : (
            <div className="space-y-2.5">
              {lowStock.map((m) => (
                <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{m.name}</p>
                    <p className="text-xs text-slate-500">Expiry: {m.expiry_date}</p>
                  </div>
                  {m.is_expired ? (
                    <StatusBadge status="EXPIRED" />
                  ) : m.stock === 0 ? (
                    <StatusBadge status="OUT_OF_STOCK" />
                  ) : (
                    <StatusBadge status="LOW_STOCK" label={`${m.stock} left`} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-3">Recent Registrations</h2>
          <div className="space-y-2.5">
            {recentUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </div>
                <StatusBadge status={u.role} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
