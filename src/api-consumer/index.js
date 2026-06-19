const express = require('express');
const axios = require('axios');
const Redis = require('ioredis');
const { v4: uuidv4 } = require('uuid');
const { createKafka, ensureTopic, WEATHER_RAW_TOPIC } = require('../shared/kafka-config');

const app = express();
const PORT = 3001;

const KAFKA_CLIENT_ID = process.env.KAFKA_CLIENT_ID || 'api-consumer';
const kafka = createKafka(KAFKA_CLIENT_ID);
const producer = kafka.producer();

/**
 * API Consumer — External API consumption
 * Role: fetch raw weather data from Open-Meteo (free public API)
 *       with a Redis cache to limit external API calls,
 *       then publish to Kafka (weather.raw topic).
 */

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

const redis = new Redis(REDIS_URL, {
  retryStrategy: (times) => Math.min(times * 200, 30_000),
  lazyConnect: true,
  maxRetriesPerRequest: 1
});

redis.on('connect', () => console.log('[Redis] Connected ✓'));
redis.on('reconnecting', () => console.log('[Redis] Reconnecting…'));
redis.on('error', (err) => console.error('[Redis] Error:', err.message));

async function cacheGet(key) {
  try {
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn(`[Cache] GET failed for "${key}":`, err.message);
    return null;
  }
}

async function cacheSet(key, value, ttlSeconds) {
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (err) {
    console.warn(`[Cache] SET failed for "${key}":`, err.message);
  }
}

const GEO_TTL = 86_400;
const WEATHER_TTL = 600;

async function getCoordinates(city) {
  const cacheKey = `geo:${city.toLowerCase()}`;

  const cached = await cacheGet(cacheKey);
  if (cached) {
    console.log(`[Cache] HIT  ${cacheKey}`);
    return cached;
  }
  console.log(`[Cache] MISS ${cacheKey} — geocoding API call`);

  const res = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
    params: { name: city, count: 1, language: 'en', format: 'json' }
  });

  if (!res.data.results || res.data.results.length === 0) {
    throw new Error(`City not found: ${city}`);
  }

  const { latitude, longitude, name, country } = res.data.results[0];
  const coords = { latitude, longitude, name, country };

  await cacheSet(cacheKey, coords, GEO_TTL);
  return coords;
}

async function getWeatherData(latitude, longitude) {
  const cacheKey = `weather:${latitude}:${longitude}`;

  const cached = await cacheGet(cacheKey);
  if (cached) {
    console.log(`[Cache] HIT  ${cacheKey}`);
    return cached;
  }
  console.log(`[Cache] MISS ${cacheKey} — weather API call`);

  const res = await axios.get('https://api.open-meteo.com/v1/forecast', {
    params: {
      latitude,
      longitude,
      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'weather_code',
        'wind_speed_10m',
        'wind_direction_10m',
        'precipitation'
      ].join(','),
      timezone: 'auto'
    }
  });

  const current = res.data.current;
  await cacheSet(cacheKey, current, WEATHER_TTL);
  return current;
}

async function publishWeatherRaw(requestId, location, weatherData) {
  await producer.send({
    topic: WEATHER_RAW_TOPIC,
    messages: [
      {
        key: requestId,
        value: JSON.stringify({
          requestId,
          location,
          timestamp: new Date().toISOString(),
          weatherData
        })
      }
    ]
  });
}

app.get('/weather', async (req, res) => {
  const { city } = req.query;
  if (!city) {
    return res.status(400).json({ error: 'Parameter "city" is required.' });
  }

  try {
    const { latitude, longitude, name, country } = await getCoordinates(city);
    const current = await getWeatherData(latitude, longitude);

    const weatherData = {
      city: name,
      country,
      coordinates: { lat: latitude, lon: longitude },
      raw: {
        temperature_2m: current.temperature_2m,
        apparent_temperature: current.apparent_temperature,
        relative_humidity_2m: current.relative_humidity_2m,
        weather_code: current.weather_code,
        wind_speed_10m: current.wind_speed_10m,
        wind_direction_10m: current.wind_direction_10m,
        precipitation: current.precipitation
      }
    };

    const requestId = uuidv4();

    try {
      await publishWeatherRaw(requestId, city, weatherData);
    } catch (kafkaErr) {
      console.error('[Kafka] Publish failed:', kafkaErr.message);
      return res.status(503).json({ error: 'Kafka service unavailable.' });
    }

    res.json({
      requestId,
      city: name,
      country,
      coordinates: weatherData.coordinates,
      raw: weatherData.raw,
      fetched_at: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/cache/status', async (req, res) => {
  try {
    await redis.ping();
    const info = await redis.info('stats');
    const keys = await redis.dbsize();
    const hits = info.match(/keyspace_hits:(\d+)/)?.[1] ?? '?';
    const misses = info.match(/keyspace_misses:(\d+)/)?.[1] ?? '?';
    res.json({ status: 'connected', keys, hits, misses });
  } catch (err) {
    res.status(503).json({ status: 'unavailable', error: err.message });
  }
});

app.delete('/cache', async (req, res) => {
  try {
    await redis.flushdb();
    res.json({ message: 'Cache cleared successfully.' });
  } catch (err) {
    res.status(503).json({ error: err.message });
  }
});

async function start() {
  redis.connect().catch(() => {
    console.warn('[Redis] Starting without cache — Redis unreachable.');
  });

  try {
    await producer.connect();
    await ensureTopic(kafka);
    console.log('[Kafka] Producer connected ✓');
  } catch (err) {
    console.error('[Kafka] Producer connection failed:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`API Consumer started on http://localhost:${PORT}`);
  });
}

async function shutdown() {
  await producer.disconnect().catch(() => {});
  await redis.quit().catch(() => {});
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

start();
