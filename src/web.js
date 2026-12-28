import { checkClaims, summarize } from './checker.js';
import { examples } from './examples.js';

const form = document.querySelector('#checker-form');
const referenceInput = document.querySelector('#reference');
const answerInput = document.querySelector('#answer');
const emptyState = document.querySelector('#empty-state');
const results = document.querySelector('#results');
const claimList = document.querySelector('#claim-list');
const overallVerdict = document.querySelector('#overall-verdict');
const overallNote = document.querySelector('#overall-note');
const summaryCard = document.querySelector('#summary-card');
const summaryMark = document.querySelector('#summary-mark');
const countRow = document.querySelector('#count-row');
const notice = document.querySelector('#notice');
const copyButton = document.querySelector('#copy-button');
const downloadButton = document.querySelector('#download-button');
let latestReport = '';

const verdictClass = {
  Supported: 'supported',
  'Partially Supported': 'partial',
  Unsupported: 'unsupported'
};

function setNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.toggle('error', isError);
}

function updateCount(input, output) {
  document.querySelector(output).textContent = input.value.length.toLocaleString() + ' characters';
}

function addText(parent, tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function formatReport(reference, answer, verdict, checked) {
  const lines = [
    'Grounded or Not — Claim Check',
    'Overall: ' + verdict,
    'Claims checked: ' + checked.length,
    ''
  ];
  checked.forEach((item, index) => {
    lines.push((index + 1) + '. ' + item.verdict + ': ' + item.claim);
    lines.push('Why: ' + item.explanation);
    lines.push('Reference: ' + (item.evidence || 'No close reference statement found.'));
    lines.push('');
  });
  lines.push('Review the source and claims yourself. This is a deterministic text matcher.');
  return lines.join('\n');
}

function showResults(reference, answer) {
  const checked = checkClaims(reference, answer);
  const verdict = summarize(checked);
  latestReport = formatReport(reference, answer, verdict, checked);
  overallVerdict.textContent = verdict;
  overallNote.textContent = checked.length + (checked.length === 1 ? ' claim reviewed' : ' claims reviewed');
  summaryCard.dataset.verdict = verdict;
  summaryMark.textContent = verdict === 'Supported' ? '✓' : verdict === 'Unsupported' ? '×' : '◐';

  const counts = {
    Supported: checked.filter(item => item.verdict === 'Supported').length,
    'Partially Supported': checked.filter(item => item.verdict === 'Partially Supported').length,
    Unsupported: checked.filter(item => item.verdict === 'Unsupported').length
  };
  countRow.replaceChildren();
  for (const [label, count] of Object.entries(counts)) {
    const pill = document.createElement('span');
    pill.className = 'count-pill';
    const number = document.createElement('strong');
    number.textContent = String(count);
    pill.append(number, document.createTextNode(label));
    countRow.append(pill);
  }

  claimList.replaceChildren();
  checked.forEach((item, index) => {
    const card = document.createElement('article');
    card.className = 'claim-card';
    const top = document.createElement('div');
    top.className = 'claim-top';
    const textBlock = document.createElement('div');
    addText(textBlock, 'div', 'claim-number', 'Claim ' + (index + 1));
    addText(textBlock, 'p', 'claim-text', item.claim);
    const badge = addText(top, 'span', 'verdict-chip ' + verdictClass[item.verdict], item.verdict);
    badge.setAttribute('aria-label', 'Verdict: ' + item.verdict);
    top.prepend(textBlock);
    card.append(top);
    addText(card, 'p', 'claim-explanation', item.explanation);
    const evidence = document.createElement('div');
    evidence.className = 'evidence';
    addText(evidence, 'strong', '', item.evidence ? 'Closest reference' : 'Reference');
    evidence.append(document.createTextNode(item.evidence || 'No close reference statement was found.'));
    card.append(evidence);
    claimList.append(card);
  });

  emptyState.hidden = true;
  results.hidden = false;
  copyButton.disabled = false;
  downloadButton.disabled = false;
  setNotice('Review the reference beside each claim before relying on the verdict.');
}

function loadExample() {
  const example = examples[Number(document.querySelector('#example-select').value)];
  referenceInput.value = example.reference;
  answerInput.value = example.answer;
  updateCount(referenceInput, '#reference-count');
  updateCount(answerInput, '#answer-count');
  setNotice('Example loaded. Select “Check claims” to review it.');
  referenceInput.focus();
}

async function loadFile(input, target) {
  const file = input.files?.[0];
  if (!file) return;
  if (file.size > 1024 * 1024) {
    setNotice('Please choose a text file smaller than 1 MB.', true);
    input.value = '';
    return;
  }
  try {
    target.value = await file.text();
    updateCount(target, target === referenceInput ? '#reference-count' : '#answer-count');
    setNotice(file.name + ' loaded in this browser.');
  } catch {
    setNotice('That file could not be read. Try a plain text .txt or .md file.', true);
  }
  input.value = '';
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const reference = referenceInput.value.trim();
  const answer = answerInput.value.trim();
  if (!reference || !answer) {
    setNotice('Add both a reference document and an answer first.', true);
    return;
  }
  showResults(reference, answer);
});

referenceInput.addEventListener('input', () => updateCount(referenceInput, '#reference-count'));
answerInput.addEventListener('input', () => updateCount(answerInput, '#answer-count'));
document.querySelector('#load-example').addEventListener('click', loadExample);
document.querySelector('#reference-file').addEventListener('change', event => loadFile(event.currentTarget, referenceInput));
document.querySelector('#answer-file').addEventListener('change', event => loadFile(event.currentTarget, answerInput));

document.querySelector('#clear-button').addEventListener('click', () => {
  form.reset();
  updateCount(referenceInput, '#reference-count');
  updateCount(answerInput, '#answer-count');
  emptyState.hidden = false;
  results.hidden = true;
  latestReport = '';
  copyButton.disabled = true;
  downloadButton.disabled = true;
  setNotice('');
  referenceInput.focus();
});

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(latestReport);
    setNotice('Report copied to clipboard.');
  } catch {
    setNotice('Clipboard access is unavailable in this browser. Use Download instead.', true);
  }
});

downloadButton.addEventListener('click', () => {
  const blob = new Blob([latestReport], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'grounded-or-not-report.txt';
  link.click();
  URL.revokeObjectURL(url);
  setNotice('Report downloaded.');
});
