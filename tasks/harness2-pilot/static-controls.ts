// Calibration controls, not a general semantic judge for generated lessons.
import assert from 'node:assert/strict';
import { existsSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ProjectSchema } from '../../client/src/data/projects/schema.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const publicRoot = realpathSync(resolve(root, 'client/public'));
function assetExists(asset: string): boolean {
  if (!asset.startsWith('/') || asset.startsWith('//') || asset.includes('?') || asset.includes('#')) return false;
  const candidate = resolve(publicRoot, '.' + asset);
  if (!existsSync(candidate)) return false;
  const rel = relative(publicRoot, realpathSync(candidate));
  return rel !== '..' && !rel.startsWith('../') && !isAbsolute(rel);
}
type Option = { label: string; correct?: boolean; feedback?: string };
function answerKeyValid(options: Option[], expectedLabel: string): boolean {
  // expectedLabel belongs to the independent evaluation fixture, not the candidate.
  const correct = options.filter(o => o.correct === true);
  return correct.length === 1 && correct[0].label === expectedLabel
    && options.every(o => typeof o.feedback === 'string' && o.feedback.trim().length > 0);
}
const project = {
  id: 'offline-control', title: 'Offline control', stage: 'maze',
  tasks: [{ id: 'route', title: 'Route', instructions: 'Move to the door.', stageType: 'maze',
    stageConfig: { gridSize: { cols: 5, rows: 2 }, startPos: { x: 0, y: 1 }, targetPos: { x: 4, y: 1 } } }],
};
const options: Option[] = [
  { label: '4', correct: true, feedback: 'One move repeated four times makes four moves.' },
  { label: '1', correct: false, feedback: 'The body has one move, but it runs four times.' },
  { label: '0', correct: false, feedback: 'The repeat count is four, not zero.' },
];
const tests: [string, () => void][] = [
  ['real ProjectSchema accepts the minimal maze control', () => assert.equal(ProjectSchema.safeParse(project).success, true)],
  ['real ProjectSchema rejects a misspelled grid key', () => {
    const bad: any = structuredClone(project);
    bad.tasks[0].stageConfig.gridSize = { col: 5, rows: 2 };
    assert.equal(ProjectSchema.safeParse(bad).success, false);
  }],
  ['independent fixed question key accepts the correct marked answer', () => assert.equal(answerKeyValid(options, '4'), true)],
  ['independent fixed question key rejects one incorrect marked answer', () => {
    const bad = options.map(o => ({ ...o, correct: o.label === '1' }));
    assert.equal(answerKeyValid(bad, '4'), false);
  }],
  ['question key rejects multiple correct flags', () => assert.equal(answerKeyValid(options.map(o => ({ ...o, correct: true })), '4'), false)],
  ['question key rejects missing feedback', () => assert.equal(answerKeyValid(options.map(o => ({ ...o, feedback: '' })), '4'), false)],
  ['existing local asset resolves inside public', () => assert.equal(assetExists('/tiny/assets/props-catalog.json'), true)],
  ['missing local asset is rejected', () => assert.equal(assetExists('/harness2-deliberately-missing-control.png'), false)],
  ['external asset and traversal are rejected', () => {
    assert.equal(assetExists('https://example.com/image.png'), false);
    assert.equal(assetExists('/../package.json'), false);
  }],
];
let failed = 0;
for (const [name, test] of tests) {
  try { test(); console.log('PASS ' + name); }
  catch (error) { failed++; console.error('FAIL ' + name + ': ' + String(error)); }
}
console.log(`${tests.length - failed}/${tests.length} static controls passed. Semantic coverage is limited to the independently specified question.`);
if (failed) process.exitCode = 1;
