/* مطابقة الأسماء والدرجات: دوال خالصة بلا اتصال بأي جهة */
(function (root) {
  const DIG = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };
  const digits = s => String(s).replace(/[٠-٩]/g, d => DIG[d]).replace(/٫/g, '.');
  const norm = s => digits(s).normalize('NFKC').replace(/[ً-ٰٟـ‎‏‪-‮⁦-⁩]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^ء-ي0-9. ]/g, ' ').replace(/\s+/g, ' ').trim();
  const DROP = new Set(['بن', 'ابن', 'ال', 'بنت']);
  function tokens(s) {
    const t = norm(s).split(' ').filter(Boolean), out = [];
    for (let i = 0; i < t.length; i++) {
      if (DROP.has(t[i])) continue;
      if ((t[i] === 'عبد' || t[i] === 'ابو') && t[i + 1]) { out.push(t[i] + t[++i]); continue; }
      out.push(t[i].length > 4 && t[i].startsWith('ال') ? t[i].slice(2) : t[i]);
    }
    return out;
  }
  function near(a, b) { // فرق حرف واحد على الأكثر
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
    let i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  const sim = (a, b) => a === b ? 1 : near(a, b) ? 0.8 : 0;
  function score(q, name) { // كل كلمة في المكتوب لها نظير في الاسم بالترتيب، وتبدأ بالاسم الأول
    if (!q.length || !name.length) return 0;
    let s = sim(q[0], name[0]); if (!s) return 0;
    let k = 1;
    for (let i = 1; i < q.length; i++) {
      let best = 0, at = -1;
      for (let j = k; j < name.length; j++) { const v = sim(q[i], name[j]); if (v > best) { best = v; at = j; } if (best === 1) break; }
      if (!best) return 0;
      s += best; k = at + 1;
    }
    return s / q.length;
  }
  function find(text, roster) {
    const id = norm(text).match(/\b\d{9}\b/);
    if (id) { const r = roster.find(x => x.id === id[0]); return r ? { state: 'ok', ids: [r.id] } : { state: 'none', ids: [] }; }
    let q = tokens(text);
    const run = q => {
      const c = roster.map(r => ({ id: r.id, s: score(q, r.t || (r.t = tokens(r.name))) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
      if (!c.length) return null;
      const top = c.filter(x => x.s === c[0].s);
      return { state: top.length > 1 ? 'many' : c[0].s === 1 && c.length === 1 ? 'ok' : 'check', ids: (top.length > 1 ? top : c.slice(0, 1)).map(x => x.id) };
    };
    let r = run(q);
    if ((!r || r.state === 'check') && q[0] && q[0].length > 3 && q[0][0] === 'و') { const v = run([q[0].slice(1), ...q.slice(1)]); if (v && (!r || v.state === 'ok')) r = v; }
    if (!r && q.length === 1) { // لقب وحده
      const h = roster.filter(x => (x.t || (x.t = tokens(x.name))).slice(1).some(n => n === q[0]));
      if (h.length) r = { state: h.length > 1 ? 'many' : 'check', ids: h.map(x => x.id) };
    }
    return r || { state: 'none', ids: [] };
  }
  const FILL = new Set('غايب غايبون غايبين غياب الغايبون الغايبين الغياب حاضر حاضرون حاضرين حضور الحضور الحاضرون الحاضرين اليوم امس الطلاب طلاب الطالب المتدربين المتدربون المتدرب اسماء الاسماء التاليه هم و ثم ايضا كذلك درجه درجات الدرجه الدرجات من'.split(' '));
  const clean = line => digits(line).replace(/[‎‏‪-‮]/g, '')
    .replace(/^\s*\[[^\]]*\]\s*[^:]{1,40}:\s*/, '')
    .replace(/^\s*\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}[^:]*:\d{2}[^-:]*-\s*[^:]{1,40}:\s*/, '')
    .replace(/^\s*\d{1,3}\s*[.)\-–]\s*/, '').replace(/^[\s\-–•*]+/, '');
  function segment(words, roster) { // نص متصل بلا فواصل كالإملاء
    const out = []; let miss = [];
    const flush = () => { if (miss.length) { out.push({ text: miss.join(' '), state: 'none', ids: [] }); miss = []; } };
    for (let i = 0; i < words.length;) {
      let hit = null;
      for (let n = Math.min(8, words.length - i); n > 0; n--) {
        const text = words.slice(i, i + n).join(' '); if (!tokens(text).length) continue;
        const r = find(text, roster); if (r.state !== 'none') { hit = { text, n, ...r }; break; }
      }
      if (hit) { flush(); out.push({ text: hit.text, state: hit.state, ids: hit.ids }); i += hit.n; } else miss.push(words[i++]);
    }
    flush(); return out;
  }
  const words = s => s.split(/\s+/).filter(w => w && !FILL.has(norm(w)) && norm(w));
  function parseNames(text, roster) {
    const out = [];
    for (const line of String(text).split(/\n/)) for (const part of clean(line).split(/[,،؛;+|]/)) {
      const w = words(part); if (!w.length) continue;
      const r = find(w.join(' '), roster);
      if (r.state !== 'none') out.push({ text: w.join(' '), ...r }); else out.push(...segment(w, roster));
    }
    return out;
  }
  const NUM = { صفر: 0, واحد: 1, احدي: 1, احد: 1, اثنين: 2, اثنان: 2, اثنا: 2, اثني: 2, ثنين: 2, ثلاثه: 3, ثلاث: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6, سبعه: 7, سبع: 7, ثمانيه: 8, ثماني: 8, ثمان: 8, تسعه: 9, تسع: 9, عشره: 10, عشر: 10, عشرين: 20, عشرون: 20, ثلاثين: 30, ثلاثون: 30, اربعين: 40, اربعون: 40, خمسين: 50, خمسون: 50, ستين: 60, ستون: 60, سبعين: 70, سبعون: 70, ثمانين: 80, ثمانون: 80, تسعين: 90, تسعون: 90, ميه: 100, مييه: 100, مايه: 100, نصف: 0.5, نص: 0.5 };
  function num(w) {
    const n = norm(w);
    if (/^\d{1,3}(\.\d+)?$/.test(n)) return { v: +n, lit: true };
    if (n in NUM) return { v: NUM[n] };
    if (n[0] === 'و' && n.slice(1) in NUM) return { v: NUM[n.slice(1)], and: true };
    return null;
  }
  function parseGrades(text, roster) { // «اسم ثم درجة»
    const out = [];
    for (const line of String(text).split(/\n/)) {
      let name = [], val = null;
      const push = () => { if (name.length) { const t = name.join(' '), seg = find(t, roster); out.push({ text: t, value: val, ...seg }); } name = []; val = null; };
      const src = clean(line).replace(/(\d)\s*\/\s*\d+/g, '$1').replace(/(\d),(\d)/g, '$1.$2').replace(/[,،؛;:=|\t]|\s[-–]\s/g, ' ');
      for (const w of src.split(/\s+/).filter(Boolean)) {
        const n = num(w);
        if (n && name.length) { if (val !== null && (n.lit || (!n.and && n.v !== 10))) { val = NaN; } else val = (val || 0) + n.v; continue; }
        if (FILL.has(norm(w)) || !norm(w)) continue;
        if (val !== null) push();
        name.push(w);
      }
      push();
    }
    return out;
  }
  const api = { norm, tokens, find, parseNames, parseGrades, digits };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RaCore = api;
})(typeof self !== 'undefined' ? self : this);
