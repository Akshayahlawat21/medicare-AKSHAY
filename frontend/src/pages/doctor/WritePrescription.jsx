import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, Save, ArrowLeft, FlaskConical } from 'lucide-react';
import Layout from '../../components/Layout';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function WritePrescription() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [appointment, setAppointment] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [selectedLabs, setSelectedLabs] = useState([]);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([
    { medicine_id: '', dose: '1 tab', frequency: 'Twice daily after food', duration: '5 days', quantity: 10 },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get(`/appointments/${appointmentId}`),
      api.get('/medicines', { params: { limit: 100 } }),
      api.get('/lab-tests', { params: { limit: 50 } }),
    ])
      .then(async ([apptRes, medRes, labRes]) => {
        const appt = apptRes.data.appointment;
        setAppointment(appt);
        setMedicines(medRes.data.data || []);
        setLabTests(labRes.data.data || []);

        if (appt.prescription_id) {
          const rxRes = await api.get(`/prescriptions/${appt.prescription_id}`);
          const rx = rxRes.data.prescription;
          setNotes(rx.notes || '');
          if (rx.items?.length > 0) {
            setItems(
              rx.items.map((it) => ({
                id: it.id,
                medicine_id: String(it.medicine_id),
                dose: it.dose,
                frequency: it.frequency,
                duration: it.duration,
                quantity: it.quantity,
              }))
            );
          }
        }
      })
      .catch((err) => showToast(err.response?.data?.message || 'Failed to load appointment details.', 'error'))
      .finally(() => setLoading(false));
  }, [appointmentId]);

  const addRow = () => {
    setItems([
      ...items,
      { medicine_id: '', dose: '1 tab', frequency: 'Once daily', duration: '5 days', quantity: 5 },
    ]);
  };

  const removeRow = async (idx) => {
    const target = items[idx];
    if (target.id && appointment?.prescription_id) {
      try {
        await api.patch(`/prescriptions/${appointment.prescription_id}/items/${target.id}/delete`);
        showToast('Medicine soft-deleted from prescription.');
      } catch (err) {
        showToast(err.response?.data?.message || 'Could not remove item.', 'error');
        return;
      }
    }
    if (items.length === 1) {
      setItems([{ medicine_id: '', dose: '1 tab', frequency: 'Once daily', duration: '5 days', quantity: 5 }]);
    } else {
      setItems(items.filter((_, i) => i !== idx));
    }
  };

  const updateRow = (idx, field, val) => {
    setItems(items.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const toggleLab = (labId) => {
    setSelectedLabs((prev) =>
      prev.includes(labId) ? prev.filter((id) => id !== labId) : [...prev, labId]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validItems = items.filter((i) => i.medicine_id);
    if (validItems.length === 0) {
      return showToast('Select at least one medicine from the master list.', 'error');
    }

    setSaving(true);
    try {
      await api.post('/prescriptions', {
        appointment_id: Number(appointmentId),
        notes,
        items: validItems.map((i) => ({
          medicine_id: Number(i.medicine_id),
          dose: i.dose,
          frequency: i.frequency,
          duration: i.duration,
          quantity: Number(i.quantity) || 1,
        })),
        lab_test_ids: selectedLabs,
        mark_completed: true,
      });
      showToast('Prescription saved & visit marked Completed!');
      navigate('/doctor/dashboard');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save prescription.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Write Prescription">
        <LoadingSkeleton rows={5} />
      </Layout>
    );
  }

  if (!appointment) {
    return (
      <Layout title="Appointment Not Found">
        <Link to="/doctor/dashboard" className="text-brand-600 font-semibold hover:underline">
          ← Back to Dashboard
        </Link>
      </Layout>
    );
  }

  return (
    <Layout
      title={`Rx Editor — ${appointment.patient_name}`}
      subtitle={`Appointment #${appointment.id} · ${appointment.appointment_date} ${appointment.slot_time}`}
      actions={
        <Link
          to="/doctor/dashboard"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </Link>
      }
    >
      <form onSubmit={handleSave} className="space-y-6">
        {/* Patient Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Patient</p>
            <p className="font-bold text-slate-900">{appointment.patient_name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Age / Gender</p>
            <p className="font-semibold text-slate-800">{appointment.age || '—'} / {appointment.gender || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Blood / Allergies</p>
            <p className="font-semibold text-rose-700">{appointment.blood_group || '—'} · {appointment.allergies || 'None'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Chief Complaint</p>
            <p className="font-medium text-slate-800">{appointment.reason}</p>
          </div>
        </div>

        {/* Medicines Editor */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Medicines (from Pharmacy Master)</h2>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Medicine
            </button>
          </div>

          <div className="space-y-3">
            {items.map((row, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 items-end">
                <div className="md:col-span-4">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Medicine *</label>
                  <select
                    value={row.medicine_id}
                    onChange={(e) => updateRow(idx, 'medicine_id', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    required
                  >
                    <option value="">Select medicine...</option>
                    {medicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (Stock: {m.stock}{m.is_expired ? ' - EXPIRED' : ''})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Dose</label>
                  <input
                    value={row.dose}
                    onChange={(e) => updateRow(idx, 'dose', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    required
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Frequency</label>
                  <input
                    value={row.frequency}
                    onChange={(e) => updateRow(idx, 'frequency', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Duration</label>
                  <input
                    value={row.duration}
                    onChange={(e) => updateRow(idx, 'duration', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    required
                  />
                </div>
                <div className="md:col-span-1 flex items-center gap-1.5">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Qty</label>
                    <input
                      type="number"
                      min="1"
                      value={row.quantity}
                      onChange={(e) => updateRow(idx, 'quantity', e.target.value)}
                      className="w-full px-2 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      required
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(idx)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50"
                    title="Remove medicine"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order Lab Tests & Advice */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-brand-600" /> Order Lab Tests (Optional)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {labTests.map((t) => (
                <label
                  key={t.id}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer transition ${
                    selectedLabs.includes(t.id)
                      ? 'bg-brand-50 border-brand-400 text-brand-900'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedLabs.includes(t.id)}
                    onChange={() => toggleLab(t.id)}
                    className="accent-brand-600"
                  />
                  <span>{t.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 mb-2">Clinical Advice & Follow-up Notes</h2>
              <textarea
                rows="4"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Drink warm water. Review after 3 days if fever persists."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-4 w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving Prescription...' : 'Save Prescription & Complete Visit'}
            </button>
          </div>
        </div>
      </form>
    </Layout>
  );
}
