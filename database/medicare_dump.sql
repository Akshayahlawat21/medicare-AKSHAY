--
-- PostgreSQL database dump
--

\restrict hC8ci1xnrcSflTcRNSdRC3FtJLTBFGoLAwicOpgpdGAQtVmIcPiFKhv0XYW8Zlp

-- Dumped from database version 16.16
-- Dumped by pg_dump version 16.16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.reviews DROP CONSTRAINT IF EXISTS reviews_patient_id_fkey;
ALTER TABLE IF EXISTS ONLY public.reviews DROP CONSTRAINT IF EXISTS reviews_doctor_id_fkey;
ALTER TABLE IF EXISTS ONLY public.reviews DROP CONSTRAINT IF EXISTS reviews_appointment_id_fkey;
ALTER TABLE IF EXISTS ONLY public.prescriptions DROP CONSTRAINT IF EXISTS prescriptions_patient_id_fkey;
ALTER TABLE IF EXISTS ONLY public.prescriptions DROP CONSTRAINT IF EXISTS prescriptions_doctor_id_fkey;
ALTER TABLE IF EXISTS ONLY public.prescriptions DROP CONSTRAINT IF EXISTS prescriptions_appointment_id_fkey;
ALTER TABLE IF EXISTS ONLY public.prescription_items DROP CONSTRAINT IF EXISTS prescription_items_prescription_id_fkey;
ALTER TABLE IF EXISTS ONLY public.prescription_items DROP CONSTRAINT IF EXISTS prescription_items_medicine_id_fkey;
ALTER TABLE IF EXISTS ONLY public.patients DROP CONSTRAINT IF EXISTS patients_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.orders DROP CONSTRAINT IF EXISTS orders_prescription_id_fkey;
ALTER TABLE IF EXISTS ONLY public.orders DROP CONSTRAINT IF EXISTS orders_patient_id_fkey;
ALTER TABLE IF EXISTS ONLY public.order_items DROP CONSTRAINT IF EXISTS order_items_order_id_fkey;
ALTER TABLE IF EXISTS ONLY public.order_items DROP CONSTRAINT IF EXISTS order_items_medicine_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lab_bookings DROP CONSTRAINT IF EXISTS lab_bookings_prescription_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lab_bookings DROP CONSTRAINT IF EXISTS lab_bookings_patient_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lab_bookings DROP CONSTRAINT IF EXISTS lab_bookings_lab_test_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lab_bookings DROP CONSTRAINT IF EXISTS lab_bookings_doctor_id_fkey;
ALTER TABLE IF EXISTS ONLY public.doctors DROP CONSTRAINT IF EXISTS doctors_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.appointments DROP CONSTRAINT IF EXISTS appointments_patient_id_fkey;
ALTER TABLE IF EXISTS ONLY public.appointments DROP CONSTRAINT IF EXISTS appointments_doctor_id_fkey;
DROP INDEX IF EXISTS public.idx_users_role;
DROP INDEX IF EXISTS public.idx_users_email_lower;
DROP INDEX IF EXISTS public.idx_reviews_doctor;
DROP INDEX IF EXISTS public.idx_prescriptions_patient;
DROP INDEX IF EXISTS public.idx_prescriptions_doctor;
DROP INDEX IF EXISTS public.idx_prescription_items_rx;
DROP INDEX IF EXISTS public.idx_orders_status;
DROP INDEX IF EXISTS public.idx_orders_patient;
DROP INDEX IF EXISTS public.idx_order_items_order;
DROP INDEX IF EXISTS public.idx_medicines_stock;
DROP INDEX IF EXISTS public.idx_medicines_name;
DROP INDEX IF EXISTS public.idx_medicines_category;
DROP INDEX IF EXISTS public.idx_lab_bookings_status;
DROP INDEX IF EXISTS public.idx_lab_bookings_patient;
DROP INDEX IF EXISTS public.idx_doctors_specialization;
DROP INDEX IF EXISTS public.idx_doctors_available;
DROP INDEX IF EXISTS public.idx_appointments_unique_active_slot;
DROP INDEX IF EXISTS public.idx_appointments_status;
DROP INDEX IF EXISTS public.idx_appointments_patient_date;
DROP INDEX IF EXISTS public.idx_appointments_patient_active_slot;
DROP INDEX IF EXISTS public.idx_appointments_doctor_date;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_email_key;
ALTER TABLE IF EXISTS ONLY public.reviews DROP CONSTRAINT IF EXISTS reviews_pkey;
ALTER TABLE IF EXISTS ONLY public.reviews DROP CONSTRAINT IF EXISTS reviews_appointment_id_key;
ALTER TABLE IF EXISTS ONLY public.prescriptions DROP CONSTRAINT IF EXISTS prescriptions_pkey;
ALTER TABLE IF EXISTS ONLY public.prescriptions DROP CONSTRAINT IF EXISTS prescriptions_appointment_id_key;
ALTER TABLE IF EXISTS ONLY public.prescription_items DROP CONSTRAINT IF EXISTS prescription_items_pkey;
ALTER TABLE IF EXISTS ONLY public.patients DROP CONSTRAINT IF EXISTS patients_user_id_key;
ALTER TABLE IF EXISTS ONLY public.patients DROP CONSTRAINT IF EXISTS patients_pkey;
ALTER TABLE IF EXISTS ONLY public.orders DROP CONSTRAINT IF EXISTS orders_pkey;
ALTER TABLE IF EXISTS ONLY public.order_items DROP CONSTRAINT IF EXISTS order_items_pkey;
ALTER TABLE IF EXISTS ONLY public.medicines DROP CONSTRAINT IF EXISTS medicines_pkey;
ALTER TABLE IF EXISTS ONLY public.lab_tests DROP CONSTRAINT IF EXISTS lab_tests_pkey;
ALTER TABLE IF EXISTS ONLY public.lab_bookings DROP CONSTRAINT IF EXISTS lab_bookings_pkey;
ALTER TABLE IF EXISTS ONLY public.doctors DROP CONSTRAINT IF EXISTS doctors_user_id_key;
ALTER TABLE IF EXISTS ONLY public.doctors DROP CONSTRAINT IF EXISTS doctors_pkey;
ALTER TABLE IF EXISTS ONLY public.appointments DROP CONSTRAINT IF EXISTS appointments_pkey;
ALTER TABLE IF EXISTS public.users ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.reviews ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.prescriptions ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.prescription_items ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.patients ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.orders ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.order_items ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.medicines ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.lab_tests ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.lab_bookings ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.doctors ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.appointments ALTER COLUMN id DROP DEFAULT;
DROP SEQUENCE IF EXISTS public.users_id_seq;
DROP TABLE IF EXISTS public.users;
DROP SEQUENCE IF EXISTS public.reviews_id_seq;
DROP TABLE IF EXISTS public.reviews;
DROP SEQUENCE IF EXISTS public.prescriptions_id_seq;
DROP TABLE IF EXISTS public.prescriptions;
DROP SEQUENCE IF EXISTS public.prescription_items_id_seq;
DROP TABLE IF EXISTS public.prescription_items;
DROP SEQUENCE IF EXISTS public.patients_id_seq;
DROP TABLE IF EXISTS public.patients;
DROP SEQUENCE IF EXISTS public.orders_id_seq;
DROP TABLE IF EXISTS public.orders;
DROP SEQUENCE IF EXISTS public.order_items_id_seq;
DROP TABLE IF EXISTS public.order_items;
DROP SEQUENCE IF EXISTS public.medicines_id_seq;
DROP TABLE IF EXISTS public.medicines;
DROP SEQUENCE IF EXISTS public.lab_tests_id_seq;
DROP TABLE IF EXISTS public.lab_tests;
DROP SEQUENCE IF EXISTS public.lab_bookings_id_seq;
DROP TABLE IF EXISTS public.lab_bookings;
DROP SEQUENCE IF EXISTS public.doctors_id_seq;
DROP TABLE IF EXISTS public.doctors;
DROP SEQUENCE IF EXISTS public.appointments_id_seq;
DROP TABLE IF EXISTS public.appointments;
SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: appointments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.appointments (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    doctor_id integer NOT NULL,
    appointment_date date NOT NULL,
    slot_time time without time zone NOT NULL,
    reason text NOT NULL,
    status character varying(20) DEFAULT 'CONFIRMED'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT appointments_status_check CHECK (((status)::text = ANY ((ARRAY['CONFIRMED'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying, 'NO_SHOW'::character varying])::text[])))
);


