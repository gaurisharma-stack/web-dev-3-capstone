import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../services/api';
import { useAuth } from './AuthContext';

// Holds the cart summary and wishlist ids so the navbar badge and heart icons stay in sync everywhere.
const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

const emptyCart = { items: [], count: 0, subtotal: 0, shipping: 0, tax: 0, total: 0 };

export function ShopProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(emptyCart);
  const [wishIds, setWishIds] = useState([]);

  const refresh = useCallback(async () => {
    if (!user) { setCart(emptyCart); setWishIds([]); return; }
    try {
      const [c, w] = await Promise.all([api.get('/cart'), api.get('/wishlist')]);
      setCart(c.data);
      setWishIds(w.data.ids);
    } catch { /* non-critical */ }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const addToCart = async (productId, quantity = 1, variant = '') => {
    try {
      const { data } = await api.post('/cart/items', { productId, quantity, variant });
      setCart(data);
      toast.success('Added to cart');
      return true;
    } catch (e) { toast.error(errMsg(e)); return false; }
  };

  const cartCall = async (fn) => {
    try { const { data } = await fn(); setCart(data); return true; }
    catch (e) { toast.error(errMsg(e)); return false; }
  };
  const updateQty = (itemId, quantity) => cartCall(() => api.patch(`/cart/items/${itemId}`, { quantity }));
  const removeItem = (itemId) => cartCall(() => api.delete(`/cart/items/${itemId}`));

  const toggleWish = async (productId) => {
    if (!user) { toast('Log in to save items to your wishlist'); return false; }
    const has = wishIds.includes(productId);
    try {
      const { data } = has ? await api.delete(`/wishlist/${productId}`) : await api.post(`/wishlist/${productId}`);
      setWishIds(data.ids);
      toast.success(has ? 'Removed from wishlist' : 'Saved to wishlist');
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <ShopContext.Provider value={{ cart, wishIds, refresh, addToCart, updateQty, removeItem, toggleWish }}>
      {children}
    </ShopContext.Provider>
  );
}
