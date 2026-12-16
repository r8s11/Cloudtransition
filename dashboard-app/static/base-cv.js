// Base CV tab: save one typed edit to resume/master.md, then tick which résumés get it.
(() => {
	const page = document.getElementById("page-base-cv");
	if (!page) return;
	const body = page.querySelector("[data-bcv-body]");
	const status = page.querySelector("[data-bcv-status]");
	const updates = page.querySelector("[data-bcv-updates]");
	const updatesTitle = page.querySelector("#bcv-updates-title");
	const previewsEl = page.querySelector("[data-bcv-previews]");
	const rebuildEl = page.querySelector("[data-bcv-rebuild]");
	const applyBtn = page.querySelector("[data-bcv-apply]");
	if (!body || !status || !updates || !previewsEl || !rebuildEl || !applyBtn) return;
	const LABELS = { "it-support-tech": "IT Support", "service-desk": "Service Desk", "systems-infra": "Systems & Infra", "devops-cloud": "DevOps & Cloud" };
	const NEW_ROW = "__new__";
	const SAVE_MS = 30000;
	const APPLY_MS = 180000; // two PDF/DOCX exports can be slow
	const WORDING_WAIT_MS = 5 * 60000;
	let offers = []; // [{ change, previews }] — one per saved change still awaiting apply
	let busy = false; // one save, preview or apply at a time

	const say = (text, state = "") => {
		status.textContent = text;
		status.className = state ? `run-status is-${state}` : "run-status";
	};
	const hash = () => page.querySelector("[data-bcv-sections]")?.dataset.hash || "";

	// The server rejects over-long bullets; say so while typing instead of blocking silently.
	const syncCount = (ta) => {
		const out = ta.closest("label")?.querySelector("[data-bcv-count]");
		if (!out) return;
		const max = Number(ta.dataset.bcvMax);
		const n = ta.value.length;
		out.textContent = n > max ? `${n} / ${max} — shorten to save` : `${n} / ${max}`;
		out.dataset.state = n > max ? "warn" : "";
	};
	const syncCounts = () => page.querySelectorAll("textarea[data-bcv-max]").forEach(syncCount);
	page.addEventListener("input", (e) => {
		if (e.target.matches("textarea[data-bcv-max]")) syncCount(e.target);
	});

	async function request(url, init, timeoutMs) {
		try {
			return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
		} catch (err) {
			throw new Error(err.name === "TimeoutError"
				? "The dashboard took too long to answer. Check the file before trying again."
				: "Could not reach the dashboard. Check that it is running, then try again.");
		}
	}

	async function post(url, data, timeoutMs = SAVE_MS) {
		const res = await request(url, {
			method: "POST",
			headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
			body: JSON.stringify(data),
		}, timeoutMs);
		const json = await res.json().catch(() => ({}));
		if (!res.ok) {
			const msg = [json.error, json.detail].find((v) => typeof v === "string");
			throw new Error(msg || (Array.isArray(json.detail) ? "The request was not valid." : `HTTP ${res.status}`));
		}
		return json;
	}

	async function reloadSections() {
		const res = await request("/base-cv/sections", { cache: "no-store" }, SAVE_MS);
		// 404 carries the "master.md was not found" empty state; show it.
		if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
		body.innerHTML = await res.text();
		syncCounts();
	}

	async function exclusive(fn) {
		if (busy) return say("Still working on the last change. Wait for it to finish.", "running");
		busy = true;
		body.setAttribute("aria-busy", "true");
		try {
			return await fn();
		} finally {
			busy = false;
			body.removeAttribute("aria-busy");
		}
	}

	const save = (edit) => exclusive(async () => {
		say("Saving to master…", "running");
		let result;
		try {
			result = await post("/api/base-cv/save", { base_hash: hash(), edit });
		} catch (err) {
			if (!/changed|reload/i.test(err.message)) return say(`Not saved: ${err.message}`, "failed");
			// The file moved on: reload, but hand back what was typed so it is not lost.
			const kept = [edit.text, edit.item, edit.name].find((v) => typeof v === "string" && v);
			const reloaded = await reloadSections().then(() => true, () => false);
			return say(`Not saved: ${err.message}${reloaded ? " The sections were reloaded." : ""}${kept ? ` Your text: “${kept}”` : ""}`, "failed");
		}
		document.dispatchEvent(new Event("base-cv:changed"));
		offers = [{ change: result.change, previews: result.previews || {} }];
		const reloaded = await reloadSections().then(() => true, () => false);
		const rebuilt = result.rebuild?.ok;
		rebuildEl.textContent = rebuilt ? "Agent copy (base-cv.json) rebuilt." : result.rebuild?.error || "Agent copy was not rebuilt.";
		const offered = renderPreviews();
		// The activity strip carries this reminder on every tab until the ticked résumés are handled.
		document.dispatchEvent(new CustomEvent("base-cv:pending", { detail: { count: offered } }));
		updatesTitle?.focus({ preventScroll: true });
		updatesTitle?.scrollIntoView({ block: "center" }); // the sticky masthead must not cover the next step
		if (!reloaded) say("Saved to master, but the sections could not refresh. Reload the page before editing again.", "failed");
		else if (!rebuilt) say("Saved to master, but the agent copy was not rebuilt. See the note under Résumé updates.", "failed");
		else if (!offered) say("Saved to master. No ready-to-send résumé can take this change.", "done");
		else say("Saved to master. Choose which résumés get this change.", "done");
	});

	function lines(label, list, cls) {
		if (!list?.length) return null;
		const block = document.createElement("div");
		block.className = `bcv-diff ${cls}`;
		const tag = document.createElement("span");
		tag.className = "bcv-diff-label";
		tag.textContent = label;
		const pre = document.createElement("pre");
		pre.textContent = list.join("\n");
		block.append(tag, pre);
		return block;
	}

	function renderPreviews() {
		previewsEl.replaceChildren();
		let offered = 0;
		offers.forEach((run, oi) => {
			for (const [variant, p] of Object.entries(run.previews)) {
				const card = document.createElement("div");
				card.className = "bcv-preview";
				card.dataset.variant = variant;
				card.dataset.offer = String(oi);
				const head = document.createElement("label");
				head.className = "bcv-check";
				const box = document.createElement("input");
				box.type = "checkbox";
				box.name = "apply";
				box.disabled = p.status !== "applicable";
				box.checked = p.status === "applicable";
				head.append(box, ` ${LABELS[variant] || variant}`);
				card.append(head);
				if (p.file) {
					const file = document.createElement("p");
					file.className = "bcv-meta";
					file.textContent = p.file;
					card.append(file);
				}
				if (p.status !== "applicable") {
					const why = document.createElement("p");
					why.className = "bcv-meta";
					why.textContent = p.reason || "Not offered.";
					card.append(why);
				} else {
					offered += 1;
					if (p.rows) card.append(rowPicker(variant, p, card));
					const diff = document.createElement("div");
					diff.dataset.bcvDiff = "";
					for (const el of [lines("Before", p.before, "bcv-before"), lines("After", p.after, "bcv-after")]) if (el) diff.append(el);
					card.append(diff);
				}
				const result = document.createElement("p");
				result.className = "bcv-meta";
				result.dataset.bcvResult = "";
				result.setAttribute("role", "status");
				card.append(result);
				previewsEl.append(card);
			}
		});
		applyBtn.hidden = offered === 0;
		updates.hidden = offers.length === 0;
		return offered;
	}

	function rowPicker(variant, p, card) {
		const run = offers[Number(card.dataset.offer)];
		const label = document.createElement("label");
		label.textContent = "Row ";
		const select = document.createElement("select");
		select.className = "run-select";
		for (const name of [...p.rows, NEW_ROW]) {
			const opt = document.createElement("option");
			opt.value = name;
			opt.textContent = name === NEW_ROW ? "New row" : name;
			opt.selected = name === p.row;
			select.append(opt);
		}
		select.addEventListener("change", () => {
			const prev = run.previews[variant].row;
			if (busy) { // another request owns the state; undo the pick
				select.value = prev;
				return say("Still working on the last change. Wait for it to finish.", "running");
			}
			exclusive(async () => {
				select.disabled = true;
				try {
					const next = await post("/api/base-cv/preview", { variant, change: run.change, choice: { row: select.value } });
					if (next.status && next.status !== "applicable") throw new Error(next.reason || "That row is not offered.");
					if (!offers.includes(run)) return;
					run.previews[variant] = { ...run.previews[variant], ...next, row: next.row ?? select.value };
					const diff = card.querySelector("[data-bcv-diff]");
					diff?.replaceChildren(...[lines("Before", next.before, "bcv-before"), lines("After", next.after, "bcv-after")].filter(Boolean));
				} catch (err) {
					select.value = prev; // keep the picker and the diff telling the same story
					say(`Preview failed: ${err.message}`, "failed");
				} finally {
					select.disabled = false;
					select.focus();
				}
			});
		});
		label.append(select);
		return label;
	}

	function choiceFor(run, p) {
		if (p.rows) return { row: p.row };
		if (run.change.type === "bullet_edit" && p.before?.length) return { match: p.before[0] };
		return {};
	}

	// Resolves "applied" or "skipped"; throws on failure.
	async function applyOne(run, variant, card, confirmPages = false) {
		const p = run.previews[variant];
		const out = card.querySelector("[data-bcv-result]");
		out.textContent = "Applying…";
		out.dataset.state = "running";
		const result = await post("/api/base-cv/apply", {
			variant, change: run.change, choice: choiceFor(run, p), variant_hash: p.variant_hash, confirm_pages: confirmPages,
		}, APPLY_MS);
		if (result.needs_confirmation) {
			const msg = result.error ? `Page count could not be measured (${result.error}).` : `This résumé would be ${result.pages} pages.`;
			if (!confirm(`${LABELS[variant] || variant}: ${msg} Apply anyway?`)) {
				out.textContent = "Skipped; not changed.";
				delete out.dataset.state;
				return "skipped";
			}
			return applyOne(run, variant, card, true);
		}
		p.variant_hash = result.variant_hash;
		const exp = result.export || {};
		out.textContent = `Updated · ${result.pages ?? "?"} page(s)` + (exp.ok ? " · PDF and DOCX exported." : ` · Export failed: ${exp.error || "unknown"}. The résumé text was saved.`);
		if (exp.notice) out.textContent += ` ${exp.notice}`;
		out.dataset.state = exp.ok ? "done" : "warn"; // text saved either way; a failed export still needs you
		card.querySelector("input[name=apply]").disabled = true;
		return "applied";
	}

	applyBtn.addEventListener("click", () => exclusive(async () => {
		if (!offers.length) return;
		const cards = [...previewsEl.querySelectorAll(".bcv-preview")].filter((card) => {
			const box = card.querySelector("input[name=apply]");
			return box.checked && !box.disabled;
		});
		if (!cards.length) return say("Nothing ticked. Tick a résumé to apply the change.", "failed");
		applyBtn.disabled = true;
		say("Applying…", "running");
		let applied = 0;
		let failed = 0;
		for (const card of cards) {
			try {
				if ((await applyOne(offers[Number(card.dataset.offer)], card.dataset.variant, card)) === "applied") applied += 1;
			} catch (err) {
				failed += 1;
				const out = card.querySelector("[data-bcv-result]");
				out.textContent = `Not applied: ${err.message}`;
				out.dataset.state = "failed";
			}
		}
		applyBtn.disabled = false;
		const left = [...previewsEl.querySelectorAll("input[name=apply]")].filter((b) => b.checked && !b.disabled).length;
		document.dispatchEvent(new CustomEvent("base-cv:pending", { detail: { count: left } }));
		if (failed) say("Some résumés were not applied; each card says why. Unticked résumés were left unchanged.", "failed");
		else say(applied ? "Done. Unticked résumés were left unchanged." : "Nothing changed.", applied ? "done" : "");
	}));

	function formEdit(form) {
		const edit = JSON.parse(form.dataset.bcvEdit);
		for (const el of form.elements) {
			if (!el.name || el.closest(".bcv-facts")) continue;
			if (el.type === "checkbox") edit[el.name] = el.checked;
			else if (el.name === "position") { if (el.value !== "") edit.position = Number(el.value); }
			else edit[el.name] = el.value.trim();
		}
		return edit;
	}

	const split = (v) => v.split(",").map((s) => s.trim()).filter(Boolean);
	const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

	async function suggest(form, btn) {
		if (btn.disabled) return;
		btn.disabled = true;
		const out = form.querySelector("[data-bcv-suggest-status]");
		const f = form.elements;
		const facts = { role_key: JSON.parse(form.dataset.bcvEdit).role_key, did: f.did.value.trim(), tools: split(f.tools.value), numbers: split(f.numbers.value), outcome: f.outcome.value.trim() };
		try {
			out.textContent = "Staging facts…";
			const { token } = await post("/api/base-cv/facts", { facts });
			const { run } = await post("/api/skills/run", { skill: "cv-wording", input: token });
			document.dispatchEvent(new CustomEvent("runner:started", { detail: { skill: "cv-wording" } }));
			out.textContent = "CV Adapter is writing a suggestion…";
			const deadline = Date.now() + WORDING_WAIT_MS;
			for (;;) {
				await sleep(3000);
				if (!form.isConnected) return; // the sections were reloaded; nothing left to fill
				if (Date.now() > deadline) throw new Error("the run is still going after 5 minutes. Check the Run tab, then try again");
				try { // one failed poll is not a failed run
					const res = await request("/api/skills/runs", {}, 15000);
					const runs = res.ok ? (await res.json()).runs : null;
					if (runs && runs.find((x) => x.id === run.id)?.status !== "running") break;
				} catch { /* poll again until the deadline */ }
			}
			const res = await request(`/api/base-cv/wording/${encodeURIComponent(run.id)}`, {}, 15000);
			const result = await res.json().catch(() => ({}));
			if (!result.bullet) out.textContent = result.reason || result.error || "No suggestion.";
			else if (f.text.value.trim()) out.textContent = `Suggestion: ${result.bullet} Your own bullet text was kept.`;
			else {
				f.text.value = result.bullet;
				out.textContent = "Suggestion added below. Check it, then add the bullet.";
			}
		} catch (err) {
			out.textContent = `Suggestion failed: ${err.message}`;
		} finally {
			btn.disabled = false;
		}
	}

	page.addEventListener("click", (e) => {
		const sug = e.target.closest("[data-bcv-suggest]");
		if (sug) return void suggest(sug.closest("form"), sug);
		const btn = e.target.closest("button[data-bcv-edit]");
		if (!btn) return;
		if (btn.dataset.bcvConfirm && !confirm(btn.dataset.bcvConfirm)) return;
		save(JSON.parse(btn.dataset.bcvEdit));
	});


	// Skill Gaps saved a change to master.md: take its offer into the updates card.
	document.addEventListener("base-cv:offer", ({ detail }) => {
		if (!detail?.change) return;
		offers.push({ change: detail.change, previews: detail.previews || {} });
		const offered = renderPreviews();
		document.dispatchEvent(new CustomEvent("base-cv:pending", { detail: { count: offered } }));
	});
	// Skill Gaps saved to master.md: refresh the sections so their hash is current.
	document.addEventListener("base-cv:changed", () => {
		if (!busy) reloadSections().catch(() => say("master.md changed elsewhere. Reload the page before editing.", "failed"));
	});

	page.addEventListener("submit", (e) => {
		const form = e.target.closest("[data-bcv-form]");
		if (!form) return;
		e.preventDefault();
		save(formEdit(form));
	});
	syncCounts();
})();
