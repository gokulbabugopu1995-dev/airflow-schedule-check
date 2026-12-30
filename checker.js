'use strict';

// A small delimited-text parser for exported schedules. Keep original line numbers.
function parse(text, sep) {
  const rows = [];
  let fields = [], value = '', line = 1, start = 1, quoted = false, closed = false;
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n';
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (c === '"') { quoted = false; closed = true; }
      else { value += c; if (c === '\n') line++; }
    } else if (c === sep || c === '\n') {
      fields.push(value.trim());
      value = ''; closed = false;
      if (c === '\n') {
        if (fields.length > 1 || fields[0]) rows.push({line: start, fields});
        fields = []; start = ++line;
      }
    } else if (c === '"' && !value && !closed) quoted = true;
    else if (closed || c === '"') throw Error('Unexpected quote or text on line ' + line);
    else value += c;
  }
  if (quoted) throw Error('Unclosed quote starting on line ' + start);
  return rows;
}

function readSchedule(text) {
  if (/[\u0000\uFFFD]/.test(text)) throw Error('Check the encoding. Export as UTF-8 or UTF-16 with a byte order mark.');
  let best, failure;
  for (const sep of ['\t', ';', ',']) {
    try {
      const rows = parse(text, sep);
      const index = rows.findIndex(r => r.fields.length >= 2);
      if (index < 0) continue;
      const width = rows[index].fields.length;
      const body = rows.slice(index + 1);
      const score = body.filter(r => r.fields.length === width).length;
      if (!best || score > best.score) best = {headers: rows[index].fields, body, score};
    } catch (e) { failure = e; }
  }
  if (!best) throw failure || Error('Expected at least two columns. Check the header and delimiter.');
  if (!best.body.length) throw Error('No equipment rows after the header.');
  return best;
}

function audit(schedule, tag, flow) {
  const {headers, body} = schedule;
  if (![tag, flow].every(i => Number.isInteger(i) && i >= 0 && i < headers.length) || tag === flow)
    throw Error('Choose two different columns.');
  const counts = new Map();
  const key = r => r.fields[tag].trim().toUpperCase();
  for (const r of body) {
    if (r.fields.length === headers.length && key(r))
      counts.set(key(r), (counts.get(key(r)) || 0) + 1);
  }
  const issues = [];
  for (const row of body) {
    const mark = row.fields[tag] || '', air = row.fields[flow] || '';
    const flag = reason => issues.push([row.line, mark, air, reason]);
    if (row.fields.length !== headers.length) {
      flag('Column count mismatch');
      continue;
    }
    if (!mark) flag('Missing tag');
    else if (counts.get(key(row)) > 1) flag('Duplicate tag');
    if (!air) flag('Missing airflow');
    else {
      const match = air.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(?:cfm|l\/s|m[³3]\/(?:h|s))?$/i);
      if (!match || !Number.isFinite(Number(match[1]))) flag('Check airflow format');
      else if (Number(match[1]) <= 0) flag('Non-positive airflow');
    }
  }
  return issues;
}

function report(issues) {
  const cell = value => {
    let s = String(value);
    if (/^\s*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return [['Source line', 'Tag', 'Airflow', 'Finding'], ...issues]
    .map(row => row.map(cell).join(',')).join('\r\n');
}
if (typeof module !== 'undefined') module.exports = {readSchedule, audit, report};