ALTER TABLE public.appointments OWNER TO postgres;

--
-- Name: appointments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.appointments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.appointments_id_seq OWNER TO postgres;

--
-- Name: appointments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.appointments_id_seq OWNED BY public.appointments.id;


--
-- Name: doctors; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.doctors (
    id integer NOT NULL,
    user_id integer NOT NULL,
    specialization character varying(100) NOT NULL,
    qualifications character varying(200) NOT NULL,
    experience_years integer DEFAULT 1 NOT NULL,
    consultation_fee numeric(10,2) DEFAULT 500.00 NOT NULL,
    rating numeric(3,2) DEFAULT 4.50 NOT NULL,
    bio text DEFAULT ''::text,
    timings jsonb DEFAULT '{"endTime": "17:00", "breakEnd": "14:00", "startTime": "09:00", "weeklyOff": "Sun", "breakStart": "13:00", "slotMinutes": 30, "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}'::jsonb NOT NULL,
    is_available boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT doctors_consultation_fee_check CHECK ((consultation_fee >= (0)::numeric)),
    CONSTRAINT doctors_experience_years_check CHECK ((experience_years >= 0)),
    CONSTRAINT doctors_rating_check CHECK (((rating >= (0)::numeric) AND (rating <= (5)::numeric)))
);


ALTER TABLE public.doctors OWNER TO postgres;

