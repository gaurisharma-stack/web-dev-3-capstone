import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { cart, wishIds } = useShop();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const nav = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    nav(`/products${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
    setOpen(false);
  };
  const link = ({ isActive }) => `text-sm font-semibold ${isActive ? 'text-ink' : 'text-mute hover:text-ink'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link to="/" className="font-display text-2xl font-bold tracking-tight">Kaarigar</Link>

        <nav className="ml-4 hidden items-center gap-5 md:flex">
          <NavLink to="/products" className={link}>Shop</NavLink>
          {user && <NavLink to="/orders" className={link}>My orders</NavLink>}
          {isAdmin && <NavLink to="/admin" className={link}>Admin</NavLink>}
        </nav>

        <form onSubmit={submit} className="relative ml-auto hidden max-w-xs flex-1 md:block" role="search">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input className="input pl-9" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link to="/wishlist" className="relative rounded-md p-2 hover:bg-white" aria-label="Wishlist">
            <Heart size={20} />
            {wishIds.length > 0 && <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-turmeric" />}
          </Link>
          <Link to="/cart" className="relative rounded-md p-2 hover:bg-white" aria-label={`Cart, ${cart.count} items`}>
            <ShoppingBag size={20} />
            {cart.count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-xs font-semibold text-white">{cart.count}</span>
            )}
          </Link>
          {user ? (
            <div className="hidden items-center gap-1 md:flex">
              <Link to="/profile" className="flex items-center gap-1.5 rounded-md px-2 py-2 text-sm font-semibold hover:bg-white"><User size={18} />{user.name.split(' ')[0]}</Link>
              <button onClick={logout} className="btn-ghost py-1.5">Log out</button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="btn-ghost py-1.5">Log in</Link>
              <Link to="/register" className="btn-primary py-1.5">Sign up</Link>
            </div>
          )}
          <button className="rounded-md p-2 hover:bg-white md:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-paper px-4 pb-4 pt-3 md:hidden">
          <form onSubmit={submit} className="mb-3"><input className="input" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" /></form>
          <div className="flex flex-col gap-3" onClick={() => setOpen(false)}>
            <Link to="/products" className="font-semibold">Shop</Link>
            {user && <Link to="/orders" className="font-semibold">My orders</Link>}
            {user && <Link to="/profile" className="font-semibold">Profile</Link>}
            {isAdmin && <Link to="/admin" className="font-semibold">Admin</Link>}
            {user ? <button onClick={logout} className="text-left font-semibold text-madder">Log out</button> : (
              <><Link to="/login" className="font-semibold">Log in</Link><Link to="/register" className="font-semibold">Sign up</Link></>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
