# Grounded or Not

Grounded or Not checks whether statements in an answer are supported by a reference document. It is a small, deterministic text matcher with both a browser interface and a command-line interface.

## Try it online

Open the [Grounded or Not web app](https://vishalpimpare.github.io/grounded-or-not/). Paste a policy or guide, paste an answer, and select **Check claims**. The app splits the answer into claims, shows a verdict for each one, and displays the closest reference statement.

You can also load a `.txt` or `.md` file (up to 1 MB), try a built-in example, copy the report, or download it as a text file. Checks run in your browser. Your text is not sent to a server or saved by the app.

## Run the web app locally

Install Node.js 18 or newer, open a terminal in this folder, and run:

```powershell
npm.cmd run web
```

Open http://localhost:3000 in your browser. Press Ctrl+C in the terminal to stop it. The local server serves only the files used by the web app, not repository configuration or environment files; checking still runs in your browser.

## Use the command-line version

Run the included examples:

```powershell
npm.cmd start -- --examples
```

To check your own documents, save the reference in `policy.txt` and the answer in `answer.txt`, then run:

```powershell
node src/cli.js --reference policy.txt --answer answer.txt
```

The command prints an overall verdict, each individual claim, an explanation, and the closest reference statement when one is available. Run `node src/cli.js --help` for usage.

## How the verdict works

1. `extractClaims` splits the answer at sentence boundaries, semicolons, line breaks, and some common clauses joined by “and” or “but.”
2. The checker normalizes capitalization, some number words, and written dates. It compares each claim with every reference statement.
3. **Supported** means the words and values match in order. **Unsupported** means no close reference was found or an important detail such as a value, unit, or negation conflicts. **Partially Supported** means some words match, but the full claim is not established.
4. The overall verdict summarizes the individual claims. A mix of supported and unsupported claims, or any partial claim, produces **Partially Supported**.

These are wording checks, not proof that a policy is true or complete. Review the source and every result yourself. The checker can miss paraphrases, implications, exceptions, ambiguous dates, ranges, and contradictions between separate reference statements.

## Check and run tests

```powershell
npm.cmd test
npm.cmd run build
```

The project uses Node's built-in test runner and has no package dependencies. The build command checks JavaScript syntax.

## Deploy on GitHub Pages

The workflow in `.github/workflows/pages.yml` tests the project and deploys the web app after changes reach `main`. In the repository's **Settings → Pages**, choose **GitHub Actions** as the build and deployment source. The public app is served from the repository root.

## Project files

- `index.html`, `styles.css`, and `src/web.js` make up the browser interface.
- `src/checker.js` contains the deterministic claim comparison.
- `src/examples.js` contains the sample reference and answers.
- `src/cli.js` provides the command-line workflow.
- `src/web-server.js` serves the web files on localhost without a dependency.
- `src/public-files.js` lists the exact files the local server may serve.
- `test/checker.test.js` checks the verdicts and important-value conflicts.
- `.github/workflows/pages.yml` tests and deploys the site.
