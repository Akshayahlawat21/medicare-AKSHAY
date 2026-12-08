import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Pill, ShoppingBag } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function PharmacistDashboard() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/pharmacy/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => showToast(err.response?.data?.message || 'Failed to load dashboard.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Layout title="Pharmacy Dashboard" subtitle="Stock levels, expiry alerts, and pending orders">
        <LoadingSkeleton rows={4} />
      </Layout>
    );
  }

  const kpis = data?.kpis || {};
  const alerts = data?.alerts || [];

  return (
    <Layout
      title="Pharmacy Dashboard"
      subtitle="Real-time medicine stock, low-stock alerts, and order fulfilment"
      actions={
        <div className="flex gap-2">
          <Link to="/pharmacy/inventory" className="px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
            Manage Stock
          </Link>
          <Link to="/pharmacy/orders" className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold">
            View Orders
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Active Medicines</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{kpis.total_medicines ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-amber-600 uppercase">Low Stock (&lt; 10)</p>
          <p className="text-3xl font-extrabold text-amber-600 mt-1">{kpis.low_stock_count ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-rose-600 uppercase">Out of Stock / Expired</p>
          <p className="text-3xl font-extrabold text-rose-600 mt-1">
            {(kpis.out_of_stock_count ?? 0) + (kpis.expired_count ?? 0)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-brand-600 uppercase">Pending Orders</p>
          <p className="text-3xl font-extrabold text-brand-600 mt-1">{kpis.pending_orders ?? 0}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Low-Stock & Expiry Alerts
          </h2>
          <Link to="/pharmacy/inventory" className="text-xs font-semibold text-brand-600 hover:underline">
            Open Full Inventory →
          </Link>
        </div>
        {alerts.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">All medicines are sufficiently stocked and valid.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3">Medicine</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Stock</th>
                  <th className="px-6 py-3">Expiry</th>
                  <th className="px-6 py-3">Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.map((m) => {
                  const today = new Date().toISOString().slice(0, 10);
                  const expired = m.expiry_date < today;
                  return (
                    <tr key={m.id}>
                      <td className="px-6 py-3.5 font-semibold text-slate-900">{m.name}</td>
                      <td className="px-6 py-3.5 text-slate-600">{m.category}</td>
                      <td className="px-6 py-3.5 font-bold">{m.stock}</td>
                      <td className="px-6 py-3.5 text-slate-600">{m.expiry_date}</td>
                      <td className="px-6 py-3.5">
                        {expired ? (
                          <StatusBadge status="EXPIRED" />
                        ) : m.stock === 0 ? (
                          <StatusBadge status="OUT_OF_STOCK" />
                        ) : (
                          <StatusBadge status="LOW_STOCK" />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
