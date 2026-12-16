// Activity strip (index.html masthead): recent runs and waiting résumé updates on every tab,
// so a run's result and its output are one click away without opening the Run tab.
(() => {
	const strip = document.querySelector("[data-activity]");
	const list = strip?.querySelector("[data-activity-list]");
	if (!strip || !list) return;
	const SHOW = 4; // most recent runs shown
	const RECENT_MS = 12 * 60 * 60 * 1000; // older runs are not "activity" any more
	const POLL_MS = 3000;
	const WORDS = { running: "Running", done: "Completed", failed: "Failed", waiting: "Waiting" };
	let pendingResumes = 0;
	let timer = null;
	let failures = 0;

	// "2026-11-23 21:37:21" is server-local time, the same clock as this browser.
	const started = (run) => new Date(String(run.started || "").replace(" ", "T"));
	function ago(date) {
		const minutes = Math.round((Date.now() - date) / 60000);
		if (!Number.isFinite(minutes)) return "";
		if (minutes < 1) return "just now";
		if (minutes < 60) return `${minutes} min ago`;
		return `${Math.round(minutes / 60)} h ago`;
	}

	function item(state, label, detail) {
		const li = document.createElement("li");
		li.className = "activity-item";
		li.dataset.state = state;
		const word = document.createElement("span");
		word.className = "activity-state";
		word.textContent = WORDS[state] || label;
		const name = document.createElement("span");
		name.className = "activity-name";
		name.textContent = label;
		li.append(word, name);
		if (detail) {
			const meta = document.createElement("span");
			meta.className = "activity-meta";
			meta.textContent = detail;
			li.append(meta);
		}
		return li;
	}

	function render() {
		const recent = runs.filter((run) => run.status === "running" || Date.now() - started(run) < RECENT_MS).slice(0, SHOW);
		const items = recent.map((run) => {
			const detail = run.status === "running" ? `started ${ago(started(run))}` : [run.duration, ago(started(run))].filter(Boolean).join(" · ");
			const li = item(run.status, run.label || run.skill, detail);
			if (run.output && run.status !== "running") {
				const btn = document.createElement("button");
				btn.type = "button";
				btn.className = "activity-btn";
				btn.textContent = "Output";
				btn.dataset.output = run.output; // run.js opens the shared output dialog
				btn.dataset.outputLabel = run.label || run.skill;
				btn.setAttribute("aria-label", `Open output of ${run.label || run.skill}`);
				li.append(btn);
			}
			return li;
		});
		if (pendingResumes) {
			const li = item("waiting", "Résumé updates waiting", `${pendingResumes} résumé${pendingResumes === 1 ? "" : "s"} can take your last Base CV change`);
			const btn = document.createElement("button");
			btn.type = "button";
			btn.className = "activity-btn";
			btn.textContent = "Review";
			btn.addEventListener("click", () => {
				location.hash = "#base-cv";
				document.getElementById("bcv-updates-title")?.focus();
			});
			li.append(btn);
			items.unshift(li);
		}
		list.replaceChildren(...items);
		strip.hidden = items.length === 0;
	}

	async function poll() {
		try {
			const response = await fetch("/api/skills/runs", { cache: "no-store" });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			runs = (await response.json()).runs || [];
			failures = 0;
		} catch {
			failures += 1; // keep the last list; three misses in a row stop the polling
		}
		render();
		const running = runs.some((run) => run.status === "running");
		clearTimeout(timer);
		timer = running && failures < 3 ? setTimeout(poll, POLL_MS) : null;
	}

	document.addEventListener("runner:started", () => void poll());
	document.addEventListener("runner:finished", () => void poll());
	// base-cv.js: how many ready-to-send résumés are offered the last saved change and not yet applied.
	document.addEventListener("base-cv:pending", ({ detail }) => {
		pendingResumes = Number(detail?.count) || 0;
		render();
	});
	// A run started from another script or tab shows up when this window comes back.
	document.addEventListener("visibilitychange", () => {
		if (!document.hidden) void poll();
	});
	void poll();
})();
