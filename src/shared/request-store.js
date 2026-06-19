/**
 * In-memory storage of results by requestId with TTL.
 */

const DEFAULT_TTL_MS = 30_000;

function createRequestStore(ttlMs = DEFAULT_TTL_MS) {
  const entries = new Map();
  const pending = new Set();

  function purgeExpired() {
    const now = Date.now();
    for (const [id, entry] of entries) {
      if (now - entry.storedAt > ttlMs) {
        entries.delete(id);
        pending.delete(id);
      }
    }
  }

  function markPending(requestId) {
    purgeExpired();
    pending.add(requestId);
  }

  function set(requestId, data) {
    purgeExpired();
    pending.delete(requestId);
    entries.set(requestId, { data, storedAt: Date.now() });
  }

  function get(requestId) {
    purgeExpired();
    const entry = entries.get(requestId);
    if (!entry) {
      return null;
    }
    return entry.data;
  }

  function isPending(requestId) {
    purgeExpired();
    return pending.has(requestId) && !entries.has(requestId);
  }

  function has(requestId) {
    purgeExpired();
    return entries.has(requestId) || pending.has(requestId);
  }

  return { markPending, set, get, isPending, has };
}

module.exports = { createRequestStore, DEFAULT_TTL_MS };
