// Today and Career are server-rendered once. A write elsewhere (Interviews, Money, the
// work-search log) dispatches `tracker:changed` with {area}; the parts of Today and Career
// that read that area are refetched from /tab/<name> and swapped in place. The active tab
// refreshes at once, a hidden one when it is next shown; returning to the browser tab
// refreshes the visible one too (another browser tab may have written). No polling.
(() => {
	// Which areas each page reads, and the parts to swap. Swapped parts keep no direct
	// listeners: their buttons are handled by document-level delegates (now.js, app.js).
	const PAGES = {
		today: { areas: ["applications", "money", "work-search", "email-updates"], parts: [".now-card", ".neon-overview", "[data-approvals]"] },
		career: { areas: ["applications", "work-search"], parts: [".hud-readout", ".outreach"], options: ["#workSearchApplication"] },
	};
	const dirty = new Set();
	const busy = new Set();

	const page = (name) => document.getElementById(`page-${name}`);
	const active = (name) => page(name)?.classList.contains("active");

	async function refresh(name) {
		const root = page(name);
		if (!root || busy.has(name)) return;
		busy.add(name);
		dirty.delete(name);
		try {
			const res = await fetch(`/tab/${name}`, { cache: "no-store" });
			if (!res.ok) throw new Error(String(res.status));
			const fresh = new DOMParser().parseFromString(await res.text(), "text/html").getElementById(root.id);
			if (!fresh) return;
			for (const selector of PAGES[name].parts) {
				const now = root.querySelector(selector);
				const next = fresh.querySelector(selector);
				if (now && next) now.replaceWith(document.importNode(next, true));
				else if (now && !next) now.remove();
			}
			// Selects keep their element (and its listeners); only the options change.
			for (const selector of PAGES[name].options || []) {
				const now = root.querySelector(selector);
				const next = fresh.querySelector(selector);
				if (now && next) {
					const value = now.value;
					now.replaceChildren(...[...next.children].map((o) => document.importNode(o, true)));
					now.value = [...now.options].some((o) => o.value === value) ? value : "";
				}
			}
			root.dispatchEvent(new CustomEvent("tab:refreshed", { bubbles: true, detail: { name } }));
		} catch {
			dirty.add(name); // try again the next time the page is shown
		} finally {
			busy.delete(name);
		}
	}

	document.addEventListener("tracker:changed", (event) => {
		const area = event.detail?.area;
		for (const [name, spec] of Object.entries(PAGES)) {
			if (!spec.areas.includes(area)) continue;
			if (active(name) && document.visibilityState === "visible") refresh(name);
			else dirty.add(name);
		}
	});

	for (const name of Object.keys(PAGES)) {
		const root = page(name);
		if (!root) continue;
		let was = root.classList.contains("active");
		new MutationObserver(() => {
			const now = root.classList.contains("active");
			if (now && !was && dirty.has(name)) refresh(name);
			was = now;
		}).observe(root, { attributes: true, attributeFilter: ["class"] });
	}

	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState !== "visible") return;
		for (const name of Object.keys(PAGES)) if (active(name)) refresh(name);
	});
})();
