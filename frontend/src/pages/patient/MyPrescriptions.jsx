import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Printer, ShoppingCart, Search, X } from 'lucide-react';
import Layout from '../../components/Layout';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export default function MyPrescriptions() {
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [list, setList] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedRx, setSelectedRx] = useState(null);

  const loadPrescriptions = async (p = page) => {
    setLoading(true);
    try {
      const res = await api.get('/prescriptions', { params: { search, page: p, limit: 8 } });
      setList(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load prescriptions.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrescriptions(page);
  }, [page]);

  const openDetails = async (id) => {
    try {
      const res = await api.get(`/prescriptions/${id}`);
      setSelectedRx(res.data.prescription);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load prescription.', 'error');
    }
  };

  const handleOrderFromRx = (rx) => {
    const today = new Date().toISOString().slice(0, 10);
    let added = 0;
    for (const item of rx.items || []) {
      const exp = String(item.expiry_date || '').slice(0, 10);
      if (item.stock > 0 && exp >= today) {
        addItem(
          {
            id: item.medicine_id,
            name: item.medicine_name,
            price: item.price,
            stock: item.stock,
            expiry_date: exp,
          },
          Math.min(item.quantity || 1, item.stock),
          rx.id
        );
        added++;
      }
    }
    if (added === 0) {
      showToast('No in-stock medicines available in this prescription.', 'error');
      return;
    }
    showToast(`Added ${added} medicine(s) to pharmacy cart.`);
    navigate('/patient/pharmacy');
  };

  return (
    <Layout title="My Prescriptions" subtitle="Digital prescriptions linked to your appointments">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between no-print">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadPrescriptions(1);
          }}
          className="flex gap-2 w-full sm:w-auto"
        >
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search doctor, specialization, notes..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-brand-500"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No prescriptions yet"
          description="Prescriptions written by your doctor after visits will appear here."
        />
      ) : (
        <div className="space-y-4">
          {list.map((rx) => (
            <div
              key={rx.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-xs font-bold">
                    #RX-{rx.id}
                  </span>
                  <span className="text-xs text-slate-500">{rx.appointment_date} · {rx.slot_time}</span>
                </div>
                <h3 className="font-bold text-slate-900 mt-1.5">
                  {rx.doctor_name} <span className="font-normal text-slate-500">({rx.specialization})</span>
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {rx.item_count} medicine(s) · Reason: {rx.reason}
                </p>
              </div>
              <button
                onClick={() => openDetails(rx.id)}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shrink-0"
              >
                View & Order Medicines
              </button>
            </div>
          ))}
          <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
        </div>
      )}

      {/* Printable Prescription Modal */}
      {selectedRx && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-bold text-brand-600 uppercase">+ MediCare Digital Prescription</p>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  {selectedRx.doctor_name}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedRx.qualifications} ({selectedRx.specialization})
                </p>
              </div>
              <button
                onClick={() => setSelectedRx(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 no-print"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl text-xs">
              <div>
                <span className="text-slate-500 block">Patient</span>
                <span className="font-semibold text-slate-900">{selectedRx.patient_name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Age / Gender</span>
                <span className="font-semibold text-slate-900">
                  {selectedRx.patient_age || '—'} / {selectedRx.patient_gender || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Visit Date</span>
                <span className="font-semibold text-slate-900">{selectedRx.appointment_date}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Rx ID</span>
                <span className="font-semibold text-slate-900">#RX-{selectedRx.id}</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2">Medicine</th>
                    <th className="px-3 py-2">Dose</th>
                    <th className="px-3 py-2">Frequency</th>
                    <th className="px-3 py-2">Duration</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedRx.items?.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{item.medicine_name}</td>
                      <td className="px-3 py-2.5 text-slate-600">{item.dose}</td>
                      <td className="px-3 py-2.5 text-slate-600">{item.frequency}</td>
                      <td className="px-3 py-2.5 text-slate-600">{item.duration}</td>
                      <td className="px-3 py-2.5 text-right font-medium">{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedRx.notes && (
              <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 text-xs text-brand-900">
                <span className="font-bold">Doctor Advice:</span> {selectedRx.notes}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 no-print">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="w-4 h-4" /> Print / Save PDF
              </button>
              <button
                onClick={() => handleOrderFromRx(selectedRx)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
              >
                <ShoppingCart className="w-4 h-4" /> Order Medicines
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
