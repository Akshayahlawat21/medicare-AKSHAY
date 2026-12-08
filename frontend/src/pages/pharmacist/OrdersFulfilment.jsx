import { useEffect, useState } from 'react';
import { ShoppingBag, Search, CheckCircle2, XCircle } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function OrdersFulfilment() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadOrders = async (p = page) => {
    setLoading(true);
    try {
      const res = await api.get('/orders', { params: { status: statusFilter, search, page: p, limit: 10 } });
      setOrders(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load orders.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(page);
  }, [statusFilter, page]);

  const updateOrderStatus = async (id, status) => {
    try {
      await api.patch(`/orders/${id}/status`, { status });
      showToast(`Order #${id} marked as ${status}.`);
      loadOrders(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update order.', 'error');
    }
  };

  return (
    <Layout title="Pharmacy Order Fulfilment" subtitle="Review patient medicine orders and mark deliveries">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex gap-2">
          {['ALL', 'PENDING', 'DELIVERED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                statusFilter === st ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadOrders(1);
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient or order #..."
              className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No pharmacy orders found" description="Patient orders appear here when submitted." />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord.id} className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <span className="font-bold text-slate-900">Order #{ord.id}</span>
                  <span className="text-sm font-medium text-slate-700 ml-3">{ord.patient_name}</span>
                  <span className="text-xs text-slate-500 ml-2">({ord.patient_phone})</span>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={ord.status} />
                  <span className="font-bold text-brand-700">₹{Number(ord.total_amount).toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {ord.items.map((it, idx) => (
                    <span key={idx} className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700">
                      {it.medicine_name} × {it.qty}
                    </span>
                  ))}
                </div>
                {ord.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateOrderStatus(ord.id, 'DELIVERED')}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Delivered
                    </button>
                    <button
                      onClick={() => updateOrderStatus(ord.id, 'CANCELLED')}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel & Restock
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
        </div>
      )}
    </Layout>
  );
}
