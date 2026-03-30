# Data Flow

```
+-------------------+       +-------------------+       +-------------------+
| GitHub API        |       | Anthropic API     |       | GitHub API        |
| (PR diff + meta   | ----> | (Claude reviews   | ----> | (review comment   |
|  fetched via       |       |  the diff)        |       |  posted to PR)    |
|  Octokit)         |       |                   |       |                   |
+-------------------+       +-------------------+       +-------------------+
```

## Step-by-step

1. **Fetch PR Data** -- The agent accepts a PR number as a CLI argument. It uses Octokit to fetch the pull request title, description, and full diff from the GitHub API.

2. **Build Review Prompt** -- The PR metadata and diff are assembled into a structured prompt that instructs Claude to review for security issues, code quality, missing tests, naming conventions, and accessibility. The prompt severity is adjusted based on the configured strictness level (lenient, standard, or strict).

3. **AI Review** -- The prompt is sent to the Anthropic API. Claude analyzes the diff and returns a structured review covering each review category.

4. **Post to GitHub** -- The review is posted as a comment on the pull request via the GitHub API using Octokit. The comment is formatted in Markdown for readability.

5. **Console Output** -- The full review is also printed to the console for immediate visibility.
