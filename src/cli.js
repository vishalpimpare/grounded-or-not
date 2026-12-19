import { readFileSync } from 'node:fs';
import { checkClaims, summarize } from './checker.js';
import { examples } from './examples.js';

function printResult(reference, answer) {
  const results = checkClaims(reference, answer);
  console.log('Overall: ' + summarize(results));
  for (const result of results) {
    console.log('\nClaim: ' + result.claim);
    console.log('Verdict: ' + result.verdict);
    console.log('Why: ' + result.explanation);
    if (result.evidence) console.log('Reference: ' + result.evidence);
  }
}

function main(args) {
  if (args.length === 1 && args[0] === '--examples') {
    for (const example of examples) {
      console.log('\n=== ' + example.name + ' ===');
      printResult(example.reference, example.answer);
    }
    return;
  }
  if (args.length === 4 && args[0] === '--reference' && args[2] === '--answer') {
    const reference = readFileSync(args[1], 'utf8');
    const answer = readFileSync(args[3], 'utf8');
    if (!reference.trim() || !answer.trim()) throw new Error('Both text files must contain text.');
    printResult(reference, answer);
    return;
  }
  if (args.length === 1 && args[0] === '--help') {
    console.log('Usage: node src/cli.js --examples');
    console.log('       node src/cli.js --reference policy.txt --answer answer.txt');
    return;
  }
  throw new Error('Use --examples or --reference policy.txt --answer answer.txt. See --help.');
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error('Error: ' + error.message);
  process.exitCode = 1;
}
