# Job autofill

Chrome extension (MV3) plus a local Python helper that fills job-application forms on Greenhouse, Lever, Ashby, Workday, Indeed and iCIMS from your resume. Design and acceptance cases: [`docs/plans/job-autofill-extension/`](../docs/plans/job-autofill-extension/).

AutoFill never clears or overwrites what you already filled: prefilled text, chosen options, checked boxes and uploaded files are left exactly as they are.

## Install

1. Chrome → `chrome://extensions` → turn on **Developer mode** → **Load unpacked** → pick `job-autofill/extension/`.
2. Start the helper (stdlib Python 3, binds `127.0.0.1:8766` only):

   ```sh
   python3 job-autofill/helper/server.py serve
   ```

3. Pair: run `python3 job-autofill/helper/server.py pair`, paste the token into the extension popup.
   The Profile tab also takes a resume picked with the OS file chooser (`.pdf`, `.doc`, `.docx`, up to 10 MB); it is stored under `~/.config/job-autofill/uploads/` and used for upload slots. The picked resume is also an additional value source: contact details parsed from its text fill profile gaps the markdown resume lacks (the markdown stays primary). Typing a path still works.
4. AI drafts (optional): the default provider is **OpenRouter**, on the same key the dashboard and its agents use (`OPENROUTER_API_KEY`, read from the environment or `dashboard-app/.env`; no extra setup). Like the dashboard, the model list shows OpenRouter's free models only. To use Anthropic or OpenAI directly instead, store a key in the macOS Keychain (reads stdin, never echoes):

   ```sh
   python3 job-autofill/helper/server.py set-key anthropic   # or: set-key openai
   ```

   Then pick the provider and model in the popup. Every AI draft stays yellow for your review.

   **Subscription accounts, no API key**: pick **Claude account** or **ChatGPT account** to draft with the account you are signed in to in the `claude` CLI (Claude Pro/Max) or the `codex` CLI (ChatGPT Plus/Pro). Sign in once with `claude` / `codex login`; the helper runs the CLI with no tools, outside the repo, and finds it on `PATH` or in `/opt/homebrew/bin`, `/usr/local/bin` or `~/.local/bin` (launchd's `PATH` is minimal). Models: `sonnet`, `opus`, `haiku` for Claude; the models codex lists (`~/.codex/models_cache.json`) for ChatGPT. Before each call (cache hits excepted) the helper asks the dashboard for that account's usage (`GET http://127.0.0.1:8000/api/ai/usage`, override with `JOB_AUTOFILL_USAGE_URL`) and refuses the draft when the limit is reached. The check fails closed: with the dashboard stopped, account drafts show "usage unknown — start the dashboard". The popup shows the account's usage under the model (`Claude: 5h 75% · 7d 10%`).

Data lives in `JOB_AUTOFILL_HOME` (default `~/.config/job-autofill/`): config, manual profile fields, pairing token, answer cache, learned answers, run log. Nothing personal is written in the repo.

## Learning from missing fields

When a run leaves a field empty (no profile value, no AI draft), AutoFill watches it. What you type or pick there is sent to the helper:

- A profile field (ZIP, street, country, work authorization, sponsorship) is saved to your manual profile, where the popup shows and edits it. A resume field the resume lacks (for example LinkedIn) fills that gap only.
- Any other question — including paragraph textareas — is remembered by its label in `learned.json` and filled on the next form: green when the answer is 40 characters or less, yellow ("check it fits this job") when longer.
- Radio groups are remembered by their question text, never by an option label: a group whose options sit in per-option wrappers learns "Have you worked for … previously?", not "Yes".

Never learned: answers over 2000 characters, EEO questions, and identity or money fields (SSN, date of birth, passport, bank, card, password). Answers typed while the helper is offline wait in the extension and go out on the next sync. Edit or delete `~/.config/job-autofill/learned.json` to correct a learned answer.

Questions a run leaves empty are also listed in the popup under **Questions you haven't answered yet** (`questions.json`). Answer one there once and every later form gets it; answered questions drop off the list.

## Run at login

```sh
cp job-autofill/helper/launchd/com.cloudtransition.job-autofill.plist ~/Library/LaunchAgents/
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.cloudtransition.job-autofill.plist
```

Log: `~/.config/job-autofill/helper.log`. Stop: `launchctl bootout gui/$(id -u)/com.cloudtransition.job-autofill`. The plist points at this repo's path on the USB volume; edit `WorkingDirectory` if the repo moves.

## Tests

```sh
cd job-autofill && npm install && npm test && npm run check
```

## Troubleshooting

- **Helper offline**: filling still works from the profile and resume cached at the last sync; AI drafts show as unavailable and stay yellow. Start the helper and sync again.
- **Read requests look like POSTs**: Chrome omits the `Origin` header on GET fetches from extension pages and service workers, so the extension sends reads as `POST` with `X-HTTP-Method-Override: GET`. The helper requires `Origin: chrome-extension://…` on every request.
- **Popup shows "Not paired"**: the token is missing or was rejected. Run `server.py pair` and paste the token.
- **Port 8766 in use**: free it; the extension expects the helper on `127.0.0.1:8766`.
