import test from 'node:test';
import assert from 'node:assert/strict';
import { checkClaims, extractClaims, summarize } from '../src/checker.js';
import { examples } from '../src/examples.js';

for (const [index, expected] of ['Supported', 'Unsupported', 'Partially Supported'].entries()) {
  test('example ' + (index + 1) + ' has the expected summary', () => {
    const { reference, answer } = examples[index];
    assert.equal(summarize(checkClaims(reference, answer)), expected);
  });
}

test('mixed claims are checked separately', () => {
  const { reference, answer } = examples[2];
  const results = checkClaims(reference, answer);
  assert.deepEqual(results.map(result => result.verdict), ['Supported', 'Unsupported']);
  assert.ok(results.every(result => result.explanation && result.evidence));
});

test('different durations and percentages cannot be supported', () => {
  for (const [reference, answer] of [
    ['Returns are accepted within 30 days.', 'Returns are accepted within 90 days.'],
    ['The discount is 10%.', 'The discount is 20%.'],
    ['The fee is 12.50 dollars.', 'The fee is 12.75 dollars.'],
    ['Refunds take 7 business days.', 'Refunds take 7 calendar days.'],
    ['Returns take 30 days.', 'Returns take 30 weeks.'],
    ['The balance is -10 dollars.', 'The balance is 10 dollars.'],
    ['The limit is < 30.', 'The limit is > 30.'],
    ['The fee is £30.', 'The fee is $30.']
  ]) {
    assert.notEqual(checkClaims(reference, answer)[0].verdict, 'Supported');
  }
});

test('conflicting values explain the exact mismatch', () => {
  const result = checkClaims(
    'Customers can return items within 30 days.',
    'Customers can return items within 90 days.'
  )[0];
  assert.equal(result.verdict, 'Unsupported');
  assert.match(result.explanation, /answer uses 90, while the reference uses 30/i);
});

test('unit and negation conflicts have clear explanations', () => {
  const unit = checkClaims('Refunds take 7 business days.', 'Refunds take 7 calendar days.')[0];
  assert.equal(unit.verdict, 'Unsupported');
  assert.match(unit.explanation, /calendar day.*business day/i);
  const negation = checkClaims('Customers can request refunds.', 'Customers cannot request refunds.')[0];
  assert.equal(negation.verdict, 'Unsupported');
  assert.match(negation.explanation, /disagree about whether/i);
});

test('dates are normalized and conflicting dates are rejected', () => {
  const reference = 'The deadline is January 15, 2026.';
  assert.equal(checkClaims(reference, 'The deadline is 2026-01-15.')[0].verdict, 'Supported');
  assert.equal(checkClaims(reference, 'The deadline is January 16, 2026.')[0].verdict, 'Unsupported');
  assert.equal(checkClaims(reference, 'The deadline is 15 January 2026.')[0].verdict, 'Supported');
});

test('number words and digits match', () => {
  assert.equal(checkClaims('Refunds take seven days.', 'Refunds take 7 days.')[0].verdict, 'Supported');
});

test('negation and timing changes are not supported', () => {
  assert.equal(checkClaims('Customers can request refunds.', 'Customers cannot request refunds.')[0].verdict, 'Unsupported');
  assert.notEqual(checkClaims('Refunds arrive after 7 days.', 'Refunds arrive within 7 days.')[0].verdict, 'Supported');
});

test('unrelated claims and empty answers are handled', () => {
  assert.equal(checkClaims('Refunds take 7 days.', 'Saturn has rings.')[0].verdict, 'Unsupported');
  assert.deepEqual(checkClaims('Policy text.', ''), []);
  assert.equal(summarize([]), 'Unsupported');
});

test('sentence extraction preserves decimals', () => {
  assert.deepEqual(extractClaims('The fee is 12.50 dollars. Fees apply.'), [
    'The fee is 12.50 dollars.', 'Fees apply.'
  ]);
});

test('invalid input is rejected', () => {
  assert.throws(() => checkClaims(null, 'Answer.'), TypeError);
});
