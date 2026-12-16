// Interviews: list–detail selection, filter, stage segments and keyboard.
// Edits still go through app.js; this file only decides which entry shows.
(() => {
	const page = document.getElementById("page-interviews");
	const list = page && page.querySelector("[data-iv-list]");
	if (!list) return;

	const detail = page.querySelector("[data-iv-detail]");
	const back = detail.querySelector("[data-iv-back]");
	const masthead = document.querySelector(".masthead");
	const filter = page.querySelector("[data-iv-filter]");
	if (!filter) return;
	const empty = page.querySelector("[data-iv-empty]");
	const segments = [...page.querySelectorAll("[data-iv-segment]")];
	const KEY = "interviews.selected";
	const SEG_KEY = "interviews.segment";
	const set = (name) => new Set((page.dataset[name] || "").split(",").filter(Boolean));
	const active = set("interviewActive");
	const waiting = set("interviewWaiting");
	const closed = set("interviewClosed");

	const TONES = {
		offer: "ok", onsite: "ok", interviewing: "ok",
		screening: "info", assessment: "info", applied: "info",
		waiting: "warn",
	};
	// A gig row (data-track="gig") stays in its own group until it closes.
	const groupOf = (status, track) =>
		closed.has(status) ? "closed" : track === "gig" ? "gigs" : waiting.has(status) ? "waiting" : active.has(status) ? "active" : "leads";

	const rows = () => [...list.querySelectorAll("[data-iv-row]")];
	// Materializes the inert editor for this key on first use (interviews.js).
	const entryFor = (key) => window.interviewEntries.get(key);
	const rowFor = (key) => rows().find((r) => r.dataset.key === key) || null;
	const narrow = () => window.matchMedia("(max-width: 960px)").matches;
	let segment = "all";
	let current = null;

	// Keep the editor controls in the same layout for initial and newly added rows.
	function prepareEntry(entry) {
		entry.querySelector(".interview-tools").open = true;
		const main = entry.querySelector(".interview-main");
		const status = entry.querySelector(".interview-group-status");
		const next = entry.querySelector("form[data-interview-next-form]");
		if (!main || !status) return;
		const quick = document.createElement("div");
		quick.className = "iv-quick";
		quick.append(status);
		if (next) quick.append(next);
		main.after(quick);
	}
	for (const entry of page.querySelectorAll("[data-interview]")) prepareEntry(entry);
	page.addEventListener("interview:hydrated", ({ detail: { entry } }) => prepareEntry(entry));
	const closedDetails = page.querySelector("details.interview-closed");
	if (closedDetails) closedDetails.open = true;

	page.addEventListener("interview:added", ({ detail: { row, entry } }) => {
		if (rowFor(row.dataset.key)) return;
		const first = !rows().length;
		row.dataset.group = groupOf(row.dataset.status, row.dataset.track);
		detail.querySelector('[data-interview-section="active"] [data-interview-list]').append(entry);
		prepareEntry(entry);
		regroup(row);
		paintRow(row);
		page.querySelector("[data-interview-empty-tracker]").hidden = true;
		for (const control of page.querySelectorAll("[data-interview-populated]")) control.hidden = false;
		if (first && row.dataset.group === "gigs") segment = "gigs";
		counts();
		apply(false);
	});

	function paintRow(row) {
		const status = row.dataset.status;
		const overdue = row.dataset.overdue === "true";
		const dot = row.querySelector("[data-iv-dot]");
		if (dot) dot.dataset.tone = overdue && !closed.has(status) ? "bad" : TONES[status] || "neutral";
		const flag = row.querySelector(".iv-overdue");
		if (flag) flag.hidden = !overdue || closed.has(status);
	}

	// Needs action: a live IT thread whose next step is dated today or earlier.
	const needsAction = (row) => row.dataset.due === "true" && row.dataset.group !== "closed" && row.dataset.track !== "gig";

	// Weekly review: an open conversation (in conversation or waiting) with no
	// dated next step. Undated is valid; nothing here reminds. The row's <time>
	// is kept current by the interview:next handler, so saving a date removes it.
	const weeklyReview = (row) =>
		(row.dataset.group === "active" || row.dataset.group === "waiting") &&
		!row.querySelector(".iv-row-meta time");

	const openIT = (row) => row.dataset.group !== "gigs" && row.dataset.group !== "closed";
	const inTodayScan = (row) => row.dataset.group !== "closed" && Boolean(row.dataset.pulled);

	function inSegment(row) {
		if (segment === "all") return openIT(row);
		if (segment === "needs") return needsAction(row);
		if (segment === "review") return weeklyReview(row);
		if (segment === "today") return inTodayScan(row);
		return row.dataset.group === segment;
	}

	function counts() {
		const all = rows();
		const c = { all: all.filter(openIT).length, needs: all.filter(needsAction).length, today: all.filter(inTodayScan).length, review: all.filter(weeklyReview).length };
		for (const g of ["active", "leads", "waiting", "gigs", "closed"]) c[g] = all.filter((r) => r.dataset.group === g).length;
		for (const el of page.querySelectorAll("[data-iv-count]")) el.textContent = String(c[el.dataset.ivCount] ?? "");
		return c;
	}

	function regroup(row) {
		const header = list.querySelector(`[data-iv-group="${row.dataset.group}"]`);
		if (!header) return;
		// Insert after the last row of that group (or right after its header).
		let anchor = header;
		let next = header.nextElementSibling;
		while (next && next.matches("[data-iv-row]")) {
			if (next !== row) anchor = next;
			next = next.nextElementSibling;
		}
		if (anchor.nextElementSibling !== row) anchor.after(row);
	}

	// Rows whose status changed since the list was last laid out. They stay put
	// (moving or hiding a row mid-edit shifts the screen) until the view changes.
	const stale = new Set();
	function refresh(scroll = true) {
		for (const row of stale) regroup(row);
		stale.clear();
		apply(scroll);
	}

	// ── Overdrive: stage flow ──────────────────────────────────────────
	// A status change cross-fades the detail badge (the stat boxes roll their
	// own digits through NumberFlow, wired in interviews.js); a next-action
	// change slides list rows (FLIP). Reduced motion / no WAAPI: instant.
	const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
	const canAnimate = () => !reduceMotion.matches && typeof Element.prototype.animate === "function";
	const FLOW_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

	function snapshotRects() {
		const map = new Map();
		for (const r of rows()) if (!r.hidden) map.set(r, r.getBoundingClientRect());
		return map;
	}

	function flipFrom(before, focusRow) {
		if (!canAnimate()) return;
		for (const r of rows()) {
			if (r.hidden) continue;
			const now = r.getBoundingClientRect();
			const was = before.get(r);
			if (was) {
				const dx = was.left - now.left;
				const dy = was.top - now.top;
				if (dx || dy) {
					r.animate(
						[{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
						{ duration: 240, easing: FLOW_EASE },
					);
				}
			} else if (r === focusRow) {
				r.animate(
					[{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "translateY(0)" }],
					{ duration: 240, easing: FLOW_EASE },
				);
			}
		}
	}

	function apply(scroll = true) {
		const q = (filter.value || "").trim().toLowerCase();
		let shown = 0;
		for (const row of rows()) {
			const visible = inSegment(row) && (!q || row.dataset.search.includes(q));
			row.hidden = !visible;
			if (visible) shown += 1;
		}
		for (const header of list.querySelectorAll("[data-iv-group]")) {
			let any = false;
			let next = header.nextElementSibling;
			while (next && next.matches("[data-iv-row]")) {
				if (!next.hidden) any = true;
				next = next.nextElementSibling;
			}
			header.hidden = !any;
		}
		list.hidden = shown === 0;
		empty.hidden = shown > 0 || !rows().length;
		for (const b of segments) b.setAttribute("aria-pressed", String(b.dataset.ivSegment === segment));
		const visibleRows = rows().filter((r) => !r.hidden);
		if (!current || !visibleRows.some((r) => r.dataset.key === current)) {
			select(visibleRows[0]?.dataset.key || null, { scroll });
		}
		detail.hidden = shown === 0;
	}

	function revealDetail(behavior = "auto") {
		back.style.scrollMarginTop = `${masthead.offsetHeight + 8}px`;
		back.scrollIntoView({ block: "start", behavior });
	}

	function returnToRow(row) {
		if (narrow()) row.scrollIntoView({ block: "center" });
		row.focus({ preventScroll: narrow() });
	}

	function select(key, { focus = false, reveal = false, scroll = true } = {}) {
		current = key;
		for (const row of rows()) {
			const on = row.dataset.key === key;
			row.setAttribute("aria-selected", String(on));
			row.tabIndex = on ? 0 : -1;
		}
		if (key) entryFor(key);
		for (const entry of page.querySelectorAll("[data-interview]")) {
			entry.classList.toggle("is-current", entry.dataset.key === key);
		}
		if (!key) return;
		try {
			sessionStorage.setItem(KEY, key);
		} catch {
			// Selection memory is optional.
		}
		const row = rowFor(key);
		if (scroll && row) row.scrollIntoView({ block: "nearest" });
		if (focus && row) row.focus({ preventScroll: true });
		if (reveal && narrow()) {
			revealDetail(matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
			back.focus({ preventScroll: true });
		}
	}

	function move(step) {
		const visible = rows().filter((r) => !r.hidden);
		if (!visible.length) return;
		const at = visible.findIndex((r) => r.dataset.key === current);
		let idx;
		if (step === "first") idx = 0;
		else if (step === "last") idx = visible.length - 1;
		else idx = Math.min(visible.length - 1, Math.max(0, (at < 0 ? 0 : at) + step));
		select(visible[idx].dataset.key, { focus: true });
	}

	function openDetail() {
		const entry = current && entryFor(current);
		if (!entry) return;
		if (narrow()) revealDetail();
		const first =
			entry.querySelector('[data-interview-select="status"]') ||
			entry.querySelector("select, input, textarea, button");
		(first || entry).focus({ preventScroll: narrow() });
	}

	list.addEventListener("click", (e) => {
		const row = e.target.closest("[data-iv-row]");
		if (!row) return;
		select(row.dataset.key, { focus: true, reveal: true });
	});

	for (const b of segments) {
		b.addEventListener("click", () => {
			segment = b.dataset.ivSegment;
			try {
				sessionStorage.setItem(SEG_KEY, segment);
			} catch {
				// Optional.
			}
			refresh();
		});
	}

	filter.addEventListener("input", () => refresh());
	filter.addEventListener("keydown", (e) => {
		if (e.key === "Escape") {
			filter.value = "";
			refresh();
			const row = current && rowFor(current);
			if (row) row.focus();
		} else if (e.key === "ArrowDown") {
			e.preventDefault();
			move(0);
		}
	});

	back.addEventListener("click", () => {
		const row = current && rowFor(current);
		if (row) returnToRow(row);
	});

	const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

	document.addEventListener("keydown", (e) => {
		if (!page.classList.contains("active") || e.metaKey || e.ctrlKey || e.altKey) return;
		if (document.querySelector("dialog[open]")) return;
		const t = e.target;
		if (filter.closest("[hidden]")) return;
		if (e.key === "/" && !typing(t)) {
			e.preventDefault();
			filter.focus();
			filter.select();
			return;
		}
		const inList = list.contains(t);
		const inDetail = detail.contains(t);
		if (e.key === "Escape" && inDetail) {
			const row = current && rowFor(current);
			if (row) {
				e.preventDefault();
				returnToRow(row);
			}
			return;
		}
		if (typing(t) || (!inList && t !== document.body && t !== page)) return;
		switch (e.key) {
			case "ArrowDown":
			case "j":
				e.preventDefault();
				move(1);
				break;
			case "ArrowUp":
			case "k":
				e.preventDefault();
				move(-1);
				break;
			case "Home":
				if (!inList) return;
				e.preventDefault();
				move("first");
				break;
			case "End":
				if (!inList) return;
				e.preventDefault();
				move("last");
				break;
			case "Enter":
			case "ArrowRight":
				if (!inList) return;
				e.preventDefault();
				openDetail();
				break;
		}
	});

	page.addEventListener("interview:status", (e) => {
		const key = e.detail.row.dataset.key;
		const row = rowFor(key);
		if (!row) return;
		const wasArchived = row.dataset.group === "closed";
		row.dataset.status = e.detail.data.status;
		row.dataset.group = groupOf(e.detail.data.status, row.dataset.track);
		stale.add(row);
		paintRow(row);
		counts();
		if (wasArchived !== (row.dataset.group === "closed")) {
			if (current === key && !inSegment(row)) {
				segment = row.dataset.group;
				try { sessionStorage.setItem(SEG_KEY, segment); } catch {}
			}
			refresh(false);
		}
		if (canAnimate() && current === key) {
			const badge = entryFor(key)?.querySelector("[data-interview-status]");
			// Lead of the status change: lands first; the stat digits follow 40ms later.
			badge?.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 200, easing: FLOW_EASE });
		}
	});

	page.addEventListener("interview:next", (e) => {
		const row = rowFor(e.detail.row.dataset.key);
		if (!row) return;
		const before = snapshotRects();
		const data = e.detail.data;
		row.dataset.overdue = data.overdue ? "true" : "false";
		row.dataset.due = data.due ? "true" : "false";
		const meta = row.querySelector(".iv-row-meta");
		let time = meta.querySelector("time");
		const date = data.next_step && data.next_step.date;
		if (date) {
			if (!time) {
				time = document.createElement("time");
				meta.prepend(time);
			}
			time.dateTime = date;
			time.textContent = date;
		} else if (time) {
			time.remove();
		}
		paintRow(row);
		counts();
		flipFrom(before, row);
	});

	for (const row of rows()) paintRow(row);
	const c = counts();
	let savedSeg = null;
	let savedKey = null;
	try {
		savedSeg = sessionStorage.getItem(SEG_KEY);
		savedKey = sessionStorage.getItem(KEY);
	} catch {
		// Optional.
	}
	segment = savedSeg && segments.some((b) => b.dataset.ivSegment === savedSeg) ? savedSeg : c.needs ? "needs" : "all";
	if (savedKey && rowFor(savedKey)) current = savedKey;
	apply();
	if (current) select(current);
})();
