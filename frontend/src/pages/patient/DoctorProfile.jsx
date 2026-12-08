import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Star, Award } from 'lucide-react';
import Layout from '../../components/Layout';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function DoctorProfile() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/doctors/${id}`)
      .then((res) => setDoctor(res.data.doctor))
      .catch((err) => showToast(err.response?.data?.message || 'Doctor not found.', 'error'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Layout title="Doctor Profile">
        <LoadingSkeleton rows={4} />
      </Layout>
    );
  }

  if (!doctor) {
    return (
      <Layout title="Doctor Not Found">
        <Link to="/patient/doctors" className="text-brand-600 font-semibold hover:underline">
          ← Back to Find Doctors
        </Link>
      </Layout>
    );
  }

  return (
    <Layout
      title={doctor.name}
      subtitle={`${doctor.specialization} • ${doctor.qualifications}`}
      actions={
        <Link
          to="/patient/doctors"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All Doctors
        </Link>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-brand-700 text-white flex items-center justify-center font-bold text-xl">
                  {doctor.name
                    .replace(/^Dr\.\s*/i, '')
                    .split(' ')
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join('')}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{doctor.name}</h2>
                  <p className="text-brand-700 font-semibold text-sm">{doctor.specialization}</p>
                  <p className="text-xs text-slate-500 mt-1">{doctor.qualifications}</p>
                </div>
              </div>
              <Link
                to={`/patient/book/${doctor.id}`}
                className="px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold text-center transition"
              >
                Book Appointment
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Experience</p>
                <p className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-brand-600" /> {doctor.experience_years} Years
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Rating</p>
                <p className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {Number(doctor.rating).toFixed(1)} / 5
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Consultation Fee</p>
                <p className="text-base font-bold text-brand-700 mt-0.5">₹{Number(doctor.consultation_fee)}</p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-900 mb-2">About Doctor</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {doctor.bio || 'Experienced specialist dedicated to patient-centered care.'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Patient Reviews ({doctor.reviews?.length || 0})
            </h3>
            {doctor.reviews && doctor.reviews.length > 0 ? (
              <div className="space-y-4">
                {doctor.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-sm text-slate-900">{rev.patient_name}</p>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {rev.rating}/5
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1.5">{rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No reviews yet.</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-600" /> Clinic Timings
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Working Days</span>
                <span className="font-semibold text-slate-800">
                  {doctor.timings?.workingDays?.join(', ') || 'Mon - Sat'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Hours</span>
                <span className="font-semibold text-slate-800">
                  {doctor.timings?.startTime || '09:00'} - {doctor.timings?.endTime || '17:00'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Weekly Off</span>
                <span className="font-semibold text-rose-600">{doctor.timings?.weeklyOff || 'Sun'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Next Available</span>
                <span className="font-semibold text-brand-700">
                  {doctor.next_slot ? doctor.next_slot.label : 'Check calendar'}
                </span>
              </div>
            </div>

            <Link
              to={`/patient/book/${doctor.id}`}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
            >
              <Calendar className="w-4 h-4" /> Select Date & Slot
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
