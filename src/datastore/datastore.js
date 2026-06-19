/**
 * DATASTORE — Persistence module
 *
 * Development: in-memory storage (Map)
 * Production: replace with Redis or PostgreSQL
 *
 * Usage:
 *   const store = require('./datastore');
 *   await store.save('Paris', { temp: 22, score: 80 });
 *   const entry = await store.get('Paris');
 *   const all = await store.getHistory(10);
 */

const store = new Map();
const history = [];

const TTL_MS = 10 * 60 * 1000; // 10-minute cache

async function save(city, data) {
  const key = city.toLowerCase();
  const entry = { ...data, cached_at: Date.now() };
  store.set(key, entry);

  history.unshift({
    id: Date.now(),
    city: data.city,
    country: data.country,
    temperature: data.weather_summary?.temperature,
    score: data.analysis?.score,
    alert_level: data.analysis?.alert?.level,
    searched_at: new Date().toISOString()
  });
  if (history.length > 100) history.pop();
}

async function get(city) {
  const key = city.toLowerCase();
  const entry = store.get(key);
  if (!entry) return null;
  // Check TTL
  if (Date.now() - entry.cached_at > TTL_MS) {
    store.delete(key);
    return null;
  }
  return entry;
}

async function getHistory(limit = 10) {
  return history.slice(0, limit);
}

async function clear() {
  store.clear();
  history.length = 0;
}

module.exports = { save, get, getHistory, clear };

/*
 * ─── PRODUCTION: Redis replacement ──────────────────────────────────────────
 *
 * const redis = require('redis');
 * const client = redis.createClient({ url: process.env.REDIS_URL });
 * await client.connect();
 *
 * async function save(city, data) {
 *   await client.setEx(`weather:${city.toLowerCase()}`, 600, JSON.stringify(data));
 *   await client.lPush('history', JSON.stringify({ city, ...data }));
 *   await client.lTrim('history', 0, 99);
 * }
 *
 * async function get(city) {
 *   const raw = await client.get(`weather:${city.toLowerCase()}`);
 *   return raw ? JSON.parse(raw) : null;
 * }
 *
 * async function getHistory(limit = 10) {
 *   const items = await client.lRange('history', 0, limit - 1);
 *   return items.map(i => JSON.parse(i));
 * }
 * ─────────────────────────────────────────────────────────────────────────────
 */
