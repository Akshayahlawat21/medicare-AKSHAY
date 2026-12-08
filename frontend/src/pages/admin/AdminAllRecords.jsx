import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function AdminAllRecords() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('appointments'); // appointments | prescriptions | labs
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadData = async (p = page) => {
    setLoading(true);
    try {
      const endpoint =
        tab === 'appointments' ? '/appointments' : tab === 'prescriptions' ? '/prescriptions' : '/lab-bookings';
      const res = await api.get(endpoint, { params: { search, page: p, limit: 10 } });
      setRows(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page);
  }, [tab, page]);

  const advanceLab = async (id, status) => {
    try {
      await api.patch(`/lab-bookings/${id}/status`, { status });
      showToast(`Lab booking updated to ${status}.`);
      loadData(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    }
  };

  return (
    <Layout title="Hospital Records & Lab Desk" subtitle="Search across all appointments, prescriptions, and lab test workflows">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex gap-2">
          {[
            { id: 'appointments', label: 'Appointments' },
            { id: 'prescriptions', label: 'Prescriptions' },
            { id: 'labs', label: 'Lab Bookings' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setPage(1);
              }}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold ${
                tab === t.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadData(1);
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, doctor, test..."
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
            {tab === 'appointments' && (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Date & Slot</th>
                    <th className="px-5 py-3">Patient</th>
                    <th className="px-5 py-3">Doctor</th>
                    <th className="px-5 py-3">Reason</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((a) => (
                    <tr key={a.id}>
                      <td className="px-5 py-3.5">{a.appointment_date} · {a.slot_time}</td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{a.patient_name}</td>
                      <td className="px-5 py-3.5">{a.doctor_name} ({a.specialization})</td>
                      <td className="px-5 py-3.5 text-slate-600">{a.reason}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'prescriptions' && (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Rx ID</th>
                    <th className="px-5 py-3">Patient</th>
                    <th className="px-5 py-3">Doctor</th>
                    <th className="px-5 py-3">Visit Date</th>
                    <th className="px-5 py-3">Items</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((rx) => (
                    <tr key={rx.id}>
                      <td className="px-5 py-3.5 font-bold text-brand-700">#RX-{rx.id}</td>
                      <td className="px-5 py-3.5 font-semibold">{rx.patient_name}</td>
                      <td className="px-5 py-3.5">{rx.doctor_name}</td>
                      <td className="px-5 py-3.5">{rx.appointment_date}</td>
                      <td className="px-5 py-3.5">{rx.item_count} medicines</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'labs' && (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Patient</th>
                    <th className="px-5 py-3">Test</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Workflow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((b) => (
                    <tr key={b.id}>
                      <td className="px-5 py-3.5 font-semibold">{b.patient_name}</td>
                      <td className="px-5 py-3.5">{b.test_name}</td>
                      <td className="px-5 py-3.5">{b.booking_date}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={b.status} /></td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        {b.status === 'BOOKED' && (
                          <button
                            onClick={() => advanceLab(b.id, 'SAMPLE_COLLECTED')}
                            className="px-3 py-1 rounded-lg bg-amber-50 text-amber-800 text-xs font-semibold"
                          >
                            Collect Sample
                          </button>
                        )}
                        {b.status === 'SAMPLE_COLLECTED' && (
                          <button
                            onClick={() => advanceLab(b.id, 'REPORT_READY')}
                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                          >
                            Mark Report Ready
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="px-5 pb-4">
            <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
          </div>
        </div>
      )}
    </Layout>
  );
}
