/* يفتح ملف كل طالب في تبويب واحد خلفي، بطلب من اللوحة */
let tab = null; const wait = new Map();
const OK = /^https:\/\/rytstuss-oc\.tvtc\.gov\.sa\/StudentSelfService\/ssb\/studentProfile\?term=\d{6}&studentId=\d{9}$/;
chrome.runtime.onMessage.addListener((m, from, reply) => {
  if (m.type === 'profile') { wait.get(m.data.id)?.(m.data); return; }
  if (m.type === 'close') { if (tab) chrome.tabs.remove(tab).catch(() => {}); tab = null; return; }
  if (m.type !== 'open' || !OK.test(m.url)) return;
  const id = m.url.slice(-9), done = d => { clearTimeout(t); wait.delete(id); reply(d); };
  const t = setTimeout(() => done({ id, err: 'لم يفتح الملف' }), 40000);
  wait.set(id, done);
  (async () => { try { if (tab) await chrome.tabs.update(tab, { url: m.url }); else tab = (await chrome.tabs.create({ url: m.url, active: false })).id; } catch (e) { tab = (await chrome.tabs.create({ url: m.url, active: false })).id; } })();
  return true;
});
