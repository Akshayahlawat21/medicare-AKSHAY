import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, ArrowLeft, AlertCircle } from 'lucide-react';
import Layout from '../../components/Layout';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function BookAppointment() {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [doctor, setDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [slotInfo, setSlotInfo] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedAppt, setConfirmedAppt] = useState(null);

  useEffect(() => {
    api
      .get(`/doctors/${doctorId}`)
      .then((res) => setDoctor(res.data.doctor))
      .catch((err) => showToast(err.response?.data?.message || 'Doctor unavailable.', 'error'))
      .finally(() => setLoadingDoctor(false));
  }, [doctorId]);

  const fetchSlots = async (dateVal) => {
    setLoadingSlots(true);
    setSelectedSlot('');
    setErrorMsg('');
    try {
      const res = await api.get(`/doctors/${doctorId}/slots`, { params: { date: dateVal } });
      setSlotInfo(res.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to load slots.');
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (doctorId && selectedDate) {
      fetchSlots(selectedDate);
    }
  }, [doctorId, selectedDate]);

  const handleConfirm = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedSlot) {
      return setErrorMsg('Please select an available time slot.');
    }
    if (reason.trim().length < 2) {
      return setErrorMsg('Please enter your reason or symptoms for the visit.');
    }

    setSubmitting(true);
    try {
      const res = await api.post('/appointments', {
        doctor_id: Number(doctorId),
        appointment_date: selectedDate,
        slot_time: selectedSlot,
        reason: reason.trim(),
      });
      setConfirmedAppt(res.data.appointment);
      showToast('Appointment booked successfully!');
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed.';
      setErrorMsg(msg);
      showToast(msg, 'error');
      fetchSlots(selectedDate);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingDoctor) {
    return (
      <Layout title="Book Appointment">
        <LoadingSkeleton rows={4} />
      </Layout>
    );
  }

  if (!doctor) {
    return (
      <Layout title="Doctor Unavailable">
        <Link to="/patient/doctors" className="text-brand-600 font-semibold hover:underline">
          ← Back to Find Doctors
        </Link>
      </Layout>
    );
  }

  if (confirmedAppt) {
    return (
      <Layout title="Booking Confirmed" subtitle="Your appointment slot is reserved">
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Appointment Confirmed!</h2>
          <p className="text-sm text-slate-500 mt-1">
            Appointment ID: <span className="font-bold text-slate-800">#{confirmedAppt.id}</span>
          </p>

          <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Doctor</span>
              <span className="font-semibold text-slate-900">{doctor.name} ({doctor.specialization})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date & Slot</span>
              <span className="font-semibold text-slate-900">{confirmedAppt.appointment_date} at {confirmedAppt.slot_time}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Consultation Fee</span>
              <span className="font-semibold text-brand-700">₹{Number(doctor.consultation_fee)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Reason</span>
              <span className="font-medium text-slate-800">{confirmedAppt.reason}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate('/patient/appointments')}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
            >
              Go to My Appointments
            </button>
            <button
              onClick={() => navigate('/patient/dashboard')}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Dashboard
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title={`Book Appointment — ${doctor.name}`}
      subtitle={`${doctor.specialization} • Available slots fetched live from backend (no double-booking)`}
      actions={
        <Link
          to="/patient/doctors"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </Link>
      }
    >
      <form onSubmit={handleConfirm} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Step 1: Date Picker */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-600" /> 1. Select Date
          </h2>
          <input
            type="date"
            min={getTodayStr()}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium focus:border-brand-500 outline-none"
          />
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
            <p>
              <span className="font-semibold text-slate-800">Working Days:</span>{' '}
              {doctor.timings?.workingDays?.join(', ') || 'Mon - Sat'}
            </p>
            <p>
              <span className="font-semibold text-slate-800">Weekly Off:</span>{' '}
              <span className="text-rose-600 font-semibold">{doctor.timings?.weeklyOff || 'Sun'}</span>
            </p>
            <p>
              <span className="font-semibold text-slate-800">Hours:</span>{' '}
              {doctor.timings?.startTime} – {doctor.timings?.endTime}
            </p>
          </div>
        </div>

        {/* Step 2: Live Slots & Reason */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-600" /> 2. Available Slots — {selectedDate}
          </h2>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loadingSlots ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 animate-pulse">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="h-11 rounded-xl bg-slate-200" />
              ))}
            </div>
          ) : !slotInfo?.isWorkingDay ? (
            <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              Doctor is off on <span className="font-semibold">{slotInfo?.dayName}</span> (Weekly off:{' '}
              {slotInfo?.weeklyOff}). Please choose another date.
            </div>
          ) : slotInfo?.slots?.length === 0 ? (
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-sm">
              No slots available for this date.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {slotInfo.slots.map((slot) => {
                const isSelected = selectedSlot === slot.time;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setSelectedSlot(slot.time)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${
                      !slot.available
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                        : isSelected
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-white text-slate-800 border-brand-300 hover:bg-brand-50'
                    }`}
                  >
                    {slot.label}
                    {!slot.available && (
                      <span className="block text-[10px] no-underline font-normal">{slot.reason}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              3. Reason for visit / Symptoms *
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Chest pain since 2 days, fever, routine BP check..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-brand-500 outline-none"
              required
            />
          </div>

          <div className="p-4 rounded-2xl bg-brand-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold">
                {doctor.name} • {selectedDate} • {selectedSlot || 'Pick a slot'} • ₹{Number(doctor.consultation_fee)}
              </p>
              <p className="text-xs text-brand-200/80 mt-0.5">
                Backend locks this slot atomically so two patients cannot double-book.
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting || !selectedSlot}
              className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold transition disabled:opacity-50 shrink-0"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking →'}
            </button>
          </div>
        </div>
      </form>
    </Layout>
  );
}
