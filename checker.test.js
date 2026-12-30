const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {readSchedule, audit, report} = require('./checker.js');
const check = text => audit(readSchedule(text), 0, 1);
test('sample flags both copies of a tag and all airflow issues', () => {
  const results = audit(readSchedule(fs.readFileSync(__dirname + '/sample.csv', 'utf8')), 0, 2);
  assert.deepEqual(results.map(r => r[0]), [3,4,4,5,6,7]);
  assert.equal(results[0][3], 'Duplicate tag');
});
test('tab export with title and BOM', () => {
  assert.deepEqual(check('\uFEFFSchedule\r\nTag\tFlow\r\nA\t2.4 m³/s'), []);
});
test('quoted punctuation and multi-line values', () => {
  const rows = check('Tag;Flow\n"A;B\nC";1\n"X""Y";-2');
  assert.deepEqual(rows, [[4, 'X"Y', '-2', 'Non-positive airflow']]);
});
test('unknown formats and blank values', () => {
  assert.deepEqual(check('Tag,Flow\nA,"1,200"\n,').map(r=>r[3]),
    ['Check airflow format','Missing tag','Missing airflow']);
});
test('reject malformed input and repeated column mapping', () => {
  assert.throws(()=>check('Tag,Flow\n"A,2'));
  assert.throws(()=>check('Tag,Flow'));
  assert.throws(()=>audit(readSchedule('Tag,Flow\nA,4'),0,0));
  assert.equal(check('Tag,Flow\nA,3,B')[0][3], 'Column count mismatch');
});
test('spreadsheet formula prefixes escaped in downloaded report', () => {
  assert.ok(report([[1,'=1+1','@A','test']]).includes(`"'=1+1","'@A"`));
});
