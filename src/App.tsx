import { useState, useEffect } from 'react';
import Landing from './pages/Landing';
import CardViewer from './pages/CardViewer';
import Dashboard from './pages/Dashboard';
import Editor from './pages/Editor';
import Admin from './pages/Admin';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Refunds from './pages/Refunds';
import Contact from './pages/Contact';
import Grievance from './pages/Grievance';
import { supabase } from './lib/supabase';

type Route = 'landing' | 'viewer' | 'dashboard' | 'editor' | 'admin' | 'terms' | 'privacy' | 'refunds' | 'contact' | 'grievance';
type SenderRoute = 'dashboard' | 'editor';

export default function App() {
  const [route, setRoute] = useState<Route>('landing');
  const [sessionChecked, setSessionChecked] = useState(false);
  const [viewSlug, setViewSlug] = useState<string | null>(null);
  const [requestedRoute, setRequestedRoute] = useState<SenderRoute | null>(null);

  useEffect(() => {
    const path = window.location.pathname;
    const returnTo = new URLSearchParams(window.location.search).get('returnTo');
    const senderRoute: SenderRoute | null =
      path === '/dashboard'
        ? 'dashboard'
        : path === '/editor'
          ? 'editor'
          : path === '/' && (returnTo === 'dashboard' || returnTo === 'editor')
            ? returnTo
            : null;
    const match = path.match(/^\/c\/([a-zA-Z0-9_-]+)$/);
    if (match) {
      setViewSlug(match[1]);
      setRoute('viewer');
      setSessionChecked(true);
      return;
    }
    if (path === '/admin') { setRoute('admin'); setSessionChecked(true); return; }
    if (path === '/terms') { setRoute('terms'); setSessionChecked(true); return; }
    if (path === '/privacy') { setRoute('privacy'); setSessionChecked(true); return; }
    if (path === '/refunds') { setRoute('refunds'); setSessionChecked(true); return; }
    if (path === '/contact') { setRoute('contact'); setSessionChecked(true); return; }
    if (path === '/grievance') { setRoute('grievance'); setSessionChecked(true); return; }
    if (senderRoute) setRequestedRoute(senderRoute);

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setRoute(senderRoute || 'dashboard');
      }
      setSessionChecked(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setRoute(senderRoute || 'dashboard');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (!sessionChecked) return null;

  return (
    <div className="min-h-dvh flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-gold focus:px-4 focus:py-2 focus:text-slate-950"
      >
        Skip to content
      </a>
      {route === 'landing' && (
        <Landing
          onEnter={() => setRoute('viewer')}
          onDashboard={() => setRoute('dashboard')}
          returnTo={requestedRoute}
        />
      )}
      {route === 'viewer' && (
        <CardViewer
          slug={viewSlug || undefined}
          onBack={() => {
            if (viewSlug) {
              window.history.pushState({}, '', '/');
              setViewSlug(null);
            }
            setRoute('landing');
          }}
        />
      )}
      {route === 'dashboard' && (
        <Dashboard
          onNewCard={() => setRoute('editor')}
          onEditCard={() => setRoute('editor')}
        />
      )}
      {route === 'editor' && <Editor onBack={() => setRoute('dashboard')} />}
      {route === 'admin' && <Admin />}
      {route === 'terms' && <Terms />}
      {route === 'privacy' && <Privacy />}
      {route === 'refunds' && <Refunds />}
      {route === 'contact' && <Contact />}
      {route === 'grievance' && <Grievance />}
    </div>
  );
}
