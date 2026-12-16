// Interviews: one run at a time, and an explicit review step for email evidence.
(() => {
	const page = document.getElementById("page-interviews");
	if (!page) return;
	const batch = page.querySelector("[data-batch]");
	const email = page.querySelector("[data-email-updates]");
	const steps = [...batch.querySelectorAll("[data-batch-step]")];
	const stop = batch.querySelector("[data-batch-stop]");
	const kill = batch.querySelector("[data-batch-kill]");
	const summary = batch.querySelector("[data-batch-summary]");
	const readModel = batch.querySelector("[data-batch-model]");
	let running = false;
	let stopped = false;
	let killed = false;
	let activeRunId = null;
	let cancelRequest = null;
	let emailBusy = false;
	let emailRequest = 0;

	async function request(url, data) {
		const res = await fetch(url, data === undefined ? { cache: "no-store" } : {
			method: "POST",
			headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
			body: JSON.stringify(data),
		});
		return { status: res.status, ok: res.ok, body: await res.json() };
	}
	const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
	const runner = (skill) => page.querySelector(`#interviewAgents .run-item[data-skill="${CSS.escape(skill)}"]`);
	const readerModel = () => runner("job-reader")?.querySelector("[data-run-model]");
	const picked = (step) => [...step.querySelectorAll("[data-batch-input]:checked:not([data-batch-complete])")];
	// Live and inert editors both count: most entries stay inert until opened.
	const entries = () => window.interviewEntries?.all() || [...page.querySelectorAll("[data-interview]")];
	const isArchived = (input) => entries().some((e) => e.dataset.key === input.dataset.batchKey && e.hasAttribute("data-archived"));

	function syncChoices() {
		if (running) return;
		for (const step of steps) {
			const choices = step.querySelector("[data-batch-choices]");
			const eligible = new Set();
			const existing = new Map([...choices.querySelectorAll("[data-batch-input]")].map((input) => [input.value, input]));
			const selector = `[data-interview-pipeline] [data-agent-fill="${step.dataset.batchStep}"]`;
			for (const action of entries().flatMap((e) => [...e.querySelectorAll(selector)])) {
				const entry = action.closest("[data-interview]");
				if (entry.hasAttribute("data-archived")) continue;
				const value = action.dataset.agentInput;
				if (eligible.has(value)) continue;
				eligible.add(value);
				if (existing.has(value)) continue;
				const label = `${entry.dataset.company} · ${entry.dataset.role}`;
				const input = el("input");
				input.type = "checkbox";
				input.value = value;
				input.dataset.batchInput = "";
				input.dataset.batchKey = entry.dataset.key;
				input.dataset.batchLabel = label;
				const state = el("small");
				state.dataset.batchState = "";
				const choice = el("label", "", "iv-queue-choice");
				choice.append(input, el("span", label), state);
				choices.append(choice);
			}
			for (const [value, input] of existing) {
				if (!eligible.has(value) && !input.hasAttribute("data-batch-complete")) input.closest("label").remove();
			}
		}
		batchControls();
	}

	function batchControls() {
		readModel.disabled = running || readerModel()?.disabled !== false;
		for (const step of steps) {
			const button = step.querySelector("[data-batch-start]");
			const inputs = [...step.querySelectorAll("[data-batch-input]")];
			const eligible = inputs.some((input) => !input.hasAttribute("data-batch-complete"));
			button.hidden = !eligible;
			step.querySelector("[data-batch-empty]").hidden = eligible;
			const count = picked(step).length;
			button.textContent = `${step.querySelector("legend").textContent} (${count})`;
			button.disabled = running || !count || (step.dataset.batchStep === "job-reader" && !readModel.value);
			for (const input of inputs) input.disabled = running || input.hasAttribute("data-batch-complete");
		}
		stop.hidden = !running;
		stop.disabled = stopped;
		kill.hidden = !running;
		kill.disabled = killed;
	}

	function syncReadModelValue() {
		readModel.value = readerModel()?.value ?? "";
		batchControls();
	}

	function syncReadModel() {
		const source = readerModel();
		readModel.replaceChildren(...(source
			? [...source.children].map((option) => option.cloneNode(true))
			: [new Option("Model catalogue unavailable", "")]));
		source?.addEventListener("change", syncReadModelValue);
		syncReadModelValue();
	}

	function mark(input, state, detail = "") {
		const status = input.closest("label").querySelector("[data-batch-state]");
		status.dataset.batchState = state;
		status.textContent = detail ? `${state} · ${detail}` : state;
	}

	async function waitForRun(id) {
		for (;;) {
			await pause(2000);
			const res = await request("/api/skills/runs");
			const run = res.ok && res.body.runs.find((r) => r.id === id);
			if (!run) throw new Error("Could not confirm the active run. Check Agents before retrying.");
			if (run.status !== "running") return run;
		}
	}

	function cancelActiveRun() {
		if (!activeRunId || cancelRequest) return;
		cancelRequest = request(`/api/skills/runs/${encodeURIComponent(activeRunId)}/cancel`, {})
			.then((res) => res.ok ? "" : res.body.error || "Could not cancel the active run.")
			.catch(() => "Could not confirm cancellation.")
			.then((error) => {
				if (error) summary.textContent = `${error} No more applications will start.`;
				return error;
			});
	}

	async function queue(step) {
		const skill = step.dataset.batchStep;
		const item = runner(skill);
		const model = item?.querySelector("[data-run-model]")?.value;
		const effort = item?.querySelector("[data-run-effort]")?.value || null;
		if (!model) {
			summary.textContent = "Choose an available model in the matching Agents card, then start the queue.";
			return;
		}
		const items = picked(step);
		running = true;
		stopped = false;
		killed = false;
		batchControls();
		for (const input of items) mark(input, "Queued");
		let done = 0;
		let failed = 0;
		let cancelled = 0;
		let reason = "";
		let active;
		try {
			for (const input of items) {
				if (stopped) break;
				if (isArchived(input)) continue;
				active = input;
				let res;
				do {
					summary.textContent = `Starting ${input.dataset.batchLabel}…`;
					res = await request("/api/skills/run", { skill, model, effort, input: input.value, batch: true });
					if (res.status !== 409 || stopped) break;
					summary.textContent = `${res.body.error || "Agent busy"}. Retrying in 5 seconds.`;
					await pause(5000);
				} while (!stopped && !isArchived(input));
				if (res.status === 409) {
					if (!stopped && isArchived(input)) continue;
					break;
				}
				if (res.status === 429) {
					reason = res.body.error || "Model usage unavailable.";
					break;
				}
				if (!res.ok) {
					mark(input, "Failed", res.body.error || "Run could not start.");
					failed += 1;
					continue;
				}
				activeRunId = res.body.run.id;
				if (killed) cancelActiveRun();
				mark(input, "Running");
				if (!stopped) summary.textContent = `Running ${input.dataset.batchLabel}…`;
				document.dispatchEvent(new Event("runner:started"));
				const run = await waitForRun(activeRunId);
				activeRunId = null;
				if (cancelRequest) reason = await cancelRequest;
				cancelRequest = null;
				if (run.status === "done") {
					mark(input, "Done", run.output_check || "");
					input.checked = false;
					input.dataset.batchComplete = "";
					done += 1;
				} else if (run.status === "cancelled") {
					mark(input, "Cancelled");
					cancelled += 1;
				} else {
					mark(input, "Failed", run.output_check || "Open the run output in Agents.");
					failed += 1;
				}
			}
		} catch (err) {
			reason = err instanceof SyntaxError ? "Unexpected runner response. Check Agents before retrying." : err.message;
			if (active) mark(active, "Unconfirmed", "Check Agents before retrying");
		} finally {
			activeRunId = null;
			if (cancelRequest) reason = (await cancelRequest) || reason;
			cancelRequest = null;
			if (killed) {
				for (const input of items) {
					if (input.closest("label").querySelector('[data-batch-state="Queued"]')) mark(input, "Not started");
				}
			}
			running = false;
			syncChoices();
			const ending = reason || (killed ? "Batch stopped." : stopped ? "Queue stopped." : "Queue finished.");
			summary.textContent = `${ending} ${done} done, ${failed} failed${cancelled ? `, ${cancelled} cancelled` : ""}.`;
		}
	}

	const list = email.querySelector("[data-email-list]");
	const status = email.querySelector("[data-email-status]");
	const applySelected = email.querySelector('[data-email-apply="selected"]');
	const el = (tag, text = "", className = "") => {
		const node = document.createElement(tag);
		node.textContent = text;
		node.className = className;
		return node;
	};
	function emailControls() {
		applySelected.disabled = emailBusy || !list.querySelector("input:checked");
		for (const control of list.querySelectorAll("button, input")) control.disabled = emailBusy;
	}
	function renderProposals(proposals) {
		const checked = new Set([...list.querySelectorAll("input:checked")].map((input) => input.value));
		const rows = proposals.map((p) => {
			const row = el("li");
			const title = `${p.company} · ${p.role}`;
			const stage = p.matched ? `${p.current} → ${p.proposed}` : `Unmatched email · proposed ${p.proposed}`;
			if (p.matched) {
				const pick = el("label", "", "iv-queue-choice");
				const input = el("input");
				input.type = "checkbox";
				input.value = p.id;
				input.checked = checked.has(p.id);
				pick.append(input, el("strong", title), el("small", stage));
				row.append(pick);
			} else {
				row.append(el("strong", title), el("p", stage, "interview-meta"));
			}
			const evidence = p.evidence;
			row.append(el("p", `${evidence.date} · ${evidence.from} · ${evidence.subject}`, "interview-meta"));
			if (evidence.quote) row.append(el("blockquote", evidence.quote));
			const actions = el("div", "", "iv-workflow-actions");
			const source = el("a", "Open in Gmail", "action-btn action-btn-ghost");
			source.href = evidence.link;
			source.target = "_blank";
			source.rel = "noopener noreferrer";
			actions.append(source);
			for (const verb of p.matched ? ["Apply", "Dismiss"] : ["Dismiss"]) {
				const button = el("button", verb, "action-btn action-btn-ghost");
				button.type = "button";
				button.dataset[verb === "Apply" ? "emailApply" : "emailDismiss"] = p.id;
				button.setAttribute("aria-label", `${verb} email update for ${title}`);
				actions.append(button);
			}
			row.append(actions);
			return row;
		});
		list.replaceChildren(...rows);
		emailControls();
	}
	async function refreshEmail() {
		const version = ++emailRequest;
		status.textContent = "Loading email updates…";
		try {
			const res = await request("/api/email-updates");
			if (version !== emailRequest) return;
			if (!res.ok) throw new Error(res.body.error || "Could not load email updates.");
			renderProposals(res.body.proposals);
			status.textContent = res.body.proposals.length ? "" : "No email updates awaiting review.";
		} catch (err) {
			if (version === emailRequest) status.textContent = err.message;
		}
	}
	async function review(action, ids) {
		if (emailBusy || !ids.length) return;
		emailBusy = true;
		emailControls();
		try {
			const res = await request(`/api/email-updates/${action}`, { ids });
			if (!res.ok) throw new Error(res.body.error || "Could not save email review.");
			emailRequest += 1;
			if (action === "apply") page.dispatchEvent(new CustomEvent("interview:updated", { detail: res.body }));
			// Today's Approvals card follows the proposal queue (and the tracker on Apply).
			document.dispatchEvent(new CustomEvent("tracker:changed", { detail: { area: action === "apply" ? "applications" : "email-updates" } }));
			renderProposals(res.body.proposals);
			status.textContent = action === "apply" ? "Tracker updated." : "Email update dismissed.";
		} catch (err) {
			status.textContent = err.message;
		} finally {
			emailBusy = false;
			emailControls();
		}
	}

	readModel.addEventListener("change", () => {
		const source = readerModel();
		if (!source || !readModel.value) return;
		source.value = readModel.value;
		source.dispatchEvent(new Event("change", { bubbles: true }));
	});
	// A catalogue refresh replaces the runner card and its picker.
	new MutationObserver(syncReadModel).observe(page.querySelector("#interviewAgents [data-run-grid]"), { childList: true });
	if (readerModel()) syncReadModel();
	batch.addEventListener("change", batchControls);
	page.addEventListener("interview:eligibility", syncChoices);
	stop.addEventListener("click", () => {
		stopped = true;
		stop.disabled = true;
		summary.textContent = "Stopping after the current run. Remaining applications stay queued.";
	});
	kill.addEventListener("click", () => {
		stopped = killed = true;
		batchControls();
		summary.textContent = "Killing the active batch run. No more applications will start.";
		cancelActiveRun();
	});
	email.addEventListener("toggle", () => { if (email.open) refreshEmail(); });
	email.addEventListener("change", emailControls);
	document.addEventListener("runner:finished", (event) => {
		if (event.detail.skill === "email-check" && email.open) refreshEmail();
	});
	page.addEventListener("click", (event) => {
		const button = event.target.closest("button");
		if (!button) return;
		if (button.hasAttribute("data-batch-start") && !running) queue(button.closest("fieldset"));
		if (button.hasAttribute("data-email-run")) {
			const card = page.querySelector("#interviewAgents details");
			if (!card) return;
			card.open = true;
			const run = runner("email-check")?.querySelector("[data-run]");
			(run || card).scrollIntoView({ block: "center" });
			run?.focus();
		}
		if (button.dataset.emailApply) {
			const ids = button === applySelected ? [...list.querySelectorAll("input:checked")].map((input) => input.value) : [button.dataset.emailApply];
			review("apply", ids);
		}
		if (button.dataset.emailDismiss) review("dismiss", [button.dataset.emailDismiss]);
	});
	syncChoices();
})();
