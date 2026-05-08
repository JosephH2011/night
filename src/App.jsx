import React, { useCallback, useEffect, useMemo, useState } from 'react';

const THEMES = {
  'Deep Sea': {
    palette: ['#020b17', '#04223f', '#0f6ba8', '#6fd2ff'],
    growLabel: 'Reef Health'
  },
  Forest: {
    palette: ['#08130a', '#14351c', '#317c3b', '#9de27d'],
    growLabel: 'Forest Growth'
  },
  'Starry Sky': {
    palette: ['#05050f', '#171734', '#4a4da1', '#f4e9ff'],
    growLabel: 'Constellation Bloom'
  }
};

const DEFAULT_MINUTES = 25;
const STORAGE_KEY = 'night-focus-sessions';

const formatTime = (seconds) => {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};

const getStorage = () => {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage;
};

const loadStoredSessions = () => {
  try {
    const storage = getStorage();
    if (!storage) return [];
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const persistSessions = (sessions) => {
  try {
    const storage = getStorage();
    if (!storage) return;
    storage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore localStorage persistence errors and keep app usable.
  }
};

export function App() {
  const [selectedTheme, setSelectedTheme] = useState(null);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [remaining, setRemaining] = useState(DEFAULT_MINUTES * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessions, setSessions] = useState([]);

  const totalSeconds = minutes * 60;
  const progress = useMemo(() => {
    if (!totalSeconds) return 0;
    return Math.min(1, Math.max(0, (totalSeconds - remaining) / totalSeconds));
  }, [remaining, totalSeconds]);

  const saveSession = useCallback(() => {
    if (!selectedTheme) return;

    const session = {
      id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      theme: selectedTheme,
      minutes,
      completedAt: new Date().toISOString()
    };

    setSessions((prev) => {
      const updated = [session, ...prev].slice(0, 50);
      persistSessions(updated);
      return updated;
    });
  }, [minutes, selectedTheme]);

  useEffect(() => {
    setSessions(loadStoredSessions());
  }, []);

  useEffect(() => {
    if (!isRunning) return undefined;

    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsRunning(false);
          saveSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [isRunning, saveSession]);

  const resetTimer = () => {
    setIsRunning(false);
    setRemaining(minutes * 60);
  };

  const handleMinutesChange = (value) => {
    const next = Number(value);
    if (Number.isNaN(next) || next < 5 || next > 90) return;
    setMinutes(next);
    setRemaining(next * 60);
  };

  const activeTheme = selectedTheme ? THEMES[selectedTheme] : null;

  if (!selectedTheme) {
    return (
      <main className="landing">
        <h1>Night Focus</h1>
        <p>Choose your calming environment to begin a focused deep-work session.</p>
        <div className="theme-grid">
          {Object.keys(THEMES).map((themeName) => (
            <button key={themeName} className="theme-card" onClick={() => setSelectedTheme(themeName)}>
              {themeName}
            </button>
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="app" style={{ '--c1': activeTheme.palette[0], '--c2': activeTheme.palette[1], '--c3': activeTheme.palette[2], '--c4': activeTheme.palette[3] }}>
      <header>
        <h1>{selectedTheme} Session</h1>
        <button className="ghost" onClick={() => setSelectedTheme(null)}>Switch Theme</button>
      </header>

      <section className="timer-card">
        <div className="timer">{formatTime(remaining)}</div>
        <label>
          Duration (5-90 min)
          <input type="number" min="5" max="90" value={minutes} onChange={(e) => handleMinutesChange(e.target.value)} disabled={isRunning} />
        </label>
        <div className="actions">
          <button onClick={() => setIsRunning(true)} disabled={isRunning || remaining === 0}>Start</button>
          <button onClick={() => setIsRunning(false)} className="ghost">Pause</button>
          <button onClick={resetTimer} className="ghost">Reset</button>
        </div>
      </section>

      <section className="growth-card">
        <p>{activeTheme.growLabel}</p>
        <div className="growth-track">
          <div className="growth-fill" style={{ transform: `scaleX(${progress})` }} />
        </div>
        <div className="orbital-scene">
          <div className="core" style={{ transform: `scale(${0.65 + progress * 0.55})`, opacity: 0.55 + progress * 0.45 }} />
          <span>Progress: {Math.round(progress * 100)}%</span>
        </div>
      </section>

      <section className="history-card">
        <h2>Completed Sessions</h2>
        <ul>
          {sessions.length === 0 ? <li>No completed sessions yet.</li> : sessions.slice(0, 8).map((s) => (
            <li key={`${s.id}-${s.completedAt}`}>{s.theme} · {s.minutes} min · {new Date(s.completedAt).toLocaleString()}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
