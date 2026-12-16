/* يقرأ من ملف الطالب المعدل والمرشد والمقررات لا غير */
(async () => {
  const id = new URLSearchParams(location.search).get('studentId'), T = e => (e?.textContent || '').trim();
  const cell = (r, n) => { const c = r.querySelector('td[data-property=' + n + ']'); return c ? (c.title || T(c.querySelector('a')?.firstChild) || T(c)) : ''; };
  const rows = () => [...document.querySelectorAll('tr')].filter(r => r.querySelector('td[data-property=crn]') && /\d{4,}/.test(cell(r, 'crn')));
  for (let i = 0; i < 60 && !(rows().length && T(document.querySelector('#spp_overall_gpa'))); i++) await new Promise(r => setTimeout(r, 300));
  chrome.runtime.sendMessage({ type: 'profile', data: {
    id, gpa: T(document.querySelector('#spp_overall_gpa')),
    advisor: [...document.querySelectorAll('.advisorOutput')].map(a => T(a.parentElement.querySelector('.facultyLinkClass'))).filter(Boolean).join('، '),
    courses: rows().map(r => ({ title: cell(r, 'title'), code: cell(r, 'description'), crn: cell(r, 'crn').match(/\d+/)[0], hours: cell(r, 'hours'), status: cell(r, 'registrationStatus'), teacher: cell(r, 'instructor') }))
  } }).catch(() => {});
})();
