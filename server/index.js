import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const sessions = [];

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get('/api/sessions', (_req, res) => {
  res.json({ sessions });
});

app.post('/api/sessions', (req, res) => {
  const { theme, minutes, completedAt } = req.body;

  if (!theme || !minutes || !completedAt) {
    return res.status(400).json({ error: 'theme, minutes, and completedAt are required' });
  }

  const session = {
    id: sessions.length + 1,
    theme,
    minutes,
    completedAt
  };

  sessions.unshift(session);
  res.status(201).json({ session });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
