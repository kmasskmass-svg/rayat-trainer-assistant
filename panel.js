/* لوحة المدرب: تقرأ ما يكتبه أو يمليه أو يرفعه، وتعرض المراجعة، ولا تسجّل إلا بعد ضغطة الاعتماد */
(() => {
  const C = self.RaCore, X = self.XLSX; let n = 0; const wait = new Map();
  addEventListener('message', e => {
    const m = e.data; if (e.source !== window || !m || m.ra !== 'reply' || !wait.has(m.n)) return;
    const w = wait.get(m.n); if (m.tick) return w.tick(...m.tick); wait.delete(m.n); m.err ? w.no(new Error(m.err)) : w.ok(m.ok);
  });
  const call = (fn, arg, tick = () => {}) => new Promise((ok, no) => { wait.set(++n, { ok, no, tick }); postMessage({ ra: 'call', n, fn, arg }, location.origin); });
  const h = (t, a = {}, ...c) => { const e = document.createElement(t); for (const k in a) k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : k in e && k !== 'list' ? e[k] = a[k] : e.setAttribute(k, a[k]); e.append(...c.flat().filter(x => x != null)); return e; };
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:"Segoe UI",Tahoma,Arial,sans-serif}
.open,.box{position:fixed;z-index:2147483000;left:16px;bottom:16px;direction:rtl}
.open{background:#00463c;color:#fff;border:0;border-radius:12px;padding:12px 18px;font-size:15px;font-weight:600;cursor:pointer}
.box{width:min(440px,calc(100vw - 32px));max-height:calc(100vh - 32px);background:#fff;color:#10231f;border:1px solid #9db8b1;border-radius:14px;display:flex;flex-direction:column;font-size:14px;line-height:1.6;box-shadow:0 8px 28px #0004}
header{background:#00463c;color:#fff;padding:10px 14px;border-radius:13px 13px 0 0;display:flex;justify-content:space-between;align-items:center}header b{font-size:15px}header button{background:none;border:0;color:#fff;font-size:14px;cursor:pointer;padding:6px}
nav{display:flex;border-bottom:1px solid #d3dfdc}nav button{flex:1;background:none;border:0;border-bottom:3px solid transparent;padding:10px;font-size:14px;cursor:pointer;color:#10231f}nav button[aria-pressed=true]{border-color:#00463c;font-weight:700}
main{padding:12px 14px;overflow:auto}p{margin:0 0 10px}textarea{width:100%;min-height:96px;border:1px solid #8aa39d;border-radius:8px;padding:8px;font-size:15px;direction:rtl;resize:vertical;color:inherit;background:#fff}
label{display:block;margin:6px 0;cursor:pointer}select{font-size:14px;padding:4px;border:1px solid #8aa39d;border-radius:6px;max-width:100%;background:#fff;color:inherit}
.row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.b{border:1px solid #00463c;background:#fff;color:#00463c;border-radius:8px;padding:9px 14px;font-size:14px;cursor:pointer}.b.go{background:#00463c;color:#fff;font-weight:600}.b:disabled{opacity:.45;cursor:default}
table{width:100%;border-collapse:collapse}td,th{text-align:right;padding:6px 4px;border-bottom:1px solid #e3ebe9;vertical-align:top}.warn{background:#fff0ec}.n{color:#56706a;font-size:13px}.msg{padding:9px 12px;border-radius:8px;background:#e6f5c8;margin:10px 0}.msg.bad{background:#ffd9d1}
button:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #ff6f59;outline-offset:1px}`;
  const host = h('div'), root = host.attachShadow({ mode: 'open' }), sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); root.adoptedStyleSheets = [sheet]; document.documentElement.append(host);
  let tab = 'mark', busy = false, rec = null;
  const isGrade = () => /GradeEntry/.test(location.pathname);
  const main = h('main'), msg = h('div', { role: 'status' }), nav = h('nav');
  const say = (t, bad) => msg.replaceChildren(t ? h('div', { className: 'msg' + (bad ? ' bad' : '') }, t) : '');
  const run = f => async () => { if (busy) return; busy = true; say(''); root.querySelectorAll('.b').forEach(b => { b.dataset.d = b.disabled ? 1 : ''; b.disabled = true; }); try { await f(); } catch (e) { say(e.message, true); } finally { busy = false; root.querySelectorAll('.b').forEach(b => { if ('d' in b.dataset) b.disabled = !!b.dataset.d; }); } };
  const B = (t, f, go) => h('button', { className: 'b' + (go ? ' go' : ''), type: 'button', onclick: run(f) }, t);
  const prog = t => (i, of) => say(`${t}: ${i} من ${of}`);

  function dictate(ta) {
    const S = self.SpeechRecognition || self.webkitSpeechRecognition;
    const b = h('button', { className: 'b', type: 'button', onclick: () => {
      if (!S) return say('الإملاء غير متاح في هذا المتصفح. استعمل إملاء جهازك.', true);
      if (rec) { rec.stop(); return; }
      rec = new S(); rec.lang = 'ar-SA'; rec.continuous = true; rec.interimResults = false;
      rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) ta.value += (ta.value && !ta.value.endsWith('\n') ? '\n' : '') + e.results[i][0].transcript.trim(); };
      rec.onerror = e => say(e.error === 'not-allowed' ? 'اسمح للموقع باستعمال الميكروفون ثم أعد المحاولة.' : 'توقف الإملاء. أعد المحاولة.', true);
      rec.onend = () => { rec = null; b.textContent = 'إملاء صوتي'; };
      rec.start(); b.textContent = 'أوقف الإملاء'; say('يرسل المتصفح صوتك إلى خدمة التعرّف على الكلام التابعة له، فلا تُملِ إلا ما يلزم.');
    } }, 'إملاء صوتي');
    return b;
  }
  const save = (name, sheets) => { const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; for (const [t, aoa, w] of sheets) { const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = w.map(wch => ({ wch })); X.utils.book_append_sheet(wb, ws, t); }
    const u = URL.createObjectURL(new Blob([X.write(wb, { type: 'array', bookType: 'xlsx' })])); h('a', { href: u, download: name + '.xlsx' }).click(); setTimeout(() => URL.revokeObjectURL(u), 20000); };

  /* التحضير */
  function viewMark() {
    const ta = h('textarea', { id: 'names', placeholder: 'ألصق الأسماء من واتساب، أو أملِها' });
    const mode = h('select', { id: 'mode' }, h('option', { value: 'A' }, 'المذكورون غائبون، والباقون حاضرون'), h('option', { value: 'P' }, 'المذكورون حاضرون، والباقون غائبون'));
    const over = h('input', { type: 'checkbox', id: 'over' }), out = h('div');
    const review = async () => {
      const info = await call('attInfo'); if (info.date !== info.last) throw new Error('اختر تاريخ المحاضرة من تقويم رايات حتى يظهر في آخر عمود، ثم أعد المراجعة.');
      const all = await call('attRows'), open = all.filter(r => !r.closed), hits = C.parseNames(ta.value, all.map(r => ({ id: r.id, name: r.name })));
      const named = new Map(), other = mode.value === 'A' ? 'P' : 'A', pend = [];
      for (const x of hits) if (x.state === 'ok') named.set(x.ids[0], ''); else if (x.state === 'check') named.set(x.ids[0], x.text); else pend.push(x);
      if (!hits.length && mode.value === 'P') throw new Error('لم تكتب اسم أحد، وهذا الخيار يسجّل الجميع غائبين. اكتب أسماء الحاضرين أولًا.');
      const pick = new Map(open.map(r => [r.id, r.mark && !over.checked ? r.mark : named.has(r.id) ? mode.value : other]));
      const unresolved = new Set(pend), go = B('', apply, true), cnt = h('p');
      const refresh = () => { const list = open.filter(r => pick.get(r.id) !== r.mark), c = v => [...pick.values()].filter(x => x === v).length; cnt.textContent = `${info.title} ${info.crn} بتاريخ ${info.date}: ${c('P')} حاضر و${c('A')} غائب. ${all.length - open.length ? `وخانة ${all.length - open.length} مقفلة في رايات (محروم أو منسحب).` : ''}`; go.textContent = unresolved.size ? `احسم ${unresolved.size} من الأسماء أولًا` : list.length ? `اعتمد وسجّل ${list.length}` : 'لا جديد للتسجيل'; go.disabled = !!unresolved.size || !list.length; go.dataset.d = go.disabled ? 1 : ''; };
      async function apply() { const list = open.filter(r => pick.get(r.id) !== r.mark).map(r => ({ id: r.id, to: pick.get(r.id) })); const d = await call('attMark', { crn: info.crn, date: info.date, list }, prog('جارٍ التسجيل')); out.replaceChildren(); say(`سُجّل ${d.length} في رايات. راجع العمود الأخير في الصفحة.`); }
      const sel = r => h('select', { 'aria-label': r.name, onchange: e => { pick.set(r.id, e.target.value); refresh(); } }, ...[['P', 'حاضر'], ['A', 'غائب']].map(([v, t]) => h('option', { value: v, selected: pick.get(r.id) === v }, t)));
      const selOf = new Map(open.map(r => [r.id, sel(r)]));
      const fix = pend.map(x => h('label', { className: 'msg bad' }, x.state === 'many' ? `«${x.text}» يطابق أكثر من طالب: ` : `لم أجد «${x.text}»: `, h('select', { onchange: e => { const v = e.target.value; if (!v) unresolved.add(x); else { unresolved.delete(x); if (v !== '-') { pick.set(v, mode.value); selOf.get(v).value = mode.value; } } refresh(); } }, h('option', { value: '' }, 'اختر'), ...(x.ids.length ? open.filter(r => x.ids.includes(r.id)) : open).map(r => h('option', { value: r.id }, r.name)), h('option', { value: '-' }, 'تجاهل هذا الاسم'))));
      const order = [...open].sort((a, b) => (pick.get(a.id) === 'A' ? 0 : 1) - (pick.get(b.id) === 'A' ? 0 : 1));
      out.replaceChildren(cnt, ...fix, h('table', {}, ...order.map(r => h('tr', { className: named.get(r.id) ? 'warn' : '' }, h('td', {}, r.name, h('div', { className: 'n' }, named.get(r.id) ? `كتبتَ «${named.get(r.id)}»، فتأكد` : r.mark ? 'مسجّل من قبل: ' + (r.mark === 'P' ? 'حاضر' : 'غائب') : '')), h('td', {}, selOf.get(r.id))))), h('div', { className: 'row' }, go)); refresh();
    };
    main.replaceChildren(ta, h('div', { className: 'row' }, dictate(ta)), h('label', {}, mode), h('label', {}, over, ' عدّل المسجّل من قبل أيضًا'), h('div', { className: 'row' }, B('راجع', review, true)), msg, out);
  }

  /* الكشوف */
  function viewLists() {
    const name = i => `${i.title} ${i.crn}`.replace(/[^\p{L}\p{N} _-]/gu, ' ');
    const roster = async () => {
      const i = await call('attInfo'), { dates, rows } = await call('attExport', { phones: true }, prog('جارٍ القراءة')), m = { P: 'ح', A: 'غ', C: 'م', '': '-' };
      const aoa = [['م', 'الرقم التدريبي', 'الاسم', 'الجوال', 'إجمالي الغياب', 'الحالة', ...dates], ...rows.map((r, k) => [k + 1, r.id, r.name, r.phone, dates.filter(d => r.marks[d] === 'A').length, r.status, ...dates.map(d => m[r.marks[d] ?? ''])]), [], ['', '', 'ح حاضر، غ غائب، م محاضرة ملغاة لا تُحسب، - لم يُرصد']];
      save('غياب ' + name(i), [[i.crn, aoa, [5, 14, 40, 13, 13, 26, ...dates.map(() => 12)]]]); say(`نزل كشف ${rows.length} طالبًا. وللتحضير افتح الشعبة من جديد من قائمة المقررات.`);
    };
    const files = async () => {
      const i = await call('attInfo'), { rows } = await call('attExport', { phones: false }, prog('جارٍ القراءة')), live = rows.filter(r => !r.closed), P = []; 
      const get = r => chrome.runtime.sendMessage({ type: 'open', url: `https://rytstuss-oc.tvtc.gov.sa/StudentSelfService/ssb/studentProfile?term=${i.term}&studentId=${r.id}` });
      for (let k = 0; k < live.length; k++) {
        prog('ملفات الطلاب')(k + 1, live.length); let d = await get(live[k]); if (d.err) d = await get(live[k]);
        if (d.err && k === 0) { chrome.runtime.sendMessage({ type: 'close' }); throw new Error('لم تفتح ملفات الطلاب. سجّل دخولك في رايات، وتأكد أن حسابك يعرضها.'); }
        P.push({ ...live[k], ...d });
      }
      chrome.runtime.sendMessage({ type: 'close' });
      save('ملفات طلاب ' + name(i), [['الطلاب', [['الرقم التدريبي', 'الاسم', 'المعدل', 'المرشد', 'عدد المقررات', 'ملاحظة'], ...P.map(p => [p.id, p.name, p.gpa ? +p.gpa || p.gpa : '', p.advisor || '', p.courses?.length ?? '', p.err || ''])], [14, 40, 9, 30, 13, 16]], ['المقررات', [['الرقم التدريبي', 'الاسم', 'المقرر', 'الرمز', 'الرقم المرجعي', 'الساعات', 'المدرب', 'حالة التسجيل'], ...P.flatMap(p => (p.courses || []).map(c => [p.id, p.name, c.title, c.code, c.crn, +c.hours || c.hours, c.teacher, c.status]))], [14, 36, 32, 14, 13, 8, 28, 28]]]); say(`نزلت ملفات ${P.filter(p => !p.err).length} من ${P.length}.`);
    };
    main.replaceChildren(h('p', {}, 'تُحفظ الكشوف في جهازك، وفيها بيانات متدربين، فلا تشاركها إلا مع من له حق.'), h('div', { className: 'row' }, B('كشف الغياب والجوالات', roster, true)), h('p', { className: 'n' }, 'ملف Excel فيه كل محاضرات الفصل.'), h('div', { className: 'row' }, B('المعدل والمرشد والمقررات', files)), h('p', { className: 'n' }, 'يفتح ملف كل طالب في تبويب خلفي، فقد يطول. اتركه حتى ينتهي.'), msg);
  }

  /* الدرجات */
  function viewGrades() {
    const ta = h('textarea', { id: 'grades', placeholder: 'اسم ثم درجة في كل سطر، مثل: ياسر الحربي 55' }), out = h('div'), file = h('input', { type: 'file', accept: '.xlsx', hidden: true });
    const key = r => [r.id, r.name, '', r.max];
    const blank = async () => { const r = await call('gradeRows'); save(`درجات ${r[0].part} ${r[0].crn}`.trim(), [[r[0].crn || 'درجات', [['الرقم الجامعي', 'الاسم', 'الدرجة', 'من', 'المكوّن', 'الشعبة'], ...r.map(x => [...key(x), x.part, x.crn])], [14, 40, 10, 8, 18, 10]]]); say(`نزل ملف فارغ فيه ${r.length} طالبًا. املأ عمود «الدرجة» ثم ارفعه هنا.`); };
    const review = async given => {
      const rows = await call('gradeRows'), by = new Map(rows.map(r => [r.id, r])), list = [], bad = [];
      for (const g of given || C.parseGrades(ta.value, rows)) {
        const r = g.ids.length === 1 ? by.get(g.ids[0]) : null, v = g.value;
        if (!r) bad.push(`«${g.text}»: ${g.state === 'many' ? 'يطابق أكثر من طالب، فاكتب اسمه أطول أو رقمه' : 'ليس في هذه القائمة'}`);
        else if (v === null || !Number.isFinite(v)) bad.push(`${r.name}: الدرجة غير واضحة`);
        else if (v < 0 || v > r.max) bad.push(`${r.name}: ${v} خارج المدى، والحد ${r.max}`);
        else if (r.locked) bad.push(`${r.name}: خانته مقفلة في رايات`);
        else if (list.some(x => x.id === r.id)) bad.push(`${r.name}: مكرر، فأبقِ سطرًا واحدًا`);
        else if (r.old === '' || +r.old !== v) list.push({ ...r, value: v, check: g.state === 'check' ? g.text : '' });
      }
      const changed = list.filter(x => x.old !== '').length, miss = rows.filter(r => r.old === '' && !r.locked && !list.some(x => x.id === r.id));
      const go = B(`عبّئ ${list.length} في الصفحة`, async () => { const d = await call('gradeFill', { list: list.map(({ id, value }) => ({ id, value })), crn: rows[0].crn, part: rows[0].part }, prog('جارٍ التعبئة')); out.replaceChildren(); say(`عُبّئت ${d.length} درجة في الصفحة ولم تُحفظ بعد. راجعها ثم اضغط «حفظ» في رايات.`); }, true);
      if (bad.length || !list.length) { go.disabled = true; go.dataset.d = 1; }
      out.replaceChildren(...[h('p', {}, `${rows[0].part} ${rows[0].crn}: ${list.length} درجة${changed ? `، منها ${changed} تعديل على درجة سابقة` : ''}. ${miss.length ? `وبلا درجة: ${miss.length}.` : ''}`), ...bad.map(t => h('div', { className: 'msg bad' }, t)), bad.length ? h('p', {}, 'صحّح هذه الأسطر ثم أعد المراجعة.') : null, h('table', {}, h('tr', {}, h('th', {}, 'الطالب'), h('th', {}, 'السابقة'), h('th', {}, 'الجديدة')), ...list.map(x => h('tr', { className: x.check || x.old !== '' ? 'warn' : '' }, h('td', {}, x.name, x.check ? h('div', { className: 'n' }, `كتبتَ «${x.check}»، فتأكد`) : null), h('td', {}, x.old || '-'), h('td', {}, String(x.value))))), changed ? h('p', {}, 'اختر «سبب تغيير الدرجة» في رايات لكل درجة عدّلتها قبل الحفظ.') : null, h('div', { className: 'row' }, go)].filter(Boolean));
    };
    file.addEventListener('change', run(async () => {
      const f = file.files[0]; file.value = ''; if (!f) return; const wb = X.read(await f.arrayBuffer()), a = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
      const k = a.findIndex(r => r.some(c => /الرقم/.test(c)) && r.some(c => String(c).trim() === 'الدرجة')); if (k < 0) throw new Error('لم أجد عمودي «الرقم الجامعي» و«الدرجة» في الملف.');
      const H = a[k].map(c => String(c).trim()), at = t => H.findIndex(c => c === t), iid = H.findIndex(c => /^الرقم/.test(c)), ig = at('الدرجة'), ip = at('المكوّن'), ic = at('الشعبة'), cur = await call('gradeRows'), body = a.slice(k + 1).filter(r => /^\d{9}$/.test(String(r[iid]).trim()));
      if (body.some(r => (ic >= 0 && r[ic] && String(r[ic]) !== cur[0].crn) || (ip >= 0 && r[ip] && r[ip] !== cur[0].part))) throw new Error('هذا الملف لشعبة أو مكوّن آخر غير المفتوح أمامك.');
      await review(body.filter(r => String(r[ig]).trim() !== '').map(r => { const id = String(r[iid]).trim(), v = C.digits(r[ig]).trim(); return { text: id, ids: [id], state: 'ok', value: /^\d+(\.\d+)?$/.test(v) ? +v : NaN }; }));
    }));
    main.replaceChildren(h('div', { className: 'row' }, B('نزّل ملفًا فارغًا', blank), h('button', { className: 'b', type: 'button', onclick: () => file.click() }, 'ارفع الملف المعبّأ'), file), ta, h('div', { className: 'row' }, dictate(ta), B('راجع', () => review(), true)), msg, out);
  }

  const box = h('section', { className: 'box', 'aria-label': 'مساعد المدرب', hidden: true }, h('header', {}, h('b', {}, 'مساعد المدرب (أداة غير رسمية)'), h('button', { type: 'button', onclick: () => show(false) }, 'إغلاق')), nav, main);
  const opener = h('button', { className: 'open', type: 'button', onclick: () => show(true) }, 'مساعد المدرب');
  function draw() { rec?.stop(); say(''); if (isGrade()) { nav.replaceChildren(); return viewGrades(); } nav.replaceChildren(...[['mark', 'التحضير'], ['lists', 'الكشوف']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(tab === k), onclick: () => { if (!busy) { tab = k; draw(); } } }, t))); tab === 'mark' ? viewMark() : viewLists(); }
  function show(v) { box.hidden = !v; box.style.display = v ? '' : 'none'; opener.style.display = v ? 'none' : ''; if (v && !main.childNodes.length) draw(); }
  root.append(opener, box); show(false);
})();
