// Laptop <-> TV window sync over BroadcastChannel (same origin, works offline).
const ch = new BroadcastChannel('liberal-display');
export const send = (type, data = {}) => ch.postMessage({ type, ...data });
export const onMessage = (fn) => ch.addEventListener('message', (e) => fn(e.data));
