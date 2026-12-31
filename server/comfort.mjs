// Hearing and interrupting a route are separate. Keep explicit calls and contact.
export function callsWalker(event,person) {
  if (event.toId) return event.toId === person.id;
  const name = person.name?.trim().toLowerCase();
  if (!name) return false;
  const text = String(event.text ?? "").toLowerCase();
  const i = text.indexOf(name);
  if (i < 0) return false;
  if (!/^[a-z0-9_]+$/.test(name)) return true;
  return text.split(/[^a-z0-9_]+/).includes(name);
}

const STOP_WORDS = /等一?下|等等|先等|停一?下|別走|先別|站住|回來|過來|有事|拜託|幫我|\b(wait|stop|hold on|come here)\b/i;
const QUESTION_WORDS = /[?？]|\b(what|where|when|why|how|who|can you|could you)\b|(?:嗎|什麼|怎麼|哪裡|多少|幾[個點次])[。！!\s]*$/i;

// Walking-while-chatting: keep walking when a companion or someone you just spoke to
// gives a casual reply; still halt for explicit stop requests, questions, or new callers.
export function shouldHaltWalk(event, person, { withId, spokeToId, spokeAt, now = Date.now() } = {}) {
  if (!callsWalker(event, person)) return false;
  const text = String(event.text ?? "").trim();
  if (STOP_WORDS.test(text) || QUESTION_WORDS.test(text)) return true;
  if (withId && event.who === withId) return false;
  if (spokeToId && event.who === spokeToId && Number.isFinite(spokeAt) && now - spokeAt < 20000) return false;
  return true;
}