--
-- Name: doctors_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.doctors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.doctors_id_seq OWNER TO postgres;

--
-- Name: doctors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.doctors_id_seq OWNED BY public.doctors.id;


--
-- Name: lab_bookings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lab_bookings (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    lab_test_id integer NOT NULL,
    doctor_id integer,
    prescription_id integer,
    booking_date date NOT NULL,
    status character varying(30) DEFAULT 'BOOKED'::character varying NOT NULL,
    report_url text,
    notes text DEFAULT ''::text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT lab_bookings_status_check CHECK (((status)::text = ANY ((ARRAY['BOOKED'::character varying, 'SAMPLE_COLLECTED'::character varying, 'REPORT_READY'::character varying])::text[])))
);


ALTER TABLE public.lab_bookings OWNER TO postgres;

--
-- Name: lab_bookings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lab_bookings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lab_bookings_id_seq OWNER TO postgres;

--
-- Name: lab_bookings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lab_bookings_id_seq OWNED BY public.lab_bookings.id;


--
-- Name: lab_tests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lab_tests (
    id integer NOT NULL,
    name character varying(150) NOT NULL,
    description text DEFAULT ''::text,
    price numeric(10,2) NOT NULL,
    turnaround_hours integer DEFAULT 24 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT lab_tests_price_check CHECK ((price >= (0)::numeric)),
    CONSTRAINT lab_tests_turnaround_hours_check CHECK ((turnaround_hours >= 1))
);


ALTER TABLE public.lab_tests OWNER TO postgres;

--
-- Name: lab_tests_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lab_tests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lab_tests_id_seq OWNER TO postgres;

--
-- Name: lab_tests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lab_tests_id_seq OWNED BY public.lab_tests.id;


--
-- Name: medicines; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.medicines (
    id integer NOT NULL,
    name character varying(150) NOT NULL,
    category character varying(80) NOT NULL,
    description text DEFAULT ''::text,
    price numeric(10,2) NOT NULL,
    stock integer DEFAULT 0 NOT NULL,
    expiry_date date NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT medicines_price_check CHECK ((price >= (0)::numeric)),
    CONSTRAINT medicines_stock_check CHECK ((stock >= 0))
);


ALTER TABLE public.medicines OWNER TO postgres;

--
-- Name: medicines_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.medicines_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.medicines_id_seq OWNER TO postgres;

--
-- Name: medicines_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.medicines_id_seq OWNED BY public.medicines.id;


--
-- Name: order_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.order_items (
    id integer NOT NULL,
    order_id integer NOT NULL,
    medicine_id integer NOT NULL,
    qty integer NOT NULL,
    price numeric(10,2) NOT NULL,
    CONSTRAINT order_items_price_check CHECK ((price >= (0)::numeric)),
    CONSTRAINT order_items_qty_check CHECK ((qty >= 1))
);


ALTER TABLE public.order_items OWNER TO postgres;

--
-- Name: order_items_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.order_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.order_items_id_seq OWNER TO postgres;

--
-- Name: order_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.order_items_id_seq OWNED BY public.order_items.id;


--
-- Name: orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.orders (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    prescription_id integer,
    total_amount numeric(10,2) NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    shipping_address text DEFAULT ''::text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT orders_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'DELIVERED'::character varying, 'CANCELLED'::character varying])::text[]))),
    CONSTRAINT orders_total_amount_check CHECK ((total_amount >= (0)::numeric))
);


ALTER TABLE public.orders OWNER TO postgres;

--
-- Name: orders_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.orders_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.orders_id_seq OWNER TO postgres;

--
-- Name: orders_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.orders_id_seq OWNED BY public.orders.id;


--
-- Name: patients; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.patients (
    id integer NOT NULL,
    user_id integer NOT NULL,
    age integer,
    gender character varying(20),
    blood_group character varying(10),
    address text DEFAULT ''::text,
    allergies text DEFAULT 'None'::text,
    emergency_contact character varying(100) DEFAULT ''::character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT patients_age_check CHECK (((age IS NULL) OR ((age >= 0) AND (age <= 130)))),
    CONSTRAINT patients_gender_check CHECK (((gender IS NULL) OR ((gender)::text = ANY ((ARRAY['Male'::character varying, 'Female'::character varying, 'Other'::character varying])::text[]))))
);


ALTER TABLE public.patients OWNER TO postgres;

--
-- Name: patients_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.patients_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.patients_id_seq OWNER TO postgres;

--
-- Name: patients_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.patients_id_seq OWNED BY public.patients.id;


--
-- Name: prescription_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.prescription_items (
    id integer NOT NULL,
    prescription_id integer NOT NULL,
    medicine_id integer NOT NULL,
    dose character varying(100) NOT NULL,
    frequency character varying(100) NOT NULL,
    duration character varying(100) NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT prescription_items_quantity_check CHECK ((quantity >= 1))
);


ALTER TABLE public.prescription_items OWNER TO postgres;

