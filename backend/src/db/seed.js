const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const { pool } = require('../config/db');

function formatDateOffset(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getWorkingDateOffset(preferredOffset, weeklyOff = 'Sun') {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  let offset = preferredOffset;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    if (dayNames[d.getDay()] !== weeklyOff) {
      return formatDateOffset(offset);
    }
    offset += preferredOffset >= 0 ? 1 : -1;
  }
  return formatDateOffset(preferredOffset);
}

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Running schema.sql...');
    const schemaPath = path.join(__dirname, '../../../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await client.query(schemaSql);

    console.log('Seeding users, doctors, patients, medicines, appointments, prescriptions, labs...');
    await client.query('BEGIN');

    const adminHash = await bcrypt.hash('admin123', 10);
    const doctorHash = await bcrypt.hash('doctor123', 10);
    const patientHash = await bcrypt.hash('patient123', 10);
    const pharmaHash = await bcrypt.hash('pharma123', 10);

    // 1. Admin
    await client.query(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, 'ADMIN')`,
      ['Meera Krishnan', 'admin@medicare.in', adminHash, '9800000001']
    );

    // 2. Pharmacist
    await client.query(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, 'PHARMACIST')`,
      ['Suresh Menon', 'pharma@medicare.in', pharmaHash, '9800000002']
    );

    // 3. Doctors (6)
    const doctorsData = [
      {
        name: 'Dr. Ananya Rao',
        email: 'dr.rao@medicare.in',
        phone: '9811110001',
        specialization: 'Cardiologist',
        qualifications: 'MBBS, MD (Medicine), DM (Cardiology)',
        experience_years: 14,
        consultation_fee: 800,
        rating: 4.9,
        bio: 'Senior Interventional Cardiologist specializing in preventive cardiology, hypertension, ECG/Echo evaluation, and heart failure management.',
        timings: {
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          weeklyOff: 'Sun',
          startTime: '09:30',
          endTime: '17:30',
          slotMinutes: 30,
          breakStart: '13:00',
          breakEnd: '14:00',
        },
      },
      {
        name: 'Dr. Vikram Khan',
        email: 'dr.khan@medicare.in',
        phone: '9811110002',
        specialization: 'Dermatologist',
        qualifications: 'MBBS, MD (DVL)',
        experience_years: 9,
        consultation_fee: 600,
        rating: 4.7,
        bio: 'Consultant Dermatologist treating eczema, psoriasis, acne, allergies, and clinical cosmetology.',
        timings: {
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          weeklyOff: 'Sun',
          startTime: '10:00',
          endTime: '18:00',
          slotMinutes: 30,
          breakStart: '13:30',
          breakEnd: '14:30',
        },
      },
      {
        name: 'Dr. Meera Iyer',
        email: 'dr.iyer@medicare.in',
        phone: '9811110003',
        specialization: 'Pediatrician',
        qualifications: 'MBBS, MD (Pediatrics)',
        experience_years: 12,
        consultation_fee: 700,
        rating: 4.8,
        bio: 'Child specialist focused on pediatric nutrition, immunization schedules, newborn care, and childhood respiratory care.',
        timings: {
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          weeklyOff: 'Sun',
          startTime: '09:00',
          endTime: '16:30',
          slotMinutes: 30,
          breakStart: '13:00',
          breakEnd: '14:00',
        },
      },
      {
        name: 'Dr. Arjun Nair',
        email: 'dr.nair@medicare.in',
        phone: '9811110004',
        specialization: 'Orthopedic',
        qualifications: 'MBBS, MS (Orthopedics)',
        experience_years: 11,
        consultation_fee: 900,
        rating: 4.6,
        bio: 'Orthopedic & sports injury surgeon with expertise in joint pain, spine care, arthroscopy, and fracture rehabilitation.',
        timings: {
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          weeklyOff: 'Sun',
          startTime: '09:30',
          endTime: '17:00',
          slotMinutes: 30,
          breakStart: '13:00',
          breakEnd: '14:00',
        },
      },
      {
        name: 'Dr. Kavya Shah',
        email: 'dr.shah@medicare.in',
        phone: '9811110005',
        specialization: 'General Physician',
        qualifications: 'MBBS, DNB (Family Medicine)',
        experience_years: 7,
        consultation_fee: 500,
        rating: 4.8,
        bio: 'Primary care physician managing fever, viral infections, diabetes, thyroid disorders, and routine preventive checkups.',
        timings: {
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          weeklyOff: 'Sun',
          startTime: '09:00',
          endTime: '18:00',
          slotMinutes: 30,
          breakStart: '13:00',
          breakEnd: '14:00',
        },
      },
      {
        name: 'Dr. Rohit Das',
        email: 'dr.das@medicare.in',
        phone: '9811110006',
        specialization: 'Neurologist',
        qualifications: 'MBBS, MD, DM (Neurology)',
        experience_years: 15,
        consultation_fee: 1000,
        rating: 4.9,
        bio: 'Senior Neurologist specializing in migraines, epilepsy, stroke recovery, neuropathy, and movement disorders.',
        timings: {
          workingDays: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'],
          weeklyOff: 'Wed',
          startTime: '10:00',
          endTime: '17:00',
          slotMinutes: 30,
          breakStart: '13:30',
          breakEnd: '14:30',
        },
      },
    ];

    const doctorIds = [];
    for (const doc of doctorsData) {
      const uRes = await client.query(
        `INSERT INTO users (name, email, password_hash, phone, role)
         VALUES ($1, $2, $3, $4, 'DOCTOR') RETURNING id`,
        [doc.name, doc.email, doctorHash, doc.phone]
      );
      const dRes = await client.query(
        `INSERT INTO doctors (user_id, specialization, qualifications, experience_years, consultation_fee, rating, bio, timings)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb) RETURNING id`,
        [
          uRes.rows[0].id,
          doc.specialization,
          doc.qualifications,
          doc.experience_years,
          doc.consultation_fee,
          doc.rating,
          doc.bio,
          JSON.stringify(doc.timings),
        ]
      );
      doctorIds.push(dRes.rows[0].id);
    }

    // 4. Patients (5)
    const patientsData = [
      {
        name: 'Priya Patel',
        email: 'priya@medicare.in',
        phone: '9822220001',
        age: 28,
        gender: 'Female',
        blood_group: 'B+',
        address: '14 Indiranagar, Bengaluru 560038',
        allergies: 'Penicillin',
        emergency_contact: 'Rajesh Patel - 9822220099',
      },
      {
        name: 'Aarav Sharma',
        email: 'aarav@medicare.in',
        phone: '9822220002',
        age: 34,
        gender: 'Male',
        blood_group: 'O+',
        address: '42 Koramangala 4th Block, Bengaluru',
        allergies: 'None',
        emergency_contact: 'Neha Sharma - 9822220098',
      },
      {
        name: 'Rohan Mehta',
        email: 'rohan@medicare.in',
        phone: '9822220003',
        age: 45,
        gender: 'Male',
        blood_group: 'A+',
        address: '8 Jayanagar, Bengaluru',
        allergies: 'Sulfa drugs',
        emergency_contact: 'Anjali Mehta - 9822220097',
      },
      {
        name: 'Sneha Reddy',
        email: 'sneha@medicare.in',
        phone: '9822220004',
        age: 31,
        gender: 'Female',
        blood_group: 'AB+',
        address: '21 HSR Layout, Bengaluru',
        allergies: 'Dust mites',
        emergency_contact: 'Karthik Reddy - 9822220096',
      },
      {
        name: 'Vikas Verma',
        email: 'vikas@medicare.in',
        phone: '9822220005',
        age: 52,
        gender: 'Male',
        blood_group: 'O-',
        address: '55 Whitefield, Bengaluru',
        allergies: 'None',
        emergency_contact: 'Sunita Verma - 9822220095',
      },
    ];

    const patientIds = [];
    for (const pat of patientsData) {
      const uRes = await client.query(
        `INSERT INTO users (name, email, password_hash, phone, role)
         VALUES ($1, $2, $3, $4, 'PATIENT') RETURNING id`,
        [pat.name, pat.email, patientHash, pat.phone]
      );
      const pRes = await client.query(
        `INSERT INTO patients (user_id, age, gender, blood_group, address, allergies, emergency_contact)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [uRes.rows[0].id, pat.age, pat.gender, pat.blood_group, pat.address, pat.allergies, pat.emergency_contact]
      );
      patientIds.push(pRes.rows[0].id);
    }

    // 5. Medicines (16) - includes low stock (<10), out-of-stock (0), and expired (< today)
    const medicinesData = [
      ['Paracetamol 650mg', 'Analgesic', 'Fever and mild-to-moderate pain relief tablets (Strip of 15)', 32.0, 120, formatDateOffset(420)],
      ['Cetirizine 10mg', 'Antihistamine', 'Once-daily allergy & cold symptom relief', 18.0, 8, formatDateOffset(365)], // Low stock (< 10)
      ['Azithromycin 250mg', 'Antibiotic', 'Broad-spectrum macrolide antibiotic (Pack of 6)', 145.0, 0, formatDateOffset(300)], // Out of stock (0)
      ['Vitamin C 500mg', 'Supplement', 'Chewable ascorbic acid immunity tablets', 45.0, 95, formatDateOffset(500)],
      ['Omeprazole 20mg', 'Gastro', 'Proton pump inhibitor for acidity & GERD', 64.0, 62, formatDateOffset(380)],
      ['Atorvastatin 10mg', 'Cardiac', 'Cholesterol lowering statin tablet', 110.0, 48, formatDateOffset(410)],
      ['Amlodipine 5mg', 'Cardiac', 'Calcium channel blocker for blood pressure', 52.0, 74, formatDateOffset(390)],
      ['Metformin 500mg', 'Diabetes', 'First-line oral glycemic control tablet', 38.0, 110, formatDateOffset(450)],
      ['Amoxicillin 500mg', 'Antibiotic', 'Penicillin-class capsule for bacterial infections', 89.0, 6, formatDateOffset(250)], // Low stock (< 10)
      ['Ibuprofen 400mg', 'Analgesic', 'NSAID for inflammation and joint pain', 28.0, 85, formatDateOffset(320)],
      ['Montelukast 10mg', 'Respiratory', 'Leukotriene receptor antagonist for asthma & rhinitis', 135.0, 42, formatDateOffset(290)],
      ['Pantoprazole 40mg', 'Gastro', 'Gastric acid reducer before breakfast', 78.0, 56, formatDateOffset(360)],
      ['Vitamin D3 60000 IU', 'Supplement', 'Weekly cholecalciferol softgel capsules', 160.0, 34, formatDateOffset(430)],
      ['Diclofenac Gel 30g', 'Topical', 'Topical pain relief gel for sprains and arthritis', 95.0, 29, formatDateOffset(275)],
      ['ORS Electrolyte Sachet', 'Hydration', 'WHO-formula oral rehydration salts', 22.0, 140, formatDateOffset(520)],
      ['Cough Expectorant Syrup', 'Respiratory', 'Mucolytic syrup 100ml (Expired batch)', 85.0, 14, formatDateOffset(-45)], // Expired!
    ];

    const medicineIds = [];
    for (const m of medicinesData) {
      const mRes = await client.query(
        `INSERT INTO medicines (name, category, description, price, stock, expiry_date)
         VALUES ($1, $2, $3, $4, $5, $6::date) RETURNING id`,
        m
      );
      medicineIds.push(mRes.rows[0].id);
    }

    // 6. Appointments (14 total across past 6 days, today, and upcoming)
    const todayWorking = getWorkingDateOffset(0, 'Sun');
    const tomorrowWorking = getWorkingDateOffset(1, 'Sun');
    const dayPlus2 = getWorkingDateOffset(2, 'Sun');
    const dayMinus1 = getWorkingDateOffset(-1, 'Sun');
    const dayMinus2 = getWorkingDateOffset(-2, 'Sun');
    const dayMinus3 = getWorkingDateOffset(-3, 'Sun');
    const dayMinus4 = getWorkingDateOffset(-4, 'Sun');
    const dayMinus5 = getWorkingDateOffset(-5, 'Sun');

    const appointmentsSeed = [
      // Past COMPLETED appointments (used for Rx, reviews, revenue, charts)
      { p: 0, d: 0, date: dayMinus5, time: '10:00', reason: 'Chest tightness & BP evaluation', status: 'COMPLETED' },
      { p: 0, d: 1, date: dayMinus4, time: '11:00', reason: 'Recurring skin rash on forearm', status: 'COMPLETED' },
      { p: 0, d: 4, date: dayMinus2, time: '10:30', reason: 'Fever & persistent cough since 3 days', status: 'COMPLETED' },
      { p: 1, d: 0, date: dayMinus3, time: '11:30', reason: 'Annual cardiac wellness checkup', status: 'COMPLETED' },
      { p: 2, d: 3, date: dayMinus2, time: '15:00', reason: 'Right knee joint pain while climbing stairs', status: 'COMPLETED' },
      { p: 3, d: 2, date: dayMinus1, time: '10:00', reason: 'Pediatric consultation & vaccination review', status: 'COMPLETED' },
      { p: 4, d: 5, date: dayMinus1, time: '11:30', reason: 'Frequent morning migraines', status: 'COMPLETED' },
      // Cancelled & No-show
      { p: 2, d: 0, date: dayMinus1, time: '16:00', reason: 'Follow-up ECG review', status: 'CANCELLED' },
      { p: 3, d: 4, date: dayMinus3, time: '14:30', reason: 'General weakness & fatigue', status: 'NO_SHOW' },
      // Today's Queue (Dr. Rao has multiple slots today!)
      { p: 1, d: 0, date: todayWorking, time: '10:00', reason: 'Seasonal fever & palpitations', status: 'CONFIRMED' },
      { p: 2, d: 0, date: todayWorking, time: '11:00', reason: 'Hypertension BP review', status: 'CONFIRMED' },
      { p: 3, d: 0, date: todayWorking, time: '15:30', reason: 'Lab report & lipid profile review', status: 'CONFIRMED' },
      // Upcoming CONFIRMED for Priya Patel
      { p: 0, d: 0, date: tomorrowWorking, time: '10:00', reason: 'Follow-up cardiology consultation', status: 'CONFIRMED' },
      { p: 0, d: 4, date: dayPlus2, time: '11:30', reason: 'General health checkup', status: 'CONFIRMED' },
    ];

    const appointmentIds = [];
    for (const a of appointmentsSeed) {
      const aRes = await client.query(
        `INSERT INTO appointments (patient_id, doctor_id, appointment_date, slot_time, reason, status)
         VALUES ($1, $2, $3::date, $4::time, $5, $6) RETURNING id`,
        [patientIds[a.p], doctorIds[a.d], a.date, a.time, a.reason, a.status]
      );
      appointmentIds.push(aRes.rows[0].id);
    }

    // 7. Prescriptions (4 linked to completed appointments)
    const rxSeed = [
      {
        apptIdx: 0,
        dIdx: 0,
        pIdx: 0,
        notes: 'Monitor blood pressure morning and evening for 7 days. Low-sodium diet advised.',
        items: [
          { medIdx: 5, dose: '1 tab', freq: 'Once at night', dur: '30 days', qty: 30 },
          { medIdx: 6, dose: '1 tab', freq: 'Once daily morning', dur: '30 days', qty: 30 },
        ],
      },
      {
        apptIdx: 1,
        dIdx: 1,
        pIdx: 0,
        notes: 'Avoid harsh soaps. Apply mild moisturizer twice daily.',
        items: [
          { medIdx: 1, dose: '1 tab', freq: 'Once at night', dur: '7 days', qty: 7 },
          { medIdx: 3, dose: '1 tab', freq: 'Once daily', dur: '15 days', qty: 15 },
        ],
      },
      {
        apptIdx: 2,
        dIdx: 4,
        pIdx: 0,
        notes: 'Drink warm water and rest well. Return if fever persists beyond 3 days.',
        items: [
          { medIdx: 0, dose: '1 tab', freq: 'Twice daily after food', dur: '5 days', qty: 10 },
          { medIdx: 1, dose: '1 tab', freq: 'Once at night', dur: '5 days', qty: 5 },
          { medIdx: 4, dose: '1 cap', freq: 'Before breakfast', dur: '5 days', qty: 5 },
        ],
      },
      {
        apptIdx: 4,
        dIdx: 3,
        pIdx: 2,
        notes: 'Physiotherapy exercises twice daily. Avoid squatting for 2 weeks.',
        items: [
          { medIdx: 9, dose: '1 tab', freq: 'Twice daily after meals', dur: '5 days', qty: 10 },
          { medIdx: 13, dose: 'Apply thinly', freq: 'Twice daily', dur: '10 days', qty: 1 },
          { medIdx: 12, dose: '1 cap', freq: 'Once weekly', dur: '8 weeks', qty: 8 },
        ],
      },
    ];

    const rxIds = [];
    for (const rx of rxSeed) {
      const rRes = await client.query(
        `INSERT INTO prescriptions (appointment_id, doctor_id, patient_id, notes)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [appointmentIds[rx.apptIdx], doctorIds[rx.dIdx], patientIds[rx.pIdx], rx.notes]
      );
      const rxId = rRes.rows[0].id;
      rxIds.push(rxId);
      for (const item of rx.items) {
        await client.query(
          `INSERT INTO prescription_items (prescription_id, medicine_id, dose, frequency, duration, quantity)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [rxId, medicineIds[item.medIdx], item.dose, item.freq, item.dur, item.qty]
        );
      }
    }

    // 8. Pharmacy Orders (3)
    const ord1 = await client.query(
      `INSERT INTO orders (patient_id, prescription_id, total_amount, status, shipping_address)
       VALUES ($1, $2, $3, 'DELIVERED', $4) RETURNING id`,
      [patientIds[0], rxIds[2], 730.0, '14 Indiranagar, Bengaluru 560038']
    );
    await client.query(
      `INSERT INTO order_items (order_id, medicine_id, qty, price)
       VALUES ($1, $2, 10, 32.00), ($1, $3, 5, 18.00), ($1, $4, 5, 64.00)`,
      [ord1.rows[0].id, medicineIds[0], medicineIds[1], medicineIds[4]]
    );

    const ord2 = await client.query(
      `INSERT INTO orders (patient_id, prescription_id, total_amount, status, shipping_address)
       VALUES ($1, $2, $3, 'PENDING', $4) RETURNING id`,
      [patientIds[2], rxIds[3], 510.0, '8 Jayanagar, Bengaluru']
    );
    await client.query(
      `INSERT INTO order_items (order_id, medicine_id, qty, price)
       VALUES ($1, $2, 10, 28.00), ($1, $3, 1, 95.00), ($1, $4, 1, 135.00)`,
      [ord2.rows[0].id, medicineIds[9], medicineIds[13], medicineIds[10]]
    );

    // 9. Lab Tests (6) + Lab Bookings (4)
    const labTestsData = [
      ['Complete Blood Count (CBC)', 'Evaluates red/white blood cells, hemoglobin, and platelets.', 450.0, 12],
      ['Lipid Profile', 'Measures total cholesterol, HDL, LDL, and triglycerides.', 750.0, 24],
      ['HbA1c (Glycated Hemoglobin)', '3-month average blood glucose control indicator.', 600.0, 18],
      ['Liver Function Test (LFT)', 'Checks SGOT, SGPT, bilirubin, and liver enzyme levels.', 800.0, 24],
      ['Thyroid Profile (T3, T4, TSH)', 'Comprehensive thyroid gland hormone panel.', 650.0, 24],
      ['Vitamin D Total (25-OH)', 'Detects Vitamin D deficiency and bone health status.', 1100.0, 36],
    ];

    const labTestIds = [];
    for (const lt of labTestsData) {
      const ltRes = await client.query(
        `INSERT INTO lab_tests (name, description, price, turnaround_hours)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        lt
      );
      labTestIds.push(ltRes.rows[0].id);
    }

    await client.query(
      `INSERT INTO lab_bookings (patient_id, lab_test_id, doctor_id, prescription_id, booking_date, status, report_url, notes)
       VALUES
         ($1, $2, $3, $4, $5::date, 'REPORT_READY', '/api/lab-bookings/1/report', 'LDL 108 mg/dL, HDL 52 mg/dL, Triglycerides 132 mg/dL — Within optimal range.'),
         ($1, $6, $7, $8, $9::date, 'REPORT_READY', '/api/lab-bookings/2/report', 'Hemoglobin 13.2 g/dL, WBC 6,800/mcL, Platelets 2.4L — Normal findings.'),
         ($1, $10, $3, NULL, $11::date, 'SAMPLE_COLLECTED', NULL, 'Fasting sample collected at 08:30 AM.'),
         ($12, $13, NULL, NULL, $14::date, 'BOOKED', NULL, 'Routine screening')`,
      [
        patientIds[0],
        labTestIds[1],
        doctorIds[0],
        rxIds[0],
        dayMinus4,
        labTestIds[0],
        doctorIds[4],
        rxIds[2],
        dayMinus2,
        labTestIds[2],
        todayWorking,
        patientIds[1],
        labTestIds[4],
        todayWorking,
      ]
    );

    // 10. Reviews (for completed appointments)
    await client.query(
      `INSERT INTO reviews (doctor_id, patient_id, appointment_id, rating, comment)
       VALUES
         ($1, $2, $3, 5, 'Dr. Ananya Rao explained my ECG and BP plan very clearly and patiently.'),
         ($4, $2, $5, 5, 'Quick diagnosis and effective skincare prescription.'),
         ($6, $2, $7, 5, 'Very attentive and reassuring consultation during my fever.'),
         ($1, $8, $9, 5, 'Thorough preventive cardiac checkup with zero wait time.'),
         ($10, $11, $12, 4, 'Helpful physiotherapy plan for knee pain.')`,
      [
        doctorIds[0], patientIds[0], appointmentIds[0],
        doctorIds[1], appointmentIds[1],
        doctorIds[4], appointmentIds[2],
        patientIds[1], appointmentIds[3],
        doctorIds[3], patientIds[2], appointmentIds[4],
      ]
    );

    await client.query('COMMIT');
    console.log('Seed completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = seed;
