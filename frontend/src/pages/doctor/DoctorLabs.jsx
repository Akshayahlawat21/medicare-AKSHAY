import { useEffect, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function DoctorLabs() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/lab-bookings', { params: { limit: 30 } });
      setBookings(res.data.data || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load lab orders.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const advanceStatus = async (id, status) => {
    try {
      await api.patch(`/lab-bookings/${id}/status`, { status });
      showToast(`Lab status updated to ${status}.`);
      loadBookings();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    }
  };

  return (
    <Layout title="Patient Lab Orders" subtitle="Track diagnostic tests ordered for your patients">
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : bookings.length === 0 ? (
        <EmptyState icon={FlaskConical} title="No lab orders" description="Lab tests ordered during consultations appear here." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Test</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{b.patient_name}</td>
                    <td className="px-5 py-3.5 text-slate-700">{b.test_name}</td>
                    <td className="px-5 py-3.5 text-slate-500">{b.booking_date}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={b.status} /></td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      {b.status === 'BOOKED' && (
                        <button
                          onClick={() => advanceStatus(b.id, 'SAMPLE_COLLECTED')}
                          className="px-3 py-1 rounded-lg bg-amber-50 text-amber-800 text-xs font-semibold"
                        >
                          Mark Sample Collected
                        </button>
                      )}
                      {b.status === 'SAMPLE_COLLECTED' && (
                        <button
                          onClick={() => advanceStatus(b.id, 'REPORT_READY')}
                          className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                        >
                          Publish Report
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}
