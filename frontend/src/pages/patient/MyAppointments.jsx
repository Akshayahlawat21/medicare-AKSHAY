import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Search, Star, X } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function MyAppointments() {
  const { showToast } = useToast();

  const [appointments, setAppointments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Reschedule modal state
  const [rescheduleAppt, setRescheduleAppt] = useState(null);
  const [newDate, setNewDate] = useState(getTodayStr());
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [savingReschedule, setSavingReschedule] = useState(false);

  // Review modal state
  const [reviewAppt, setReviewAppt] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const loadAppointments = async (overridePage = page) => {
    setLoading(true);
    try {
      const res = await api.get('/appointments', {
        params: { timeframe, search, page: overridePage, limit: 8 },
      });
      setAppointments(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load appointments.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments(page);
  }, [timeframe, page]);

  useEffect(() => {
    if (!rescheduleAppt || !newDate) return;
    setSelectedSlot('');
    api
      .get(`/doctors/${rescheduleAppt.doctor_id}/slots`, { params: { date: newDate } })
      .then((res) => setSlots(res.data.slots || []))
      .catch(() => setSlots([]));
  }, [rescheduleAppt, newDate]);

  const handleCancel = async (id) => {
    try {
      await api.patch(`/appointments/${id}/cancel`);
      showToast('Appointment cancelled.');
      loadAppointments(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot cancel appointment.', 'error');
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlot) return showToast('Pick a new slot.', 'error');
    setSavingReschedule(true);
    try {
      await api.patch(`/appointments/${rescheduleAppt.id}/reschedule`, {
        appointment_date: newDate,
        slot_time: selectedSlot,
      });
      showToast('Appointment rescheduled!');
      setRescheduleAppt(null);
      loadAppointments(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Reschedule failed.', 'error');
    } finally {
      setSavingReschedule(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSavingReview(true);
    try {
      await api.post(`/doctors/${reviewAppt.doctor_id}/reviews`, {
        appointment_id: reviewAppt.id,
        rating: Number(rating),
        comment,
      });
      showToast('Thank you for your review!');
      setReviewAppt(null);
      setComment('');
      loadAppointments(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit review.', 'error');
    } finally {
      setSavingReview(false);
    }
  };

  return (
    <Layout
      title="My Appointments"
      subtitle="Manage upcoming consultations, reschedule slots, and review completed visits"
      actions={
        <Link
          to="/patient/doctors"
          className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
        >
          + Book Appointment
        </Link>
      }
    >
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex gap-2">
          {[
            { label: 'All', val: '' },
            { label: 'Upcoming', val: 'upcoming' },
            { label: 'Past & Completed', val: 'past' },
          ].map((tab) => (
            <button
              key={tab.label}
              onClick={() => {
                setTimeframe(tab.val);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                timeframe === tab.val
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadAppointments(1);
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search doctor or reason..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-brand-500"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No appointments found"
          description="You have no appointments matching this filter."
          action={
            <Link to="/patient/doctors" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
              Find a Doctor
            </Link>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Date & Slot</th>
                  <th className="px-5 py-3">Doctor</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-slate-900">{a.appointment_date}</p>
                      <p className="text-xs text-slate-500">{a.slot_time}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{a.doctor_name}</p>
                      <p className="text-xs text-brand-700">{a.specialization} · ₹{Number(a.consultation_fee)}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 max-w-xs truncate">{a.reason}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                      {a.status === 'CONFIRMED' && (
                        <>
                          <button
                            onClick={() => {
                              setRescheduleAppt(a);
                              setNewDate(a.appointment_date);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Reschedule
                          </button>
                          <button
                            onClick={() => handleCancel(a.id)}
                            className="px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {a.prescription_id && (
                        <Link
                          to="/patient/prescriptions"
                          className="inline-block px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 text-xs font-semibold hover:bg-brand-100"
                        >
                          View Rx
                        </Link>
                      )}
                      {a.status === 'COMPLETED' && !a.review_id && (
                        <button
                          onClick={() => setReviewAppt(a)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold hover:bg-amber-100"
                        >
                          <Star className="w-3 h-3" /> Rate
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

      {/* Reschedule Modal */}
      {rescheduleAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleRescheduleSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Reschedule Appointment</h3>
              <button type="button" onClick={() => setRescheduleAppt(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {rescheduleAppt.doctor_name} ({rescheduleAppt.specialization})
            </p>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">New Date</label>
              <input
                type="date"
                min={getTodayStr()}
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Available Slots</label>
              {slots.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl">No working slots on this date.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                  {slots.map((s) => (
                    <button
                      key={s.time}
                      type="button"
                      disabled={!s.available}
                      onClick={() => setSelectedSlot(s.time)}
                      className={`py-2 rounded-lg text-xs font-semibold border ${
                        !s.available
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : selectedSlot === s.time
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-brand-400'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRescheduleAppt(null)} className="px-4 py-2 rounded-xl border text-sm">
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingReschedule || !selectedSlot}
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50"
              >
                {savingReschedule ? 'Saving...' : 'Confirm Reschedule'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleReviewSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Rate {reviewAppt.doctor_name}</h3>
              <button type="button" onClick={() => setReviewAppt(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Rating (1–5)</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} ★</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Comment</label>
              <textarea
                rows="3"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your consultation experience..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewAppt(null)} className="px-4 py-2 rounded-xl border text-sm">
                Close
              </button>
              <button
                type="submit"
                disabled={savingReview}
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
              >
                {savingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
