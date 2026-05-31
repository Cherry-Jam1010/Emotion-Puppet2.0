import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import AppShell from './components/layout/AppShell.tsx';
import TourGuide from './components/layout/TourGuide.tsx';
import CreateDiagnosis from './pages/projects/CreateDiagnosis.tsx';
import DiagnosisResult from './pages/projects/DiagnosisResult.tsx';
import ViewerTest from './pages/test/ViewerTest.tsx';
import HomePage from './pages/HomePage.tsx';
import DemoEntry from './pages/demo/DemoEntry.tsx';
import DemoDiagnosisResult from './pages/demo/DemoDiagnosisResult.tsx';
import DemoViewerTest from './pages/demo/DemoViewerTest.tsx';
import { HOMEPAGE_TOUR_STEPS, RESULT_TOUR_STEPS, TOUR_STORAGE_KEY } from './data/tour-steps';
import './styles.css';

type Route =
  | '/'
  | '/projects/create'
  | '/projects/result'
  | '/projects/result/:projectId'
  | '/test/viewer'
  | '/demo'
  | '/demo/result'
  | '/demo/viewer'
  | '/session/:sessionId';

type AppRoute = '/' | '/projects/create' | '/projects/result' | '/test/viewer' | '/demo' | '/demo/result' | '/demo/viewer' | '/session/:sessionId';

interface RouteState {
  route: AppRoute;
  projectId?: string;
  sessionId?: string;
  query?: Record<string, string>;
}

function parseRoute(): RouteState {
  const hash = window.location.hash.slice(1);
  const [path, queryStr] = hash.split('?');
  const query: Record<string, string> = {};
  if (queryStr) {
    new URLSearchParams(queryStr).forEach((v, k) => { query[k] = v; });
  }
  if (path === '/' || path === '') return { route: '/' };
  if (path.startsWith('/projects/create')) return { route: '/projects/create' };
  if (path.startsWith('/projects/result')) {
    const parts = path.split('/');
    const projectId = parts[3];
    return { route: '/projects/result', projectId };
  }
  if (path.startsWith('/test/viewer')) {
    return { route: '/test/viewer', projectId: query['projectId'] ?? 'proj_demo_001', query };
  }
  if (path === '/demo') return { route: '/demo' };
  if (path === '/demo/result') return { route: '/demo/result' };
  if (path === '/demo/viewer') return { route: '/demo/viewer' };
  if (path.startsWith('/session/')) {
    const sessionId = path.split('/')[2];
    return { route: '/session/:sessionId', sessionId, query };
  }
  return { route: '/' };
}

const TOUR_KEY = TOUR_STORAGE_KEY;

export default function App() {
  const [state, setState] = useState<RouteState>(parseRoute);
  const [showHomeTour, setShowHomeTour] = useState(() => {
    return !localStorage.getItem(TOUR_KEY + '_home');
  });
  const [showResultTour, setShowResultTour] = useState(() => {
    return !localStorage.getItem(TOUR_KEY + '_result');
  });

  React.useEffect(() => {
    const handler = () => setState(parseRoute());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  function navigate(path: string) {
    window.location.hash = path;
  }

  function handleHomeTourClose() {
    setShowHomeTour(false);
    localStorage.setItem(TOUR_KEY + '_home', '1');
  }

  function handleHomeTourComplete() {
    setShowHomeTour(false);
    localStorage.setItem(TOUR_KEY + '_home', '1');
  }

  function handleResultTourClose() {
    setShowResultTour(false);
    localStorage.setItem(TOUR_KEY + '_result', '1');
  }

  function handleResultTourComplete() {
    setShowResultTour(false);
    localStorage.setItem(TOUR_KEY + '_result', '1');
  }

  if (state.route === '/test/viewer') {
    const projectId = state.projectId ?? 'proj_demo_001';
    const token = state.query?.['token'] ?? undefined;
    return <ViewerTest projectId={projectId} token={token} />;
  }

  if (state.route === '/demo') return <DemoEntry />;
  if (state.route === '/demo/result') return <DemoDiagnosisResult />;
  if (state.route === '/demo/viewer') return <DemoViewerTest />;
  if (state.route === '/session/:sessionId') {
    const sessionId = state.sessionId ?? 'session_demo';
    const projectId = state.query?.['projectId'] ?? 'proj_demo_001';
    return <ViewerTest projectId={projectId} token={undefined} cameraSessionId={sessionId} />;
  }

  if (state.route === '/') {
    return (
      <>
        <AppShell>
          <HomePage />
        </AppShell>
        <TourGuide
          steps={HOMEPAGE_TOUR_STEPS}
          isOpen={showHomeTour}
          onClose={handleHomeTourClose}
          onComplete={handleHomeTourComplete}
        />
      </>
    );
  }

  return (
    <>
      <AppShell>
        {state.route === '/projects/create' && (
          <CreateDiagnosis onCreated={(projectId) => navigate(`/projects/result/${projectId}`)} />
        )}
        {state.route === '/projects/result' && (
          <DiagnosisResult projectId={state.projectId} />
        )}
      </AppShell>
      {state.route === '/projects/result' && (
        <TourGuide
          steps={RESULT_TOUR_STEPS}
          isOpen={showResultTour}
          onClose={handleResultTourClose}
          onComplete={handleResultTourComplete}
        />
      )}
    </>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
