import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { checkHealth, type Health } from './health';
import './styles.css';

const labels: Record<Health, string> = {
  checking: 'Checking connection',
  online: 'Backend online',
  offline: 'Backend unavailable',
};

function App() {
  const [health, setHealth] = useState<Health>('checking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal).then(result => {
      if (!controller.signal.aborted) setHealth(result);
    });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setHealth('checking');
    setAttempt(n => n + 1);
  }

  return (
    <div className="shell">
      <header><span className="brand-mark" aria-hidden="true">C</span><span className="brand">CareerOS</span></header>
      <main>
        <section className="hero">
          <p className="eyebrow">Workspace setup</p>
          <h1>A smarter way to manage your career.</h1>
          <p className="intro">Your job search, resume analysis and interview preparation will live in one workspace. The development foundation is ready for its next milestone.</p>
        </section>
        <section className="connection" aria-labelledby="connection-title">
          <div>
            <h2 id="connection-title">System connection</h2>
            <p role="status" className={`status ${health}`}><span aria-hidden="true" />{labels[health]}</p>
            <p className="detail">{health === 'online' ? 'The API health check is responding.' : health === 'checking' ? 'Contacting the API.' : 'Start the backend and database, then retry.'}</p>
          </div>
          <button onClick={retry} disabled={health === 'checking'}>Check again</button>
        </section>
        <section className="next" aria-labelledby="next-title">
          <h2 id="next-title">Next development milestones</h2>
          <ul><li>Secure user accounts</li><li>Job application tracking</li><li>Resume comparison and analytics</li></ul>
        </section>
      </main>
      <footer>CareerOS · Local development foundation</footer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
