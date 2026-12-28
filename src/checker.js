// A conservative text matcher. It does not understand meaning or infer facts.
const stopWords = new Set([
  'a', 'an', 'the'
]);

const numberWords = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  eleven: '11', twelve: '12', thirteen: '13', fourteen: '14',
  fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18',
  nineteen: '19', twenty: '20', thirty: '30', sixty: '60', ninety: '90'
};

const months = ['january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december'];

function normalize(text) {
  let result = text.toLowerCase().replace(/[’]/g, "'");
  // Normalize ISO dates and written month dates to the same token.
  const monthPattern = months.join('|');
  result = result.replace(new RegExp('\\b(' + monthPattern + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?[,]?\\s+(\\d{4})\\b', 'g'),
    (_, month, day, year) => year + '-' + String(months.indexOf(month) + 1).padStart(2, '0') + '-' + day.padStart(2, '0'));
  result = result.replace(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(' + monthPattern + ')\\s+(\\d{4})\\b', 'g'),
    (_, day, month, year) => year + '-' + String(months.indexOf(month) + 1).padStart(2, '0') + '-' + day.padStart(2, '0'));
  result = result.replace(/\b[a-z]+\b/g, word => numberWords[word] ?? word);
  return result;
}

function tokens(text) {
  // Keep dates, decimals and percentages intact for comparison.
  return normalize(text).match(/\d{4}-\d{2}-\d{2}|[+-]?\d+(?:\.\d+)?%?|[$£€<>=≤≥±]|[a-z]+(?:'[a-z]+)?/g) || [];
}

function contentWords(text) {
  return tokens(text).filter(word => !stopWords.has(word));
}

function values(text) {
  return tokens(text).filter(word => /^[+-]?\d/.test(word));
}

// Associate common units with nearby numbers to distinguish days from weeks.
function quantities(text) {
  const words = tokens(text);
  const units = /^(?:day|week|month|year|hour|minute|second|dollar|percent)s?$/;
  return words.flatMap((word, index) => {
    if (!/^[+-]?\d/.test(word)) return [];
    let next = index + 1;
    let qualifier = '';
    if (['business', 'calendar', 'working'].includes(words[next])) {
      qualifier = words[next] + ' ';
      next++;
    }
    const unit = units.test(words[next] || '') ? words[next].replace(/s$/, '') : '';
    return [{ value: word, unit: unit ? qualifier + unit : '' }];
  });
}

function hasNegation(text) {
  return /\b(?:no|not|never|cannot|can't|won't|isn't|aren't|doesn't|don't|without)\b/i.test(text);
}

// Split sentences and common independent clauses while keeping decimal numbers.
export function extractClaims(text) {
  if (typeof text !== 'string') throw new TypeError('Text must be a string.');
  return text.trim().split(/(?<=[.!?])\s+|[;\n]+/)
    .flatMap(sentence => sentence.split(/,?\s+(?:and|but)\s+(?=(?:the\s+\w+|customers|refunds|users|it|they|a\s+\w+)\s+(?:is|are|can|may|must|will|has|have|should|was|were)\b)/i))
    .map(claim => claim.trim().replace(/[,;]+$/, ''))
    .filter(Boolean);
}

function compareClaim(claim, evidence) {
  const claimWords = contentWords(claim);
  const evidenceWords = contentWords(evidence);
  if (!claimWords.length || !evidenceWords.length) return null;
  const evidenceSet = new Set(evidenceWords);
  const shared = [...new Set(claimWords)].filter(word => evidenceSet.has(word));
  if (!shared.length) return null;
  const score = shared.length / new Set(claimWords).size;
  const claimValues = values(claim);
  const evidenceValues = values(evidence);
  const valuesMatch = claimValues.length === 0 ||
    claimValues.every((value, index) => evidenceValues[index] === value);
  const claimQuantities = quantities(claim);
  const evidenceQuantities = quantities(evidence);
  const unitConflict = claimQuantities.some((quantity, index) =>
    quantity.unit && evidenceQuantities[index]?.unit &&
    quantity.unit !== evidenceQuantities[index].unit);
  const negationMatches = hasNegation(claim) === hasNegation(evidence);
  // Exact word order avoids treating extra qualifications as established facts.
  const ordered = claimWords.length === evidenceWords.length &&
    claimWords.every((word, index) => word === evidenceWords[index]);
  if (ordered && valuesMatch && negationMatches &&
      claimValues.length === evidenceValues.length) {
    return { verdict: 'Supported', explanation: 'The reference contains the claim words and matching values in order.', score };
  }
  // A conflicting value or negation overrides lexical overlap.
  if ((!valuesMatch || unitConflict || !negationMatches) && shared.length >= 2) {
    let explanation = 'An important detail conflicts with the closest reference statement.';
    if (!valuesMatch) {
      const mismatch = claimValues.findIndex((value, index) => evidenceValues[index] !== value);
      explanation = 'The answer uses ' + claimValues[mismatch] +
        ', while the reference uses ' + (evidenceValues[mismatch] ?? 'no matching value') + '.';
    } else if (unitConflict) {
      const mismatch = claimQuantities.findIndex((quantity, index) =>
        quantity.unit && evidenceQuantities[index]?.unit && quantity.unit !== evidenceQuantities[index].unit);
      explanation = 'The answer uses ' + claimQuantities[mismatch].unit +
        ', while the reference uses ' + evidenceQuantities[mismatch].unit + '.';
    } else if (!negationMatches) {
      explanation = 'The answer and reference disagree about whether this action is allowed or required.';
    }
    return { verdict: 'Unsupported', explanation, score };
  }
  if (shared.length >= 2 && score >= 0.4) {
    return { verdict: 'Partially Supported', explanation: 'Some words match, but the full claim is not established by this reference statement.', score };
  }
  return null;
}

export function checkClaims(reference, answer) {
  const evidence = extractClaims(reference);
  const claims = extractClaims(answer);
  return claims.map(claim => {
    const matches = evidence.map(statement => {
      const result = compareClaim(claim, statement);
      return result && { ...result, evidence: statement };
    }).filter(Boolean);
    const priority = { Supported: 2, 'Partially Supported': 1, Unsupported: 0 };
    matches.sort((a, b) => b.score - a.score || priority[b.verdict] - priority[a.verdict]);
    const best = matches[0];
    if (!best) return { claim, verdict: 'Unsupported', explanation: 'No sufficiently similar reference statement was found.', evidence: null };
    return { claim, verdict: best.verdict, explanation: best.explanation, evidence: best.evidence };
  });
}

// Summarize the individual verdicts for the whole answer.
export function summarize(results) {
  if (!results.length) return 'Unsupported';
  if (results.every(result => result.verdict === 'Supported')) return 'Supported';
  if (results.every(result => result.verdict === 'Unsupported')) return 'Unsupported';
  return 'Partially Supported';
}
