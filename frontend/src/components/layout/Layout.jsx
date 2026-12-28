import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { PageLoader } from '../ui/Spinner';
import Toasts from '../ui/Toasts';
import ColdStartNotice from './ColdStartNotice';
import Footer from './Footer';
import Navbar from './Navbar';

export default function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3"
      >
        Aller au contenu
      </a>
      <Navbar />
      <ColdStartNotice />
      <main id="contenu" tabIndex={-1} className="grow outline-none">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <Toasts />
    </div>
  );
}

export function PageContainer({ narrow = false, children }) {
  return (
    <div className={`mx-auto px-4 py-8 sm:py-12 ${narrow ? 'max-w-3xl' : 'max-w-6xl'}`}>
      {children}
    </div>
  );
}
