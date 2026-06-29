import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Navbar }      from './components/layout/Navbar';
import { Footer }      from './components/layout/Footer';
import { CartSidebar } from './components/layout/CartSidebar';
import { Home }        from './pages/Home';
import { Menu }        from './pages/Menu';
import { Cart }        from './pages/Cart';
import { Checkout }         from './pages/Checkout';
import { OrderStatus }      from './pages/OrderStatus';
import { Login }            from './pages/Login';
import { OrderConfirmation }    from './pages/OrderConfirmation';
import { RestaurantLogin }      from './pages/restaurant/Login';
import { RestaurantDashboard }  from './pages/restaurant/Dashboard';

// Inner component so useLocation is inside <BrowserRouter>
function AppShell() {
  const location = useLocation();

  // Restaurant sub-app: completely separate layout (no Navbar/Footer/Cart)
  if (location.pathname.startsWith('/restaurant')) {
    return (
      <Routes>
        <Route path="/restaurant/login"     element={<RestaurantLogin />} />
        <Route path="/restaurant/dashboard" element={<RestaurantDashboard />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-body">
      <Navbar />
      <CartSidebar />

      {/* key triggers unmount→remount → CSS animate-fade-in fires */}
      <main key={location.pathname} className="animate-fade-in">
        <Routes>
          <Route path="/"             element={<Home />} />
          <Route path="/menu"         element={<Menu />} />
          <Route path="/cart"         element={<Cart />} />
          <Route path="/checkout"     element={<Checkout />} />
          <Route path="/order-status" element={<OrderStatus />} />
          <Route path="/login"              element={<Login />} />
          <Route path="/order-confirmation" element={<OrderConfirmation />} />
        </Routes>
      </main>

      <Footer />

      <Toaster
        position="top-right"
        gutter={8}
        toastOptions={{
          duration: 2500,
          style: {
            background: '#18181b',
            color:       '#f4f4f5',
            border:      '1px solid #3f3f46',
            borderRadius: '12px',
            fontSize:    '14px',
            padding:     '10px 14px',
          },
          success: {
            iconTheme: { primary: '#f59e0b', secondary: '#18181b' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#18181b' },
          },
        }}
      />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
