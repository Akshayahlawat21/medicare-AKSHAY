import { useEffect, useState } from 'react';
import { FlaskConical, FileDown, Search, X, Printer } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function LabTestsPage() {
  const { showToast } = useToast();
  const [tests, setTests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [bookingTest, setBookingTest] = useState(null);
  const [bookingDate, setBookingDate] = useState(getTodayStr());
  const [reportModal, setReportModal] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tRes, bRes] = await Promise.all([
        api.get('/lab-tests', { params: { search, limit: 20 } }),
        api.get('/lab-bookings', { params: { limit: 20 } }),
      ]);
      setTests(tRes.data.data || []);
      setBookings(bRes.data.data || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load lab tests.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBookTest = async (e) => {
    e.preventDefault();
    try {
      await api.post('/lab-bookings', {
        lab_test_id: bookingTest.id,
        booking_date: bookingDate,
      });
      showToast(`Booked ${bookingTest.name}!`);
      setBookingTest(null);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not book lab test.', 'error');
    }
  };

  const viewReport = async (bookingId) => {
    try {
      const res = await api.get(`/lab-bookings/${bookingId}/report`);
      setReportModal(res.data.report);
    } catch (err) {
      showToast(err.response?.data?.message || 'Report not ready.', 'error');
    }
  };

  return (
    <Layout title="Diagnostics & Lab Tests" subtitle="Book diagnostic tests, track sample status, and download reports">
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="space-y-6">
          {/* Available Lab Tests */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Available Diagnostic Tests</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadData();
                }}
                className="flex gap-2"
              >
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search test..."
                    className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
                  Search
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tests.map((t) => (
                <div key={t.id} className="p-4 rounded-2xl border border-slate-200 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{t.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{t.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-brand-700">₹{Number(t.price)}</p>
                      <p className="text-[11px] text-slate-500">Report in {t.turnaround_hours} hrs</p>
                    </div>
                    <button
                      onClick={() => setBookingTest(t)}
                      className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                    >
                      Book Test
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* My Lab Bookings */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">My Lab Bookings & Reports</h2>
            </div>

            {bookings.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={FlaskConical} title="No lab bookings yet" description="Book a lab test above to track sample status." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="px-6 py-3">Test Name</th>
                      <th className="px-6 py-3">Booking Date</th>
                      <th className="px-6 py-3">Referred By</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="px-6 py-3.5 font-semibold text-slate-900">{b.test_name}</td>
                        <td className="px-6 py-3.5 text-slate-600">{b.booking_date}</td>
                        <td className="px-6 py-3.5 text-slate-600">{b.doctor_name || 'Self'}</td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          {b.status === 'REPORT_READY' ? (
                            <button
                              onClick={() => viewReport(b.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                            >
                              <FileDown className="w-3.5 h-3.5" /> View / Download
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Pending</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Book Lab Modal */}
      {bookingTest && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleBookTest} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Book {bookingTest.name}</h3>
              <button type="button" onClick={() => setBookingTest(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <p className="text-sm text-slate-600">Fee: ₹{Number(bookingTest.price)} · Turnaround: {bookingTest.turnaround_hours} hrs</p>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Sample Date</label>
              <input
                type="date"
                min={getTodayStr()}
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBookingTest(null)} className="px-4 py-2 rounded-xl border text-sm">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                Confirm Lab Booking
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {reportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-7 space-y-4">
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <p className="text-xs font-bold text-brand-600 uppercase">+ MediCare Diagnostics Report</p>
                <h3 className="text-lg font-bold text-slate-900">{reportModal.test_name}</h3>
                <p className="text-xs text-slate-500">Report ID: {reportModal.report_id}</p>
              </div>
              <button onClick={() => setReportModal(null)} className="no-print">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl">
              <div><span className="text-slate-500">Patient:</span> <strong>{reportModal.patient_name}</strong></div>
              <div><span className="text-slate-500">Blood Group:</span> <strong>{reportModal.blood_group || '—'}</strong></div>
              <div><span className="text-slate-500">Referred By:</span> <strong>{reportModal.referred_by}</strong></div>
              <div><span className="text-slate-500">Date:</span> <strong>{reportModal.booking_date}</strong></div>
            </div>
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-sm text-emerald-950">
              <p className="font-bold text-xs uppercase text-emerald-700 mb-1">Clinical Findings</p>
              <p>{reportModal.findings}</p>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
              >
                <Printer className="w-4 h-4" /> Print / Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
