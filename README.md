# Grounded or Not

A small Node.js CLI that compares claims in an answer with a reference policy. It uses deterministic text matching and needs no API, account, or external packages.

## Requirements and setup

Install Node.js 18 or newer. Open a terminal in the project folder.

```sh
node --version
npm test
npm start -- --examples
```

There are no dependencies to install. On Windows, if PowerShell blocks the npm script, use `npm.cmd test` and `npm.cmd start -- --examples`.

## Check your own text

Save the policy in `policy.txt` and the answer in `answer.txt`, using UTF-8. Then run

```sh
node src/cli.js --reference policy.txt --answer answer.txt
```

The CLI prints an overall verdict, each claim, its verdict, an explanation, and the closest reference statement when available. Run `node src/cli.js --help` for usage.

## Examples

The example policy says customers can request a refund within 30 days of purchase and refunds are processed within 7 business days after approval.

| Answer | Overall verdict |
| --- | --- |
| Customers can request a refund within 30 days of purchase. | Supported |
| Customers can request a refund within 90 days. | Unsupported |
| Customers can request a refund within 30 days of purchase, and refunds are processed within 2 days. | Partially Supported |

The last example contains one matching claim and one claim with a conflicting duration.

## How it works

1. `extractClaims` splits text at sentence boundaries, semicolons, and line breaks. It also splits some common clauses joined by “and” or “but.”
2. The checker lowercases words, removes articles, and normalizes some number words and written dates. It compares each claim with each reference statement.
3. An ordered match receives Supported. Conflicting numbers, common units, or negation can produce Unsupported. A sufficiently similar statement with other differences can receive Partially Supported. Claims without a close match receive Unsupported.
4. `summarize` combines the verdicts. A mix of supported and unsupported claims, or any partial verdict, produces Partially Supported.

## Project files

- `src/checker.js` contains extraction, comparison, and summary functions.
- `src/cli.js` reads files or runs examples and prints results.
- `src/examples.js` contains the three sample cases.
- `test/checker.test.js` uses Node's built in test runner.
- `package.json` defines commands and the Node version.
- `.gitignore` excludes dependency and coverage folders.

## Limitations

This is a text matcher, and its verdicts need human review. It can miss paraphrases, implications, pronouns, exceptions, and claims joined in ways the splitter does not recognize. Shared words can produce a partial verdict even when meanings differ. It recognizes a limited set of number words, date formats, and units. It does not resolve ambiguous dates, compare ranges mathematically, or establish that a policy is internally consistent. A matching statement can be selected even when another statement contradicts it.

## Future improvements

Add richer sentence parsing, explicit handling of ranges and units, and detection of contradictions across the whole policy. Evaluate semantic matching against a larger set of labeled examples.
