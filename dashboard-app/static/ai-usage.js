/* Masthead subscription usage meter: Claude and ChatGPT windows from /api/ai/usage.
   Click refreshes (server re-reads both services); polls every 5 min while visible. */
(() => {
	const root = document.querySelector("[data-ai-usage]");
	if (!root) return;
	const REFRESH_MS = 5 * 60 * 1000;
	let busy = false;

	function resetText(iso) {
		if (!iso) return "";
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return "";
		return ` · resets ${d.toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`;
	}

	function paintAccount(account) {
		const slot = root.querySelector(`[data-usage-account="${account.id}"]`);
		if (!slot) return;
		slot.textContent = "";
		slot.classList.toggle("is-unavailable", !account.available);
		const name = document.createElement("span");
		name.className = "usage-name";
		name.textContent = account.label;
		slot.appendChild(name);
		if (!account.windows.length) {
			const note = document.createElement("span");
			note.className = "usage-window is-full";
			note.textContent = account.available ? "no data" : "unavailable";
			slot.appendChild(note);
		}
		for (const win of account.windows) {
			const span = document.createElement("span");
			const pct = Math.round(win.used_percent);
			span.className = "usage-window" + (pct >= 100 ? " is-full" : pct >= 80 ? " is-high" : "");
			span.textContent = `${win.label} ${pct}%`;
			span.title = `${account.label} ${win.label} window: ${pct}% used${resetText(win.resets_at)}`;
			slot.appendChild(span);
		}
		slot.title = account.available
			? `${account.label}${account.plan ? ` (${account.plan})` : ""}: usage available`
			: account.reason || account.error || "Usage unavailable";
	}

	async function load(force) {
		if (busy) return;
		busy = true;
		try {
			const res = await fetch(`/api/ai/usage${force ? "?refresh=1" : ""}`, { cache: "no-store" });
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const data = await res.json();
			for (const account of data.accounts || []) paintAccount(account);
			root.title = `Claude and ChatGPT subscription usage — checked ${new Date(data.checked_at).toLocaleTimeString()} — click to refresh`;
		} catch {
			for (const slot of root.querySelectorAll(".usage-account")) {
				slot.textContent = "";
				slot.classList.add("is-unavailable");
				const name = document.createElement("span");
				name.className = "usage-name";
				name.textContent = slot.dataset.usageAccount === "claude" ? "Claude" : "ChatGPT";
				const note = document.createElement("span");
				note.className = "usage-window is-full";
				note.textContent = "usage ?";
				slot.append(name, note);
				slot.title = "Usage check failed — account runs are refused until it works";
			}
		} finally {
			busy = false;
		}
	}

	root.addEventListener("click", () => load(true));
	load(false);
	setInterval(() => {
		if (!document.hidden) load(false);
	}, REFRESH_MS);
})();
