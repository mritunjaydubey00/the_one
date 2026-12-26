import { useState } from 'react';
import Landing from './pages/Landing';
import CardViewer from './pages/CardViewer';

type Page = 'landing' | 'viewer';

export default function App() {
  const [route, setRoute] = useState<Page>('landing');

  return (
    <div className="min-h-dvh flex flex-col">
      {route === 'landing' ? (
        <Landing onEnter={() => setRoute('viewer')} />
      ) : (
        <CardViewer onBack={() => setRoute('landing')} />
      )}
    </div>
  );
}
