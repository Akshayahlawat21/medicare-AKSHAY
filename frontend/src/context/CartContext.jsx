import { createContext, useContext, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [prescriptionId, setPrescriptionId] = useState(null);

  const addItem = (medicine, qty = 1, rxId = null) => {
    if (rxId) setPrescriptionId(rxId);
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.medicine_id === medicine.id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], qty: updated[idx].qty + qty };
        return updated;
      }
      return [
        ...prev,
        {
          medicine_id: medicine.id,
          name: medicine.name,
          price: Number(medicine.price),
          stock: medicine.stock,
          expiry_date: medicine.expiry_date,
          qty,
        },
      ];
    });
  };

  const updateQty = (medicineId, qty) => {
    if (qty <= 0) {
      removeItem(medicineId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.medicine_id === medicineId ? { ...i, qty } : i))
    );
  };

  const removeItem = (medicineId) => {
    setItems((prev) => prev.filter((i) => i.medicine_id !== medicineId));
  };

  const clearCart = () => {
    setItems([]);
    setPrescriptionId(null);
  };

  const totalAmount = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const totalCount = items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        prescriptionId,
        setPrescriptionId,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalAmount,
        totalCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
