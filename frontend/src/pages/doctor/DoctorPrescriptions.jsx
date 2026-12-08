import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Search } from 'lucide-react';
import Layout from '../../components/Layout';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function DoctorPrescriptions() {
  const { showToast } = useToast();
  const [list, setList] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadList = async (p = page) => {
    setLoading(true);
    try {
      const res = await api.get('/prescriptions', { params: { search, page: p, limit: 10 } });
      setList(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load prescriptions.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList(page);
  }, [page]);

  return (
    <Layout title="Prescriptions Issued" subtitle="Review and edit prescriptions linked to your consultations">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadList(1);
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient or notes..."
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
      ) : list.length === 0 ? (
        <EmptyState icon={FileText} title="No prescriptions yet" description="Prescriptions you create will appear here." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Rx ID</th>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Visit Date</th>
                  <th className="px-5 py-3">Medicines</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((rx) => (
                  <tr key={rx.id}>
                    <td className="px-5 py-3.5 font-bold text-brand-700">#RX-{rx.id}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{rx.patient_name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{rx.appointment_date}</td>
                    <td className="px-5 py-3.5 text-slate-600">{rx.item_count} item(s)</td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/doctor/prescribe/${rx.appointment_id}`}
                        className="px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 text-xs font-semibold hover:bg-brand-100"
                      >
                        Edit Rx
                      </Link>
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
    </Layout>
  );
}
