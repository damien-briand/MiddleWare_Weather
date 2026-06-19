const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());
const PORT = 3005;

const API_CONSUMER_URL = process.env.API_CONSUMER_URL || 'http://localhost:3001';
const SCORING_URL = process.env.SCORING_URL || 'http://localhost:3002';
const ALERTS_URL = process.env.ALERTS_URL || 'http://localhost:3003';
const RECOMMENDATIONS_URL = process.env.RECOMMENDATIONS_URL || 'http://localhost:3004';

/**
 * Public API (Aggregator)
 * Triggers API Consumer, polls the 3 microservices in parallel, merges the response.
 */

const searchHistory = [];

function saveSearch(location, country, response) {
  const scoreValue = response.score?.score ?? null;
  const alertLevel = response.alerts?.[0]?.level ?? 'low';

  searchHistory.unshift({
    id: Date.now(),
    city: location,
    country,
    temperature: response.score?.details?.temperature ?? null,
    score: scoreValue,
    alert_level: alertLevel,
    searched_at: new Date().toISOString()
  });

  if (searchHistory.length > 100) {
    searchHistory.pop();
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pollUntilReady(url, timeoutMs = 5000, intervalMs = 200) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const res = await axios.get(url, { validateStatus: (status) => status < 500 });

    if (res.status === 200) {
      return res.data;
    }

    if (res.status === 202 || res.status === 404) {
      await sleep(intervalMs);
      continue;
    }

    throw new Error(`Unexpected status ${res.status} from ${url}`);
  }

  throw new Error(`Timeout polling ${url}`);
}

app.get('/api/v1/weather', async (req, res) => {
  const { city } = req.query;
  if (!city) {
    return res.status(400).json({ error: 'Parameter "city" is required.' });
  }

  try {
    const consumerRes = await axios.get(`${API_CONSUMER_URL}/weather`, { params: { city } });
    const { requestId } = consumerRes.data;

    if (!requestId) {
      return res.status(502).json({ error: 'API Consumer did not return a requestId.' });
    }

    const [scoreRes, alertsRes, recosRes] = await Promise.all([
      pollUntilReady(`${SCORING_URL}/score/${requestId}`),
      pollUntilReady(`${ALERTS_URL}/alerts/${requestId}`),
      pollUntilReady(`${RECOMMENDATIONS_URL}/recommendations/${requestId}`)
    ]);

    const response = {
      location: city,
      requestId,
      score: scoreRes,
      alerts: alertsRes.alerts,
      recommendations: recosRes.recommendations
    };

    saveSearch(city, consumerRes.data.country, response);
    res.json(response);
  } catch (err) {
    const message = err.response?.data?.error || err.message;
    res.status(500).json({ error: message });
  }
});

app.get('/api/v1/history', (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 10;
  res.json({
    count: Math.min(limit, searchHistory.length),
    history: searchHistory.slice(0, limit)
  });
});

app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'public-api',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`Public API started on http://localhost:${PORT}`);
});
