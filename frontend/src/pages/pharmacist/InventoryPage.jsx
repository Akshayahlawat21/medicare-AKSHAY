import { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, X, Pill } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function InventoryPage() {
  const { showToast } = useToast();
  const [medicines, setMedicines] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: 'Analgesic',
    description: '',
    price: '',
    stock: '',
    expiry_date: '',
  });

  const loadMedicines = async (p = page) => {
    setLoading(true);
    try {
      const res = await api.get('/medicines', { params: { search, filter, page: p, limit: 10 } });
      setMedicines(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load medicines.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedicines(page);
  }, [filter, page]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', category: 'Analgesic', description: '', price: '', stock: '', expiry_date: '' });
    setModalOpen(true);
  };

  const openEdit = (med) => {
    setEditing(med);
    setForm({
      name: med.name,
      category: med.category,
      description: med.description || '',
      price: med.price,
      stock: med.stock,
      expiry_date: med.expiry_date,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
      };
      if (editing) {
        await api.put(`/medicines/${editing.id}`, payload);
        showToast('Medicine updated.');
      } else {
        await api.post('/medicines', payload);
        showToast('Medicine added to catalog.');
      }
      setModalOpen(false);
      loadMedicines(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed.', 'error');
    }
  };

  const handleDeactivate = async (id) => {
    try {
      await api.delete(`/medicines/${id}`);
      showToast('Medicine deactivated.');
      loadMedicines(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed.', 'error');
    }
  };

  return (
    <Layout
      title="Medicine Stock & Master"
      subtitle="Manage pharmacy inventory, stock levels, and expiry dates"
      actions={
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Medicine
        </button>
      }
    >
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'All', val: '' },
            { label: 'Low Stock (< 10)', val: 'low_stock' },
            { label: 'Out of Stock', val: 'out_of_stock' },
            { label: 'Expired', val: 'expired' },
          ].map((f) => (
            <button
              key={f.label}
              onClick={() => {
                setFilter(f.val);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                filter === f.val ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadMedicines(1);
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or category..."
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
      ) : medicines.length === 0 ? (
        <EmptyState icon={Pill} title="No medicines found" description="Add a medicine or adjust your filter." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Medicine</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3">Expiry</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicines.map((m) => (
                  <tr key={m.id}>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{m.name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{m.category}</td>
                    <td className="px-5 py-3.5 font-medium">₹{Number(m.price)}</td>
                    <td className="px-5 py-3.5 font-bold">{m.stock}</td>
                    <td className="px-5 py-3.5 text-slate-600">{m.expiry_date}</td>
                    <td className="px-5 py-3.5">
                      {m.is_expired ? (
                        <StatusBadge status="EXPIRED" />
                      ) : m.is_out_of_stock ? (
                        <StatusBadge status="OUT_OF_STOCK" />
                      ) : m.is_low_stock ? (
                        <StatusBadge status="LOW_STOCK" />
                      ) : (
                        <StatusBadge status="IN_STOCK" />
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => openEdit(m)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeactivate(m.id)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{editing ? 'Edit Medicine' : 'Add Medicine'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
                <input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Expiry Date *</label>
                <input
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Price (₹) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Stock Qty *</label>
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
              <textarea
                rows="2"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border text-sm">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                Save Medicine
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