--
-- Name: prescription_items_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.prescription_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.prescription_items_id_seq OWNER TO postgres;

--
-- Name: prescription_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.prescription_items_id_seq OWNED BY public.prescription_items.id;


--
-- Name: prescriptions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.prescriptions (
    id integer NOT NULL,
    appointment_id integer NOT NULL,
    doctor_id integer NOT NULL,
    patient_id integer NOT NULL,
    notes text DEFAULT ''::text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.prescriptions OWNER TO postgres;

--
-- Name: prescriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.prescriptions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.prescriptions_id_seq OWNER TO postgres;

--
-- Name: prescriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.prescriptions_id_seq OWNED BY public.prescriptions.id;


--
-- Name: reviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.reviews (
    id integer NOT NULL,
    doctor_id integer NOT NULL,
    patient_id integer NOT NULL,
    appointment_id integer,
    rating integer NOT NULL,
    comment text DEFAULT ''::text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


ALTER TABLE public.reviews OWNER TO postgres;

--
-- Name: reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.reviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reviews_id_seq OWNER TO postgres;

--
-- Name: reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.reviews_id_seq OWNED BY public.reviews.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name character varying(120) NOT NULL,
    email character varying(160) NOT NULL,
    password_hash character varying(255) NOT NULL,
    phone character varying(20) NOT NULL,
    role character varying(20) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['ADMIN'::character varying, 'DOCTOR'::character varying, 'PATIENT'::character varying, 'PHARMACIST'::character varying])::text[])))
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: appointments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments ALTER COLUMN id SET DEFAULT nextval('public.appointments_id_seq'::regclass);


--
-- Name: doctors id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doctors ALTER COLUMN id SET DEFAULT nextval('public.doctors_id_seq'::regclass);


--
-- Name: lab_bookings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings ALTER COLUMN id SET DEFAULT nextval('public.lab_bookings_id_seq'::regclass);


--
-- Name: lab_tests id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_tests ALTER COLUMN id SET DEFAULT nextval('public.lab_tests_id_seq'::regclass);


--
-- Name: medicines id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medicines ALTER COLUMN id SET DEFAULT nextval('public.medicines_id_seq'::regclass);


--
-- Name: order_items id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items ALTER COLUMN id SET DEFAULT nextval('public.order_items_id_seq'::regclass);


--
-- Name: orders id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders ALTER COLUMN id SET DEFAULT nextval('public.orders_id_seq'::regclass);


--
-- Name: patients id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients ALTER COLUMN id SET DEFAULT nextval('public.patients_id_seq'::regclass);


--
-- Name: prescription_items id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items ALTER COLUMN id SET DEFAULT nextval('public.prescription_items_id_seq'::regclass);


--
-- Name: prescriptions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions ALTER COLUMN id SET DEFAULT nextval('public.prescriptions_id_seq'::regclass);


