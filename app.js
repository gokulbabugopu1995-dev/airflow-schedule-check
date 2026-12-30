'use strict';
const el = id => document.getElementById(id);
let schedule, issues, version = 0;
function reset() {
  el('results').hidden = true;
  el('error').textContent = '';
}
function check() {
  reset();
  try {
    issues = audit(schedule, +el('tag').value, +el('flow').value);
    const rows = new Set(issues.map(i => i[0])).size;
    el('summary').textContent = issues.length + ' findings · ' + rows + ' of ' + schedule.body.length + ' rows flagged';
    el('findings').replaceChildren();
    for (const item of issues.slice(0, 500)) {
      const row = el('findings').insertRow();
      for (const value of item) row.insertCell().textContent = value || '—';
    }
    el('note').textContent = issues.length > 500 ? 'Showing the first 500 findings. Download for the full list.' : '';
    el('save').disabled = !issues.length;
    el('results').hidden = false;
  } catch (e) { el('error').textContent = e.message; }
}
async function load(file) {
  const seq = ++version;
  reset();
  el('mapping').hidden = true;
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    if (seq !== version) return;
    const encoding = data[0] === 255 && data[1] === 254 ? 'utf-16le' :
      data[0] === 254 && data[1] === 255 ? 'utf-16be' : 'utf-8';
    schedule = readSchedule(new TextDecoder(encoding).decode(data));
    el('source').textContent = file.name + ' · ' + schedule.body.length + ' rows. Confirm the columns below.';
    for (const [id, pattern] of [['tag', /^(mark|tag|equipment tag|equipment id)$/i], ['flow', /air\s*flow/i]]) {
      const select = el(id);
      select.replaceChildren(new Option('Choose column', '-1'));
      schedule.headers.forEach((h, i) => select.add(new Option((i + 1) + '. ' + h, i)));
      select.value = String(schedule.headers.findIndex(h => pattern.test(h)));
      select.onchange = reset;
    }
    el('mapping').hidden = false;
    if (+el('tag').value >= 0 && +el('flow').value >= 0) check();
  } catch (e) { if (seq === version) el('error').textContent = e.message; }
}
el('file').onchange = event => { if (event.target.files[0]) load(event.target.files[0]); };
el('sample').onclick = () => {
  el('file').value = '';
  load(new File([`Mark,Level,Air Flow
AHU-01,Roof,4200 CFM
FCU-02,Level 1,250 L/s
fcu-02,Level 2,0
,Level 3,375 CFM
FCU-04,Level 3,
FCU-05,Level 4,TBC
FCU-06,Level 5,320 m³/h
`], 'sample.csv'));
};
el('run').onclick = check;
el('save').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF', report(issues)], {type:'text/csv'}));
  a.download = 'schedule-findings.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
