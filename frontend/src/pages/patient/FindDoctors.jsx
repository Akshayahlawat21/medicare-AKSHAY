import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, Star, Clock, Stethoscope } from 'lucide-react';
import Layout from '../../components/Layout';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function FindDoctors() {
  const { showToast } = useToast();

  const [doctors, setDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    specialization: 'All',
    minExperience: '',
    minRating: '',
    maxFee: '',
    availability: '',
    sort: 'rating',
    page: 1,
  });

  useEffect(() => {
    api.get('/doctors/specializations').then((res) => {
      setSpecializations(res.data.data || []);
    }).catch(() => {});
  }, []);

  const fetchDoctors = async (overrideFilters = filters) => {
    setLoading(true);
    try {
      const params = {
        page: overrideFilters.page,
        limit: 6,
        sort: overrideFilters.sort,
      };
      if (overrideFilters.search.trim()) params.search = overrideFilters.search.trim();
      if (overrideFilters.specialization !== 'All') params.specialization = overrideFilters.specialization;
      if (overrideFilters.minExperience) params.minExperience = overrideFilters.minExperience;
      if (overrideFilters.minRating) params.minRating = overrideFilters.minRating;
      if (overrideFilters.maxFee) params.maxFee = overrideFilters.maxFee;
      if (overrideFilters.availability) params.availability = overrideFilters.availability;

      const res = await api.get('/doctors', { params });
      setDoctors(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load doctors.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors(filters);
  }, [filters.specialization, filters.sort, filters.availability, filters.page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const updated = { ...filters, page: 1 };
    setFilters(updated);
    fetchDoctors(updated);
  };

  const resetFilters = () => {
    const clean = {
      search: '',
      specialization: 'All',
      minExperience: '',
      minRating: '',
      maxFee: '',
      availability: '',
      sort: 'rating',
      page: 1,
    };
    setFilters(clean);
    fetchDoctors(clean);
  };

  return (
    <Layout title="Find Doctors" subtitle="Search by doctor name, specialization, or symptom (e.g. fever, chest, rash)">
      {/* Search + Sort Bar */}
      <form onSubmit={handleSearchSubmit} className="bg-white rounded-2xl border border-slate-200 p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search by doctor name, specialization, or symptom (e.g. fever)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-brand-500 outline-none"
            />
          </div>
          <select
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value, page: 1 })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="rating">Sort: Highest Rated</option>
            <option value="fee_asc">Sort: Fee Low → High</option>
            <option value="fee_desc">Sort: Fee High → Low</option>
            <option value="experience">Sort: Most Experienced</option>
          </select>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
          >
            Search
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4 mt-4 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Availability</label>
              <select
                value={filters.availability}
                onChange={(e) => setFilters({ ...filters, availability: e.target.value, page: 1 })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">Anytime</option>
                <option value="today">Available Today</option>
                <option value="tomorrow">Available Tomorrow</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Min Experience (yrs)</label>
              <input
                type="number"
                min="0"
                value={filters.minExperience}
                onChange={(e) => setFilters({ ...filters, minExperience: e.target.value })}
                placeholder="e.g. 5"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Min Rating</label>
              <select
                value={filters.minRating}
                onChange={(e) => setFilters({ ...filters, minRating: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">Any</option>
                <option value="4.5">4.5★ & above</option>
                <option value="4.8">4.8★ & above</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Max Fee (₹)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  value={filters.maxFee}
                  onChange={(e) => setFilters({ ...filters, maxFee: e.target.value })}
                  placeholder="e.g. 800"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Specialization Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4">
        <button
          onClick={() => setFilters({ ...filters, specialization: 'All', page: 1 })}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
            filters.specialization === 'All'
              ? 'bg-brand-600 text-white border-brand-600'
              : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'
          }`}
        >
          All Departments
        </button>
        {specializations.map((s) => (
          <button
            key={s.specialization}
            onClick={() => setFilters({ ...filters, specialization: s.specialization, page: 1 })}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
              filters.specialization === s.specialization
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'
            }`}
          >
            {s.specialization} ({s.count})
          </button>
        ))}
      </div>

      {/* Doctor Cards */}
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No doctors found"
          description="Try clearing your search terms or adjusting the fee and availability filters."
          action={
            <button onClick={resetFilters} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
              Show All Doctors
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {doctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-brand-700 text-white flex items-center justify-center font-bold text-base shrink-0">
                      {doc.name
                        .replace(/^Dr\.\s*/i, '')
                        .split(' ')
                        .slice(0, 2)
                        .map((n) => n[0])
                        .join('')}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-base truncate">{doc.name}</h3>
                      <p className="text-sm font-semibold text-brand-700">{doc.specialization}</p>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                        <span>{doc.experience_years} yrs exp</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {Number(doc.rating).toFixed(1)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 mt-3 line-clamp-2">{doc.qualifications}</p>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      Consultation: <span className="text-brand-700">₹{Number(doc.consultation_fee)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-600">
                      <Clock className="w-3.5 h-3.5 text-brand-600" />
                      {doc.next_slot ? doc.next_slot.label : 'No slots soon'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 mt-4">
                  <Link
                    to={`/patient/book/${doc.id}`}
                    className="text-center py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
                  >
                    Book Now
                  </Link>
                  <Link
                    to={`/patient/doctors/${doc.id}`}
                    className="text-center py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                  >
                    View Profile
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            pagination={pagination}
            onPageChange={(newPage) => setFilters({ ...filters, page: newPage })}
          />
        </>
      )}
    </Layout>
  );
}