--
-- Name: reviews id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews ALTER COLUMN id SET DEFAULT nextval('public.reviews_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: appointments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.appointments (id, patient_id, doctor_id, appointment_date, slot_time, reason, status, created_at, updated_at) FROM stdin;
1	1	1	2026-12-03	10:00:00	Chest tightness & BP evaluation	COMPLETED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
2	1	2	2026-12-04	11:00:00	Recurring skin rash on forearm	COMPLETED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
3	1	5	2026-12-05	10:30:00	Fever & persistent cough since 3 days	COMPLETED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
4	2	1	2026-12-05	11:30:00	Annual cardiac wellness checkup	COMPLETED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
5	3	4	2026-12-05	15:00:00	Right knee joint pain while climbing stairs	COMPLETED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
6	4	3	2026-12-07	10:00:00	Pediatric consultation & vaccination review	COMPLETED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
7	5	6	2026-12-07	11:30:00	Frequent morning migraines	COMPLETED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
8	3	1	2026-12-07	16:00:00	Follow-up ECG review	CANCELLED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
9	4	5	2026-12-05	14:30:00	General weakness & fatigue	NO_SHOW	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
10	2	1	2026-12-08	10:00:00	Seasonal fever & palpitations	CONFIRMED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
11	3	1	2026-12-08	11:00:00	Hypertension BP review	CONFIRMED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
12	4	1	2026-12-08	15:30:00	Lab report & lipid profile review	CONFIRMED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
13	1	1	2026-12-09	10:00:00	Follow-up cardiology consultation	CONFIRMED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
14	1	5	2026-12-10	11:30:00	General health checkup	CONFIRMED	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: doctors; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.doctors (id, user_id, specialization, qualifications, experience_years, consultation_fee, rating, bio, timings, is_available, created_at, updated_at) FROM stdin;
1	3	Cardiologist	MBBS, MD (Medicine), DM (Cardiology)	14	800.00	4.90	Senior Interventional Cardiologist specializing in preventive cardiology, hypertension, ECG/Echo evaluation, and heart failure management.	{"endTime": "17:30", "breakEnd": "14:00", "startTime": "09:30", "weeklyOff": "Sun", "breakStart": "13:00", "slotMinutes": 30, "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
2	4	Dermatologist	MBBS, MD (DVL)	9	600.00	4.70	Consultant Dermatologist treating eczema, psoriasis, acne, allergies, and clinical cosmetology.	{"endTime": "18:00", "breakEnd": "14:30", "startTime": "10:00", "weeklyOff": "Sun", "breakStart": "13:30", "slotMinutes": 30, "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
3	5	Pediatrician	MBBS, MD (Pediatrics)	12	700.00	4.80	Child specialist focused on pediatric nutrition, immunization schedules, newborn care, and childhood respiratory care.	{"endTime": "16:30", "breakEnd": "14:00", "startTime": "09:00", "weeklyOff": "Sun", "breakStart": "13:00", "slotMinutes": 30, "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
4	6	Orthopedic	MBBS, MS (Orthopedics)	11	900.00	4.60	Orthopedic & sports injury surgeon with expertise in joint pain, spine care, arthroscopy, and fracture rehabilitation.	{"endTime": "17:00", "breakEnd": "14:00", "startTime": "09:30", "weeklyOff": "Sun", "breakStart": "13:00", "slotMinutes": 30, "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
5	7	General Physician	MBBS, DNB (Family Medicine)	7	500.00	4.80	Primary care physician managing fever, viral infections, diabetes, thyroid disorders, and routine preventive checkups.	{"endTime": "18:00", "breakEnd": "14:00", "startTime": "09:00", "weeklyOff": "Sun", "breakStart": "13:00", "slotMinutes": 30, "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
6	8	Neurologist	MBBS, MD, DM (Neurology)	15	1000.00	4.90	Senior Neurologist specializing in migraines, epilepsy, stroke recovery, neuropathy, and movement disorders.	{"endTime": "17:00", "breakEnd": "14:30", "startTime": "10:00", "weeklyOff": "Wed", "breakStart": "13:30", "slotMinutes": 30, "workingDays": ["Mon", "Tue", "Thu", "Fri", "Sat"]}	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: lab_bookings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lab_bookings (id, patient_id, lab_test_id, doctor_id, prescription_id, booking_date, status, report_url, notes, created_at, updated_at) FROM stdin;
1	1	2	1	1	2026-12-04	REPORT_READY	/api/lab-bookings/1/report	LDL 108 mg/dL, HDL 52 mg/dL, Triglycerides 132 mg/dL — Within optimal range.	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
2	1	1	5	3	2026-12-05	REPORT_READY	/api/lab-bookings/2/report	Hemoglobin 13.2 g/dL, WBC 6,800/mcL, Platelets 2.4L — Normal findings.	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
3	1	3	1	\N	2026-12-08	SAMPLE_COLLECTED	\N	Fasting sample collected at 08:30 AM.	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
4	2	5	\N	\N	2026-12-08	BOOKED	\N	Routine screening	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: lab_tests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lab_tests (id, name, description, price, turnaround_hours, is_active, created_at) FROM stdin;
1	Complete Blood Count (CBC)	Evaluates red/white blood cells, hemoglobin, and platelets.	450.00	12	t	2026-12-08 16:58:36.656679+05:30
2	Lipid Profile	Measures total cholesterol, HDL, LDL, and triglycerides.	750.00	24	t	2026-12-08 16:58:36.656679+05:30
3	HbA1c (Glycated Hemoglobin)	3-month average blood glucose control indicator.	600.00	18	t	2026-12-08 16:58:36.656679+05:30
4	Liver Function Test (LFT)	Checks SGOT, SGPT, bilirubin, and liver enzyme levels.	800.00	24	t	2026-12-08 16:58:36.656679+05:30
5	Thyroid Profile (T3, T4, TSH)	Comprehensive thyroid gland hormone panel.	650.00	24	t	2026-12-08 16:58:36.656679+05:30
6	Vitamin D Total (25-OH)	Detects Vitamin D deficiency and bone health status.	1100.00	36	t	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: medicines; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.medicines (id, name, category, description, price, stock, expiry_date, is_active, created_at, updated_at) FROM stdin;
1	Paracetamol 650mg	Analgesic	Fever and mild-to-moderate pain relief tablets (Strip of 15)	32.00	120	2028-02-01	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
2	Cetirizine 10mg	Antihistamine	Once-daily allergy & cold symptom relief	18.00	8	2027-12-08	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
3	Azithromycin 250mg	Antibiotic	Broad-spectrum macrolide antibiotic (Pack of 6)	145.00	0	2027-10-04	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
4	Vitamin C 500mg	Supplement	Chewable ascorbic acid immunity tablets	45.00	95	2028-04-21	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
5	Omeprazole 20mg	Gastro	Proton pump inhibitor for acidity & GERD	64.00	62	2027-12-23	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
6	Atorvastatin 10mg	Cardiac	Cholesterol lowering statin tablet	110.00	48	2028-01-22	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
7	Amlodipine 5mg	Cardiac	Calcium channel blocker for blood pressure	52.00	74	2028-01-02	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
8	Metformin 500mg	Diabetes	First-line oral glycemic control tablet	38.00	110	2028-03-02	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
9	Amoxicillin 500mg	Antibiotic	Penicillin-class capsule for bacterial infections	89.00	6	2027-08-15	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
10	Ibuprofen 400mg	Analgesic	NSAID for inflammation and joint pain	28.00	85	2027-10-24	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
11	Montelukast 10mg	Respiratory	Leukotriene receptor antagonist for asthma & rhinitis	135.00	42	2027-09-24	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
12	Pantoprazole 40mg	Gastro	Gastric acid reducer before breakfast	78.00	56	2027-12-03	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
13	Vitamin D3 60000 IU	Supplement	Weekly cholecalciferol softgel capsules	160.00	34	2028-02-11	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
14	Diclofenac Gel 30g	Topical	Topical pain relief gel for sprains and arthritis	95.00	29	2027-09-09	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
15	ORS Electrolyte Sachet	Hydration	WHO-formula oral rehydration salts	22.00	140	2028-05-11	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
16	Cough Expectorant Syrup	Respiratory	Mucolytic syrup 100ml (Expired batch)	85.00	14	2026-10-24	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.order_items (id, order_id, medicine_id, qty, price) FROM stdin;
1	1	1	10	32.00
2	1	2	5	18.00
3	1	5	5	64.00
4	2	10	10	28.00
5	2	14	1	95.00
6	2	11	1	135.00
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.orders (id, patient_id, prescription_id, total_amount, status, shipping_address, created_at, updated_at) FROM stdin;
1	1	3	730.00	DELIVERED	14 Indiranagar, Bengaluru 560038	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
2	3	4	510.00	PENDING	8 Jayanagar, Bengaluru	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: patients; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.patients (id, user_id, age, gender, blood_group, address, allergies, emergency_contact, created_at, updated_at) FROM stdin;
1	9	28	Female	B+	14 Indiranagar, Bengaluru 560038	Penicillin	Rajesh Patel - 9822220099	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
2	10	34	Male	O+	42 Koramangala 4th Block, Bengaluru	None	Neha Sharma - 9822220098	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
3	11	45	Male	A+	8 Jayanagar, Bengaluru	Sulfa drugs	Anjali Mehta - 9822220097	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
4	12	31	Female	AB+	21 HSR Layout, Bengaluru	Dust mites	Karthik Reddy - 9822220096	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
5	13	52	Male	O-	55 Whitefield, Bengaluru	None	Sunita Verma - 9822220095	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: prescription_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.prescription_items (id, prescription_id, medicine_id, dose, frequency, duration, quantity, is_deleted, created_at) FROM stdin;
1	1	6	1 tab	Once at night	30 days	30	f	2026-12-08 16:58:36.656679+05:30
2	1	7	1 tab	Once daily morning	30 days	30	f	2026-12-08 16:58:36.656679+05:30
3	2	2	1 tab	Once at night	7 days	7	f	2026-12-08 16:58:36.656679+05:30
4	2	4	1 tab	Once daily	15 days	15	f	2026-12-08 16:58:36.656679+05:30
5	3	1	1 tab	Twice daily after food	5 days	10	f	2026-12-08 16:58:36.656679+05:30
6	3	2	1 tab	Once at night	5 days	5	f	2026-12-08 16:58:36.656679+05:30
7	3	5	1 cap	Before breakfast	5 days	5	f	2026-12-08 16:58:36.656679+05:30
8	4	10	1 tab	Twice daily after meals	5 days	10	f	2026-12-08 16:58:36.656679+05:30
9	4	14	Apply thinly	Twice daily	10 days	1	f	2026-12-08 16:58:36.656679+05:30
10	4	13	1 cap	Once weekly	8 weeks	8	f	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: prescriptions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.prescriptions (id, appointment_id, doctor_id, patient_id, notes, created_at, updated_at) FROM stdin;
1	1	1	1	Monitor blood pressure morning and evening for 7 days. Low-sodium diet advised.	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
2	2	2	1	Avoid harsh soaps. Apply mild moisturizer twice daily.	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
3	3	5	1	Drink warm water and rest well. Return if fever persists beyond 3 days.	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
4	5	4	3	Physiotherapy exercises twice daily. Avoid squatting for 2 weeks.	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.reviews (id, doctor_id, patient_id, appointment_id, rating, comment, created_at) FROM stdin;
1	1	1	1	5	Dr. Ananya Rao explained my ECG and BP plan very clearly and patiently.	2026-12-08 16:58:36.656679+05:30
2	2	1	2	5	Quick diagnosis and effective skincare prescription.	2026-12-08 16:58:36.656679+05:30
3	5	1	3	5	Very attentive and reassuring consultation during my fever.	2026-12-08 16:58:36.656679+05:30
4	1	2	4	5	Thorough preventive cardiac checkup with zero wait time.	2026-12-08 16:58:36.656679+05:30
5	4	3	5	4	Helpful physiotherapy plan for knee pain.	2026-12-08 16:58:36.656679+05:30
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, name, email, password_hash, phone, role, is_active, created_at, updated_at) FROM stdin;
1	Meera Krishnan	admin@medicare.in	$2a$10$m5X83Ej2F9aQKRhyJ4vSxurBXOVEs3kFk8NVouVqZazMq9gfXIM7W	9800000001	ADMIN	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
2	Suresh Menon	pharma@medicare.in	$2a$10$sckNZLEX3JcmrjUpWhVJzevLT9dDr1.l9aBbxcC6sSz4QuBo6F4ri	9800000002	PHARMACIST	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
3	Dr. Ananya Rao	dr.rao@medicare.in	$2a$10$vDX7xE.5AQQ0RTxHs2SZy.Txnk7vtt34pSNRc9GKk5SVg8dE7eCPC	9811110001	DOCTOR	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
4	Dr. Vikram Khan	dr.khan@medicare.in	$2a$10$vDX7xE.5AQQ0RTxHs2SZy.Txnk7vtt34pSNRc9GKk5SVg8dE7eCPC	9811110002	DOCTOR	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
5	Dr. Meera Iyer	dr.iyer@medicare.in	$2a$10$vDX7xE.5AQQ0RTxHs2SZy.Txnk7vtt34pSNRc9GKk5SVg8dE7eCPC	9811110003	DOCTOR	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
6	Dr. Arjun Nair	dr.nair@medicare.in	$2a$10$vDX7xE.5AQQ0RTxHs2SZy.Txnk7vtt34pSNRc9GKk5SVg8dE7eCPC	9811110004	DOCTOR	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
7	Dr. Kavya Shah	dr.shah@medicare.in	$2a$10$vDX7xE.5AQQ0RTxHs2SZy.Txnk7vtt34pSNRc9GKk5SVg8dE7eCPC	9811110005	DOCTOR	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
8	Dr. Rohit Das	dr.das@medicare.in	$2a$10$vDX7xE.5AQQ0RTxHs2SZy.Txnk7vtt34pSNRc9GKk5SVg8dE7eCPC	9811110006	DOCTOR	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
9	Priya Patel	priya@medicare.in	$2a$10$RFv0dS9ZG4L0dGMMim1LKuNp.LuRJU9QItNQt0poY94T9Xk783p.K	9822220001	PATIENT	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
10	Aarav Sharma	aarav@medicare.in	$2a$10$RFv0dS9ZG4L0dGMMim1LKuNp.LuRJU9QItNQt0poY94T9Xk783p.K	9822220002	PATIENT	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
11	Rohan Mehta	rohan@medicare.in	$2a$10$RFv0dS9ZG4L0dGMMim1LKuNp.LuRJU9QItNQt0poY94T9Xk783p.K	9822220003	PATIENT	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
12	Sneha Reddy	sneha@medicare.in	$2a$10$RFv0dS9ZG4L0dGMMim1LKuNp.LuRJU9QItNQt0poY94T9Xk783p.K	9822220004	PATIENT	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
13	Vikas Verma	vikas@medicare.in	$2a$10$RFv0dS9ZG4L0dGMMim1LKuNp.LuRJU9QItNQt0poY94T9Xk783p.K	9822220005	PATIENT	t	2026-12-08 16:58:36.656679+05:30	2026-12-08 16:58:36.656679+05:30
\.


--
-- Name: appointments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.appointments_id_seq', 14, true);


--
-- Name: doctors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.doctors_id_seq', 6, true);


--
-- Name: lab_bookings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lab_bookings_id_seq', 4, true);


--
-- Name: lab_tests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lab_tests_id_seq', 6, true);


--
-- Name: medicines_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.medicines_id_seq', 16, true);


--
-- Name: order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.order_items_id_seq', 6, true);


--
-- Name: orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.orders_id_seq', 2, true);


--
-- Name: patients_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.patients_id_seq', 5, true);


--
-- Name: prescription_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.prescription_items_id_seq', 10, true);


--
-- Name: prescriptions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.prescriptions_id_seq', 4, true);


--
-- Name: reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.reviews_id_seq', 5, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 13, true);


--
-- Name: appointments appointments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_pkey PRIMARY KEY (id);


--
-- Name: doctors doctors_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_pkey PRIMARY KEY (id);


--
-- Name: doctors doctors_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_user_id_key UNIQUE (user_id);


--
-- Name: lab_bookings lab_bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_pkey PRIMARY KEY (id);


--
-- Name: lab_tests lab_tests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_tests
    ADD CONSTRAINT lab_tests_pkey PRIMARY KEY (id);


--
-- Name: medicines medicines_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medicines
    ADD CONSTRAINT medicines_pkey PRIMARY KEY (id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: patients patients_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_pkey PRIMARY KEY (id);


--
-- Name: patients patients_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_user_id_key UNIQUE (user_id);


--
-- Name: prescription_items prescription_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items
    ADD CONSTRAINT prescription_items_pkey PRIMARY KEY (id);


--
-- Name: prescriptions prescriptions_appointment_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_appointment_id_key UNIQUE (appointment_id);


--
-- Name: prescriptions prescriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_pkey PRIMARY KEY (id);


--
-- Name: reviews reviews_appointment_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_appointment_id_key UNIQUE (appointment_id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_appointments_doctor_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_appointments_doctor_date ON public.appointments USING btree (doctor_id, appointment_date);


--
-- Name: idx_appointments_patient_active_slot; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_appointments_patient_active_slot ON public.appointments USING btree (patient_id, appointment_date, slot_time) WHERE ((status)::text = 'CONFIRMED'::text);


--
-- Name: idx_appointments_patient_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_appointments_patient_date ON public.appointments USING btree (patient_id, appointment_date);


--
-- Name: idx_appointments_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_appointments_status ON public.appointments USING btree (status);


--
-- Name: idx_appointments_unique_active_slot; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_appointments_unique_active_slot ON public.appointments USING btree (doctor_id, appointment_date, slot_time) WHERE ((status)::text <> 'CANCELLED'::text);


--
-- Name: idx_doctors_available; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_doctors_available ON public.doctors USING btree (is_available);


--
-- Name: idx_doctors_specialization; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_doctors_specialization ON public.doctors USING btree (specialization);


--
-- Name: idx_lab_bookings_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_lab_bookings_patient ON public.lab_bookings USING btree (patient_id);


--
-- Name: idx_lab_bookings_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_lab_bookings_status ON public.lab_bookings USING btree (status);


--
-- Name: idx_medicines_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_medicines_category ON public.medicines USING btree (category);


--
-- Name: idx_medicines_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_medicines_name ON public.medicines USING btree (lower((name)::text));


--
-- Name: idx_medicines_stock; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_medicines_stock ON public.medicines USING btree (stock);


--
-- Name: idx_order_items_order; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_order_items_order ON public.order_items USING btree (order_id);


--
-- Name: idx_orders_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_orders_patient ON public.orders USING btree (patient_id);


--
-- Name: idx_orders_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_orders_status ON public.orders USING btree (status);


--
-- Name: idx_prescription_items_rx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_prescription_items_rx ON public.prescription_items USING btree (prescription_id);


--
-- Name: idx_prescriptions_doctor; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_prescriptions_doctor ON public.prescriptions USING btree (doctor_id);


--
-- Name: idx_prescriptions_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_prescriptions_patient ON public.prescriptions USING btree (patient_id);


--
-- Name: idx_reviews_doctor; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_reviews_doctor ON public.reviews USING btree (doctor_id);


--
-- Name: idx_users_email_lower; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_email_lower ON public.users USING btree (lower((email)::text));


--
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_role ON public.users USING btree (role);


--
-- Name: appointments appointments_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE RESTRICT;


--
-- Name: appointments appointments_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE RESTRICT;


--
-- Name: doctors doctors_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: lab_bookings lab_bookings_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE SET NULL;


--
-- Name: lab_bookings lab_bookings_lab_test_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_lab_test_id_fkey FOREIGN KEY (lab_test_id) REFERENCES public.lab_tests(id) ON DELETE RESTRICT;


--
-- Name: lab_bookings lab_bookings_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE RESTRICT;


--
-- Name: lab_bookings lab_bookings_prescription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_prescription_id_fkey FOREIGN KEY (prescription_id) REFERENCES public.prescriptions(id) ON DELETE SET NULL;


--
-- Name: order_items order_items_medicine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_medicine_id_fkey FOREIGN KEY (medicine_id) REFERENCES public.medicines(id) ON DELETE RESTRICT;


--
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: orders orders_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE RESTRICT;


--
-- Name: orders orders_prescription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_prescription_id_fkey FOREIGN KEY (prescription_id) REFERENCES public.prescriptions(id) ON DELETE SET NULL;


--
-- Name: patients patients_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: prescription_items prescription_items_medicine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items
    ADD CONSTRAINT prescription_items_medicine_id_fkey FOREIGN KEY (medicine_id) REFERENCES public.medicines(id) ON DELETE RESTRICT;


--
-- Name: prescription_items prescription_items_prescription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items
    ADD CONSTRAINT prescription_items_prescription_id_fkey FOREIGN KEY (prescription_id) REFERENCES public.prescriptions(id) ON DELETE CASCADE;


--
-- Name: prescriptions prescriptions_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE CASCADE;


--
-- Name: prescriptions prescriptions_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE RESTRICT;


--
-- Name: prescriptions prescriptions_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE RESTRICT;


--
-- Name: reviews reviews_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;


--
-- Name: reviews reviews_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: reviews reviews_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict hC8ci1xnrcSflTcRNSdRC3FtJLTBFGoLAwicOpgpdGAQtVmIcPiFKhv0XYW8Zlp

