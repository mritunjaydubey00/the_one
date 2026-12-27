import { useState, useEffect } from 'react';
import Landing from './pages/Landing';
import CardViewer from './pages/CardViewer';
import Dashboard from './pages/Dashboard';
import Editor from './pages/Editor';
import Admin from './pages/Admin';
import { supabase } from './lib/supabase';

type Route = 'landing' | 'viewer' | 'dashboard' | 'editor' | 'admin';

export default function App() {
  const [route, setRoute] = useState<Route>('landing');
  const [sessionChecked, setSessionChecked] = useState(false);
  const [viewSlug, setViewSlug] = useState<string | null>(null);

  useEffect(() => {
    const path = window.location.pathname;
    const match = path.match(/^\/c\/([a-zA-Z0-9_-]+)$/);
    if (match) {
      setViewSlug(match[1]);
      setRoute('viewer');
      setSessionChecked(true);
      return;
    }
    if (path === '/admin') {
      setRoute('admin');
      setSessionChecked(true);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setRoute('dashboard');
      }
      setSessionChecked(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && route === 'landing' && !window.location.pathname.startsWith('/c/')) {
        setRoute('dashboard');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (!sessionChecked) return null;

  return (
    <div className="min-h-dvh flex flex-col">
      {route === 'landing' && (
        <Landing
          onEnter={() => setRoute('viewer')}
          onDashboard={() => setRoute('dashboard')}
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
    </div>
  );
}
