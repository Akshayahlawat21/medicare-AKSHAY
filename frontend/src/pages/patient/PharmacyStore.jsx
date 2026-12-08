import { useEffect, useState } from 'react';
import { Pill, Search, ShoppingCart, Trash2, AlertTriangle } from 'lucide-react';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import api from '../../api/client';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function PharmacyStore() {
  const { user } = useAuth();
  const { items: cartItems, prescriptionId, addItem, updateQty, removeItem, clearCart, totalAmount } = useCart();
  const { showToast } = useToast();

  const [tab, setTab] = useState('catalog'); // catalog | orders
  const [medicines, setMedicines] = useState([]);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [placingOrder, setPlacingOrder] = useState(false);

  const loadMedicines = async (p = page) => {
    setLoading(true);
    try {
      const res = await api.get('/medicines', { params: { search, page: p, limit: 8 } });
      setMedicines(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load medicines.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/orders', { params: { page: 1, limit: 20 } });
      setOrders(res.data.data || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load orders.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'catalog') loadMedicines(page);
    else loadOrders();
  }, [tab, page]);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) return;

    setPlacingOrder(true);
    try {
      await api.post('/orders', {
        prescription_id: prescriptionId,
        shipping_address: shippingAddress || user?.address || 'Hospital Pharmacy Pickup',
        items: cartItems.map((i) => ({ medicine_id: i.medicine_id, qty: i.qty })),
      });
      showToast('Order placed! Pharmacy stock decremented.');
      clearCart();
      loadMedicines(page);
      setTab('orders');
    } catch (err) {
      showToast(err.response?.data?.message || 'Order failed.', 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <Layout title="MediCare Pharmacy" subtitle="Order medicines online with real-time stock verification">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${
              tab === 'catalog' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Medicine Catalog
          </button>
          <button
            onClick={() => setTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${
              tab === 'orders' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            My Medicine Orders
          </button>
        </div>

        {tab === 'catalog' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadMedicines(1);
            }}
            className="flex gap-2"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicine..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-brand-500"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
              Search
            </button>
          </form>
        )}
      </div>

      {tab === 'catalog' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Medicine List */}
          <div className="lg:col-span-8">
            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : medicines.length === 0 ? (
              <EmptyState icon={Pill} title="No medicines found" description="Try a different search term." />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {medicines.map((m) => {
                    const blocked = m.is_out_of_stock || m.is_expired;
                    return (
                      <div key={m.id} className="p-4 rounded-2xl border border-slate-200 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-bold text-slate-900 text-sm">{m.name}</h3>
                              <p className="text-xs text-slate-500">{m.category}</p>
                            </div>
                            <span className="font-bold text-brand-700 text-sm">₹{Number(m.price)}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-2 line-clamp-2">{m.description}</p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div>
                            {m.is_expired ? (
                              <StatusBadge status="EXPIRED" label={`Expired (${m.expiry_date})`} />
                            ) : m.is_out_of_stock ? (
                              <StatusBadge status="OUT_OF_STOCK" label="Out of stock" />
                            ) : m.is_low_stock ? (
                              <StatusBadge status="LOW_STOCK" label={`Low stock · ${m.stock}`} />
                            ) : (
                              <StatusBadge status="IN_STOCK" label={`In stock · ${m.stock}`} />
                            )}
                          </div>
                          <button
                            disabled={blocked}
                            onClick={() => {
                              addItem(m, 1);
                              showToast(`Added ${m.name} to cart.`);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition"
                          >
                            {blocked ? 'Unavailable' : 'Add +'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
              </div>
            )}
          </div>

          {/* Cart Panel */}
          <div className="lg:col-span-4">
            <form onSubmit={handleCheckout} className="bg-white rounded-2xl border border-slate-200 p-5 sticky top-24 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-brand-600" /> Cart ({cartItems.length})
                </h2>
                {cartItems.length > 0 && (
                  <button type="button" onClick={clearCart} className="text-xs text-rose-600 hover:underline">
                    Clear
                  </button>
                )}
              </div>

              {cartItems.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  Your cart is empty. Add medicines from the catalog or from your prescriptions.
                </p>
              ) : (
                <>
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {cartItems.map((item) => (
                      <div key={item.medicine_id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                            <p className="text-xs text-slate-500">₹{item.price} each · {item.stock} in stock</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.medicine_id)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateQty(item.medicine_id, item.qty - 1)}
                              className="w-7 h-7 rounded-lg border bg-white text-sm font-bold"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              value={item.qty}
                              onChange={(e) => updateQty(item.medicine_id, Math.max(1, Number(e.target.value)))}
                              className="w-12 text-center py-1 rounded-lg border bg-white text-xs font-semibold"
                            />
                            <button
                              type="button"
                              onClick={() => updateQty(item.medicine_id, item.qty + 1)}
                              className="w-7 h-7 rounded-lg border bg-white text-sm font-bold"
                            >
                              +
                            </button>
                          </div>
                          <span className="text-sm font-bold text-slate-900">
                            ₹{(item.price * item.qty).toFixed(2)}
                          </span>
                        </div>
                        {item.qty > item.stock && (
                          <p className="text-[11px] text-rose-600 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Exceeds stock ({item.stock} available) — backend will reject.
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Delivery Address</label>
                    <input
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="Enter delivery address or Pickup"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-600">Total Amount</span>
                    <span className="text-xl font-extrabold text-brand-700">₹{totalAmount.toFixed(2)}</span>
                  </div>

                  <button
                    type="submit"
                    disabled={placingOrder}
                    className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold transition disabled:opacity-60"
                  >
                    {placingOrder ? 'Processing Order...' : 'Place Order (Simulate Payment)'}
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      ) : loading ? (
        <LoadingSkeleton rows={4} />
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="No orders yet" description="Orders you place will appear here." />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord.id} className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <span className="font-bold text-slate-900">Order #{ord.id}</span>
                  <span className="text-xs text-slate-500 ml-3">{new Date(ord.created_at).toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={ord.status} />
                  <span className="font-bold text-brand-700">₹{Number(ord.total_amount).toFixed(2)}</span>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {ord.items.map((it, idx) => (
                  <span key={idx} className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700">
                    {it.medicine_name} × {it.qty} (₹{Number(it.price)})
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
