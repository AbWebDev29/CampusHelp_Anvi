// Counts events per key in a time window. Kept in memory, so it resets on restart.
function limiter(max, windowMs) {
  const hits = new Map();
  const recent = (key, now) => (hits.get(key) || []).filter((time) => now - time < windowMs);
  return {
    blocked: (key, now = Date.now()) => recent(key, now).length >= max,
    hit(key, now = Date.now()) {
      if (hits.size > 10000) hits.clear();
      hits.set(key, [...recent(key, now), now]);
    },
    clear: (key) => hits.delete(key)
  };
}

module.exports = limiter;
