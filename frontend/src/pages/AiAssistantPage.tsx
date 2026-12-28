import { useEffect, useState } from 'react';
import { getDashboard, type DashboardData } from '../applications';

function dataSuggestions(data: DashboardData): string[] {
  const suggestions: string[] = [];
  if (data.totalApplications === 0) {
    return ['Add your first application to start building a useful, data-based career overview.'];
  }
  if (data.upcomingInterviews.length) {
    const nextInterview = data.upcomingInterviews[0];
    suggestions.push(
      `Your next interview is with ${nextInterview.companyName} on ${nextInterview.interviewDate}. Review the role details and your notes before then.`,
    );
  }
  if (data.activeApplications > 0) {
    suggestions.push(
      `You have ${data.activeApplications} active application${data.activeApplications === 1 ? '' : 's'}. Review follow-up dates and update each status as you hear back.`,
    );
  }
  if (data.totalApplications >= 3 && data.responseRate < 25) {
    suggestions.push(
      `Your current response rate is ${data.responseRate}%. You could review the fit and tailoring of your submitted applications.`,
    );
  }
  if (!suggestions.length) {
    suggestions.push("Your pipeline has no active applications right now. Add a role or update an existing application's status to keep your overview current.");
  }
  return suggestions;
}

export function AiAssistantPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getDashboard()
      .then(result => {
        if (active) setData(result);
      })
      .catch(loadError => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load application data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="assistant-page">
      <section className="assistant-hero">
        <span className="assistant-spark" aria-hidden="true">+</span>
        <p className="eyebrow">CareerOS / AI CAREER ASSISTANT</p>
        <h2>A thoughtful partner for your next move.</h2>
        <p>Career guidance based on your goals and application journey.</p>
      </section>
      <section className="assistant-unavailable" role="status">
        <span className="unavailable-icon" aria-hidden="true">i</span>
        <div>
          <h3>AI assistant unavailable</h3>
          <p>No AI provider is configured for this workspace. No generated answers, job matches or resume scores are being shown.</p>
        </div>
        <span className="unavailable-pill">Not connected</span>
      </section>
      <section className="panel suggestion-panel" aria-labelledby="suggestions-title">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Based on your saved applications</p>
            <h2 id="suggestions-title">Career suggestions</h2>
          </div>
          <span className="data-only-pill">Data-based</span>
        </div>
        {loading ? (
          <p className="muted-copy" role="status">Loading your application data...</p>
        ) : error ? (
          <p className="inline-error" role="alert">{error}</p>
        ) : (
          <ul className="suggestion-list">
            {dataSuggestions(data!).map((suggestion, index) => (
              <li key={suggestion}>
                <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <p>{suggestion}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="data-disclaimer">Suggestions are simple observations from your saved data, not AI-generated advice.</p>
      </section>
    </div>
  );
}
