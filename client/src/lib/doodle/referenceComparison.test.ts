import {test} from 'node:test';
import assert from 'node:assert/strict';
import {comparisonLabel} from './referenceComparison';
test('before/after claims distinguish improvement, unchanged success, failure and regression',()=>{
 assert.equal(comparisonLabel('not-what-i-drew','matches'),'Improved');
 assert.equal(comparisonLabel('matches','matches'),'Still matched');
 assert.equal(comparisonLabel('not-what-i-drew','not-what-i-drew'),'Still did not match');
 assert.equal(comparisonLabel('matches','not-what-i-drew'),'Got worse');
 assert.equal(comparisonLabel('unclear','matches'),'Needs another look');
 assert.equal(comparisonLabel('matches','no-result'),'Needs another look');
});
