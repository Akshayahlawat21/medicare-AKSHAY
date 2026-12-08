import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Calendar, FileText, FlaskConical, Pill, ArrowRight, Plus } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function PatientDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      const res = await api.get('/patients/me/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleCancelNext = async (apptId) => {
    try {
      await api.patch(`/appointments/${apptId}/cancel`);
      showToast('Appointment cancelled.');
      loadDashboard();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot cancel appointment.', 'error');
    }
  };

  if (loading) {
    return (
      <Layout title={`Namaste, ${user?.name?.split(' ')[0] || 'Patient'}`} subtitle="Here's your health summary for today">
        <LoadingSkeleton rows={5} />
      </Layout>
    );
  }

  const kpis = data?.kpis || {};
  const nextAppt = data?.nextAppointment;
  const recentVisits = data?.recentVisits || [];

  return (
    <Layout
      title={`Namaste, ${user?.name?.split(' ')[0] || 'Patient'}`}
      subtitle="Here's your live health summary for today"
      actions={
        <Link
          to="/patient/appointments"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold hover:bg-brand-100"
        >
          <Bell className="w-3.5 h-3.5" /> {kpis.notifications || 0} notifications
        </Link>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Upcoming</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{kpis.upcoming_appointments ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">confirmed appointments</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Prescriptions</p>
          <p className="text-3xl font-extrabold text-brand-600 mt-1">{kpis.active_prescriptions ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">digital Rx records</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Lab Reports</p>
          <p className="text-3xl font-extrabold text-sky-600 mt-1">{kpis.lab_reports_ready ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">ready to download</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Medicines</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">
            ₹{Number(kpis.medicine_spend_month || 0).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-1">spend this month</p>
        </div>
      </div>

      {/* Next Appointment + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Next Appointment</p>
            {nextAppt ? (
              <div className="mt-4 flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-brand-700 text-white flex items-center justify-center font-bold text-base shrink-0">
                  {nextAppt.doctor_name
                    ?.split(' ')
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join('')}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900 text-base">{nextAppt.doctor_name}</h3>
                  <p className="text-sm text-brand-700 font-medium">{nextAppt.specialization}</p>
                  <p className="text-sm text-slate-600 mt-1">
                    {nextAppt.appointment_date} at <span className="font-semibold">{nextAppt.slot_time}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1 truncate">Reason: {nextAppt.reason}</p>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-sm text-slate-600">No upcoming confirmed appointments.</p>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {nextAppt ? (
              <>
                <button
                  onClick={() => navigate('/patient/appointments')}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
                >
                  View Details / Reschedule
                </button>
                <button
                  onClick={() => handleCancelNext(nextAppt.id)}
                  className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-semibold transition"
                >
                  Cancel
                </button>
              </>
            ) : (
              <Link
                to="/patient/doctors"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
              >
                <Plus className="w-4 h-4" /> Book Appointment
              </Link>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Quick Actions</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              to="/patient/doctors"
              className="flex items-center justify-between p-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition"
            >
              <span className="flex items-center gap-2.5"><Calendar className="w-4 h-4" /> Book Appointment</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/patient/labs"
              className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-brand-400 hover:bg-brand-50/40 text-slate-800 font-semibold text-sm transition"
            >
              <span className="flex items-center gap-2.5"><FlaskConical className="w-4 h-4 text-brand-600" /> Book Lab Test</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              to="/patient/pharmacy"
              className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-brand-400 hover:bg-brand-50/40 text-slate-800 font-semibold text-sm transition"
            >
              <span className="flex items-center gap-2.5"><Pill className="w-4 h-4 text-brand-600" /> Order Medicine</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              to="/patient/prescriptions"
              className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-brand-400 hover:bg-brand-50/40 text-slate-800 font-semibold text-sm transition"
            >
              <span className="flex items-center gap-2.5"><FileText className="w-4 h-4 text-brand-600" /> View Prescriptions</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Visits & Prescriptions */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Visits & Prescriptions</h2>
          <Link to="/patient/appointments" className="text-sm font-semibold text-brand-600 hover:underline">
            View all
          </Link>
        </div>

        {recentVisits.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No visits yet"
              description="Book your first consultation with our specialist doctors."
              action={
                <Link to="/patient/doctors" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                  Find a Doctor
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-6 py-3">Date & Time</th>
                  <th className="px-6 py-3">Doctor</th>
                  <th className="px-6 py-3">Reason</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentVisits.map((v) => (
                  <tr
                    key={v.id}
                    onClick={() => navigate('/patient/appointments')}
                    className="hover:bg-slate-50 cursor-pointer transition"
                  >
                    <td className="px-6 py-3.5 whitespace-nowrap font-medium text-slate-900">
                      {v.appointment_date} <span className="text-slate-400">· {v.slot_time}</span>
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-800">{v.doctor_name}</p>
                      <p className="text-xs text-slate-500">{v.specialization}</p>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 max-w-xs truncate">{v.reason}</td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={v.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {v.prescription_id ? (
                        <Link
                          to="/patient/prescriptions"
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs font-semibold text-brand-600 hover:underline"
                        >
                          View Rx
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400">Details</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
