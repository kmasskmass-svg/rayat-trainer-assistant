/* يعمل داخل صفحة رايات نفسها، ويستعمل أزرارها ودوالّها. لا يتصل بأي موقع آخر. */
(() => {
  const W = ms => new Promise(r => setTimeout(r, ms));
  const anchors = () => [...document.querySelectorAll('a.markAttendance-fullName-link[data-id]')];
  const fail = m => { throw new Error(m); };
  function scope() {
    const a = anchors()[0]; if (!a) fail('افتح كشف الشعبة أولًا: قائمة المقررات ثم «تسجيل الحضور».');
    let p = window.angular && angular.element(a).scope();
    while (p && !Object.prototype.hasOwnProperty.call(p, 'getGridData')) p = p.$parent;
    return p || fail('لم أتعرّف على صفحة الحضور. ربما تغيّرت واجهة رايات.');
  }
  const rowOf = a => angular.element(a).scope().row.studentCourseRegistration;
  const btnOf = a => [...a.closest('tr').querySelectorAll('button.attendance-control')].pop();
  const stateOf = b => !b ? null : b.classList.contains('attendance-blank') ? '' : b.classList.contains('attendance-present') ? 'P' : /غائب/.test(b.title + b.textContent) ? 'A' : '?';
  const expired = () => /رد غير متوقع من الخادم/.test(document.body.innerText);
  const fresh = () => { const ids = anchors().map(a => a.dataset.id); if (new Set(ids).size !== ids.length) fail('الكشف مكرر في الصفحة بعد التنزيل. ارجع إلى قائمة المقررات وافتح الشعبة من جديد ثم حضّر.'); };
  async function until(f, ms = 12000) { for (let t = 0; t < ms; t += 150) { if (f()) return true; if (expired()) fail('انقطعت جلسة رايات. حدّث الصفحة وافتح الشعبة من جديد.'); await W(150); } return false; }

  const api = {
    async attInfo() {
      const s = scope(), d = s.data.attendanceDates;
      return { crn: String(s.roster[0].studentCourseRegistration.courseReferenceNumber), term: String(s.roster[0].studentCourseRegistration.termCode), title: s.courseTitle, date: s.dateSelected, last: d[d.length - 1], total: s.totalRecords };
    },
    async attRows() {
      fresh();
      for (let g = 0; g < 60 && anchors().length < scope().totalRecords; g++) {
        const n = anchors().length, b = document.querySelector('button.next-page');
        if (!b || b.disabled) break;
        b.click(); if (!await until(() => anchors().length > n)) fail('لم تكتمل قائمة الطلاب. حدّث الصفحة وأعد المحاولة.'); await W(500);
      }
      fresh();
      if (anchors().length !== scope().totalRecords) fail('عدد الطلاب المعروض لا يساوي عدد الشعبة. حدّث الصفحة وأعد المحاولة.');
      return anchors().map(a => { const r = rowOf(a), b = btnOf(a); return { id: a.dataset.id, name: r.personFullName, status: r.courseRegistrationStatusDescription, closed: !!r.withdrawalStatusDate || !b || b.offsetParent === null || b.disabled, mark: stateOf(b) }; });
    },
    async attMark({ crn, date, list }, tick) {
      fresh(); const done = [];
      for (const { id, to } of list) {
        const s = scope(), d = s.data.attendanceDates;
        if (String(s.roster[0].studentCourseRegistration.courseReferenceNumber) !== crn || s.dateSelected !== date || d[d.length - 1] !== date) fail('تغيّرت الشعبة أو التاريخ أثناء التسجيل، فتوقفت. سُجّل قبلها: ' + done.length);
        const a = anchors().find(x => x.dataset.id === id); if (!a) fail('لم أجد الرقم ' + id + ' في الصفحة. سُجّل قبله: ' + done.length);
        for (let k = 0; k < 3 && stateOf(btnOf(a)) !== to; k++) {
          const was = stateOf(btnOf(a)), b = btnOf(a);
          if (!b || b.offsetParent === null || b.disabled || rowOf(a).withdrawalStatusDate) fail('خانة ' + rowOf(a).personFullName + ' مقفلة في رايات. سُجّل قبله: ' + done.length);
          b.click(); if (!await until(() => stateOf(btnOf(a)) !== was, 6000)) break; await W(300);
        }
        if (stateOf(btnOf(a)) !== to) fail('لم تثبت حالة ' + rowOf(a).personFullName + '، فتوقفت. سُجّل قبله: ' + done.length);
        done.push(id); tick(done.length, list.length);
      }
      return done;
    },
    async attExport({ phones }, tick) {
      const s0 = scope(), dates = [...s0.totalMeetingDates], keep = { per: s0.params.perPageValue, page: s0.params.pageOffset, d: s0.dateSelected }, R = new Map(), seen = new Set();
      const ends = []; for (let i = dates.length - 1; i > 0; i -= 5) ends.unshift(i); if (!ends.length) ends.push(0); if (ends[0] > 4) ends.unshift(4);
      try {
        for (let k = 0; k < ends.length; k++) {
          const s = scope(); s.params.perPageValue = 500; s.params.pageOffset = 1; s.dateSelected = dates[ends[k]];
          const was = s.data; s.getGridData(); if (!await until(() => scope().data !== was)) fail('لم يستجب رايات. حدّث الصفحة وأعد المحاولة.');
          const dt = scope().data; dt.attendanceDates.forEach(d => seen.add(d));
          for (const r of dt.roster) {
            const c = r.studentCourseRegistration, o = R.get(c.bannerId) || { id: c.bannerId, name: c.personFullName, status: c.courseRegistrationStatusDescription, closed: !!c.withdrawalStatusDate, marks: {} };
            for (const x of r.attendanceList) o.marks[x.meetingDate] = x.id === null || x.studentAttendanceIndicator === null ? '' : /^class cancelled/i.test(x.comment || '') ? 'C' : x.studentAttendanceIndicator ? 'P' : 'A';
            R.set(c.bannerId, o);
          }
          tick(k + 1, ends.length); await W(300);
        }
      } finally { const s = scope(); s.params.perPageValue = keep.per; s.params.pageOffset = keep.page; s.dateSelected = keep.d; }
      const rows = [...R.values()];
      if (rows.length !== scope().totalRecords || dates.some(d => !seen.has(d))) fail('الكشف ناقص، فلم أنزّله. حدّث الصفحة وأعد المحاولة.');
      if (phones) {
        const u = document.querySelector('#getStudentCard')?.dataset.endpoint, c = scope().roster[0].studentCourseRegistration;
        if (!u || !window.$) fail('بطاقة الطالب غير متاحة لحسابك.');
        for (let i = 0; i < rows.length; i++) {
          const f = await $.ajax({ type: 'GET', url: u, data: { termCode: c.termCode, bannerId: rows[i].id, courseReferenceNumber: c.courseReferenceNumber } });
          rows[i].phone = f?.data?.contactCard?.telephoneNumber?.displayPhone || ''; tick(i + 1, rows.length); await W(200);
        }
      }
      return { dates, rows };
    },
    async gradeRows() {
      const rows = [...document.querySelectorAll('td[data-name=score]')].filter(t => t.offsetParent).map(t => {
        const tr = t.closest('tr'), q = n => tr.querySelector('td[data-name=' + n + ']')?.innerText.trim() || '', i = t.querySelector('input');
        let m = {}; try { m = JSON.parse(i.getAttribute('row')); } catch (e) {}
        return { id: q('bannerId'), name: q('studentFullName'), max: +q('totalScore'), old: i ? i.value : t.innerText.trim(), locked: !i || i.disabled, crn: m.courseReferenceNumber || '', part: m.componentDescr || '' };
      });
      if (!rows.length) fail('افتح مكوّن الدرجة أولًا: سجل الدرجات، ثم الشعبة، ثم «المكونات»، ثم المكوّن، ثم «قائمة حضور الطلاب».');
      return rows;
    },
    async gradeFill({ list, crn, part }, tick) {
      const cur = await api.gradeRows(); if (cur.some(r => r.crn !== crn || r.part !== part)) fail('تغيّرت الشعبة أو المكوّن، فلم أعبّئ شيئًا.');
      const done = [];
      for (const { id, value } of list) {
        const t = [...document.querySelectorAll('td[data-name=score]')].find(t => t.closest('tr').querySelector('td[data-name=bannerId]')?.innerText.trim() === id), i = t && t.querySelector('input');
        if (!i || i.disabled) fail('خانة الرقم ' + id + ' مقفلة. عُبّئ قبلها: ' + done.length);
        i.focus(); i.value = String(value); for (const e of ['input', 'change', 'blur']) i.dispatchEvent(new Event(e, { bubbles: true })); await W(60);
        if (+i.value !== +value || i.classList.contains('error') || i.classList.contains('ng-invalid')) fail('لم يقبل رايات درجة الرقم ' + id + '. عُبّئ قبلها: ' + done.length + '، ولم يُحفظ شيء.');
        done.push(id); tick(done.length, list.length);
      }
      return done;
    }
  };
  addEventListener('message', async e => {
    const m = e.data; if (e.source !== window || e.origin !== location.origin || !m || m.ra !== 'call' || !Object.prototype.hasOwnProperty.call(api, m.fn)) return;
    const send = o => postMessage({ ra: 'reply', n: m.n, ...o }, location.origin);
    try { send({ ok: await api[m.fn](m.arg || {}, (i, of) => send({ tick: [i, of] })) }); } catch (x) { send({ err: x.message || 'تعذّر الاتصال برايات.' }); }
  });
})();
