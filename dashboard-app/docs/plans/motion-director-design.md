# Motion Director dashboard design

## Scope

Register Motion Director in Cloudtransition’s Agents tab. Extend its existing runner card with a Salsa Segura production form and review panel. Use the existing model catalogue and provider gates, `/api/skills/run`, worker, and execution log. Use the marketing workspace’s existing Remotion compositions and renderer. Do not add a queue, scheduler, worker service, model picker, or publishing integration.

## Create a production

Use a server-owned catalogue of campaign templates, dated city entries, and approved brand assets. The form takes a model from the existing picker, an operating mode (Storyboard only or Storyboard and render), a creative brief, template, optional city and inclusive date range, uploaded creative references, brand asset IDs, duration, aspect ratio, and preview or final quality when rendering. City campaigns require a city. Validate paired dates, selected IDs, supported ratios (9:16, 16:9, 1:1), and duration against the template’s allowable timing before starting a model call. Training, source changes, publishing, and paid media generation are outside this workflow.

## Execute and save

Nest immutable attempts under a private production directory keyed by server-generated IDs. Keep input metadata, local uploads, the structured storyboard, approved renderer props, media, and QA evidence there. Revisions create a new attempt that links to its parent and carries forward its inputs, plus revision notes. Never overwrite the parent’s artifacts or review. Reuse the existing dashboard run ID and log for execution provenance; store production and review state separately from execution state.

Use the scoped agent pattern. Treat briefs, references, model outputs, and revision notes as untrusted data. Keep uploaded media local by default; any provider transfer requires explicit approval of the files and destination. Reject unsupported file types, oversized requests, and path or symlink escapes. The model cannot run the renderer directly or write shared source files. Validate its structured storyboard and renderer props before invoking the fixed local render command through the existing worker. Write outputs to the attempt directory rather than the renderer’s shared default output paths. Preview uses reduced resolution; final uses the brand’s delivery dimensions. Both preserve timing and aspect ratio.

## Review

Show execution status, saved logs, storyboard with scene timings, playable MP4, and QA for the selected attempt. Provide history and retain it across restarts. Expose only known artifact types by production and attempt ID; never resolve arbitrary paths from a request or model output. Keep status and failure details visible when no video exists. QA records measured duration, frame size, frame rate, codec, and opening and closing frame evidence. Legibility, brand compliance, and rights clearance remain human checks; do not report them as passed automatically.

Record approval, rejection, or revision requests against the exact attempt. Approval of a storyboard is not approval of rendered media. Approval never publishes. An interrupted or failed render remains in history and cannot be mistaken for a completed export. Conflicting review writes must not silently overwrite each other.

## Acceptance

Exercise the card in an isolated dashboard: select a model and submit each operating mode, upload a supported reference, inspect the execution log, review the storyboard, play a short local render, and inspect its QA. Approve one attempt, reject another, then request a revision and verify the original artifacts remain unchanged. Reload and restart to verify history. Cover disallowed providers, invalid dates and durations, unsafe uploads and artifact paths, duplicate submits, renderer failure, and stale review writes. Verify a neighboring agent card still starts through the same catalogue and runner. Keep live provider calls out of automated verification.
