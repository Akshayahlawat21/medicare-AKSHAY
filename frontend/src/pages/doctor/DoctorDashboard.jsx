import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, FilePlus2, ClipboardList } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/doctors/me/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load doctor dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const updateStatus = async (apptId, status) => {
    try {
      await api.patch(`/appointments/${apptId}/status`, { status });
      showToast(`Appointment marked as ${status}.`);
      loadDashboard();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update status.', 'error');
    }
  };

  if (loading) {
    return (
      <Layout title={`Welcome, ${user?.name || 'Doctor'}`} subtitle="Today's schedule and clinical overview">
        <LoadingSkeleton rows={5} />
      </Layout>
    );
  }

  const kpis = data?.kpis || {};
  const queue = data?.todayQueue || [];

  return (
    <Layout
      title={`Welcome, ${user?.name || 'Doctor'}`}
      subtitle={`${user?.specialization || 'Specialist'} • Consultation Fee: ₹${Number(user?.consultation_fee || 0)}`}
      actions={
        <Link
          to="/doctor/queue"
          className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
        >
          Full Schedule
        </Link>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Today's Patients</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{kpis.today_total ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">{kpis.today_pending ?? 0} waiting</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Completed Today</p>
          <p className="text-3xl font-extrabold text-brand-600 mt-1">{kpis.today_completed ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">visits finished</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Unique Patients</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{kpis.total_patients ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">treated under your care</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Prescriptions Written</p>
          <p className="text-3xl font-extrabold text-sky-600 mt-1">{kpis.total_prescriptions ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">digital Rx issued</p>
        </div>
      </div>

      {/* Today's Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Today's Queue (Slot Order)</h2>
            <p className="text-xs text-slate-500">Mark visits complete and issue digital prescriptions</p>
          </div>
          <Link to="/doctor/queue" className="text-xs font-semibold text-brand-600 hover:underline">
            All Appointments →
          </Link>
        </div>

        {queue.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={ClipboardList} title="No appointments scheduled for today" description="Your confirmed bookings for today will appear here in slot order." />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {queue.map((item) => (
              <div key={item.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70">
                <div className="flex items-start gap-4">
                  <div className="px-3 py-2 rounded-xl bg-brand-50 border border-brand-200 text-center shrink-0">
                    <p className="text-xs font-bold text-brand-800">{item.slot_time}</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-bold text-slate-900">{item.patient_name}</h3>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.patient_age ? `${item.patient_age} yrs` : ''} {item.patient_gender || ''} ·{' '}
                      Blood: {item.blood_group || 'N/A'} · Allergies: {item.allergies || 'None'}
                    </p>
                    <p className="text-sm text-slate-700 mt-1">Reason: {item.reason}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.status === 'CONFIRMED' && (
                    <>
                      <button
                        onClick={() => updateStatus(item.id, 'COMPLETED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                      </button>
                      <button
                        onClick={() => updateStatus(item.id, 'NO_SHOW')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-amber-300 text-amber-700 hover:bg-amber-50 text-xs font-semibold"
                      >
                        <XCircle className="w-3.5 h-3.5" /> No-Show
                      </button>
                    </>
                  )}
                  {item.status !== 'CANCELLED' && (
                    <Link
                      to={`/doctor/prescribe/${item.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" /> {item.prescription_id ? 'Edit Rx' : 'Write Prescription'}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
