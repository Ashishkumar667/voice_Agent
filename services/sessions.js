// In-memory store of active calls.
// Maps callSid -> { resolve, reject, transcript, timeout }
// Used so the REST endpoint can block until Twilio's status callback fires.

const pending = new Map();

function register(callSid, { resolve, reject, timeout }) {
  pending.set(callSid, { resolve, reject, timeout });
}

function get(callSid) {
  return pending.get(callSid);
}

function resolve(callSid, payload) {
  const entry = pending.get(callSid);
  if (!entry) return;
  clearTimeout(entry.timeout);
  entry.resolve(payload);
  pending.delete(callSid);
}

function reject(callSid, err) {
  const entry = pending.get(callSid);
  if (!entry) return;
  clearTimeout(entry.timeout);
  entry.reject(err);
  pending.delete(callSid);
}

module.exports = { register, get, resolve, reject };
