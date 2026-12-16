// Base CV tab: save one typed edit to resume/master.md, then tick which résumés get it.
(() => {
	const page = document.getElementById("page-base-cv");
	if (!page) return;
	const body = page.querySelector("[data-bcv-body]");
	const status = page.querySelector("[data-bcv-status]");
	const updates = page.querySelector("[data-bcv-updates]");
	const previewsEl = page.querySelector("[data-bcv-previews]");
	const rebuildEl = page.querySelector("[data-bcv-rebuild]");
	const applyBtn = page.querySelector("[data-bcv-apply]");
	const LABELS = { "it-support-tech": "IT Support", "service-desk": "Service Desk", "systems-infra": "Systems & Infra", "devops-cloud": "DevOps & Cloud" };
	const NEW_ROW = "__new__";
	let pending = null; // { change, previews }

	const say = (text) => { status.textContent = text; };
	const hash = () => page.querySelector("[data-bcv-sections]")?.dataset.hash || "";

	async function post(url, data) {
		const res = await fetch(url, {
			method: "POST",
			headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
			body: JSON.stringify(data),
		});
		const json = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
		if (!res.ok) throw new Error(json.error || json.detail || `HTTP ${res.status}`);
		return json;
	}

	async function reloadSections() {
		const res = await fetch("/base-cv/sections", { cache: "no-store" });
		body.innerHTML = await res.text();
	}

	async function save(edit) {
		say("Saving to master…");
		try {
			const result = await post("/api/base-cv/save", { base_hash: hash(), edit });
			await reloadSections();
			pending = { change: result.change, previews: result.previews };
			rebuildEl.textContent = result.rebuild.ok ? "Agent copy (base-cv.json) rebuilt." : result.rebuild.error;
			renderPreviews();
			say("Saved to master. Choose which résumés get this change.");
		} catch (err) {
			say(`Not saved: ${err.message}`);
			if (/changed|reload/i.test(err.message)) await reloadSections();
		}
	}

	function lines(label, list, cls) {
		if (!list.length) return null;
		const block = document.createElement("div");
		block.className = `bcv-diff ${cls}`;
		block.innerHTML = `<span class="bcv-diff-label">${label}</span>`;
		const pre = document.createElement("pre");
		pre.textContent = list.join("\n");
		block.append(pre);
		return block;
	}

	function renderPreviews() {
		previewsEl.replaceChildren();
		let offered = 0;
		for (const [variant, p] of Object.entries(pending.previews)) {
			const card = document.createElement("div");
			card.className = "bcv-preview";
			card.dataset.variant = variant;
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
				if (p.rows) card.append(rowPicker(variant, p));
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
		applyBtn.hidden = offered === 0;
		updates.hidden = false;
	}

	function rowPicker(variant, p) {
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
		select.addEventListener("change", async () => {
			try {
				const next = await post("/api/base-cv/preview", { variant, change: pending.change, choice: { row: select.value } });
				pending.previews[variant] = { ...pending.previews[variant], ...next };
				const diff = previewsEl.querySelector(`[data-variant="${variant}"] [data-bcv-diff]`);
				diff.replaceChildren(...[lines("Before", next.before, "bcv-before"), lines("After", next.after, "bcv-after")].filter(Boolean));
			} catch (err) {
				say(`Preview failed: ${err.message}`);
			}
		});
		label.append(select);
		return label;
	}

	function choiceFor(p) {
		if (p.rows) return { row: p.row };
		if (pending.change.type === "bullet_edit" && p.before.length) return { match: p.before[0] };
		return {};
	}

	async function applyOne(variant, card, confirmPages = false) {
		const p = pending.previews[variant];
		const out = card.querySelector("[data-bcv-result]");
		const result = await post("/api/base-cv/apply", {
			variant, change: pending.change, choice: choiceFor(p), variant_hash: p.variant_hash, confirm_pages: confirmPages,
		});
		if (result.needs_confirmation) {
			const msg = result.error ? `Page count could not be measured (${result.error}).` : `This résumé would be ${result.pages} pages.`;
			if (!confirm(`${LABELS[variant]}: ${msg} Apply anyway?`)) {
				out.textContent = "Skipped; not changed.";
				return;
			}
			return applyOne(variant, card, true);
		}
		p.variant_hash = result.variant_hash;
		const exp = result.export || {};
		out.textContent = `Updated · ${result.pages ?? "?"} page(s)` + (exp.ok ? " · PDF and DOCX exported." : ` · Export failed: ${exp.error || "unknown"}`);
		card.querySelector("input[name=apply]").disabled = true;
	}

	applyBtn.addEventListener("click", async () => {
		applyBtn.disabled = true;
		for (const card of previewsEl.querySelectorAll(".bcv-preview")) {
			const box = card.querySelector("input[name=apply]");
			if (!box.checked || box.disabled) continue;
			try {
				await applyOne(card.dataset.variant, card);
			} catch (err) {
				card.querySelector("[data-bcv-result]").textContent = `Not applied: ${err.message}`;
			}
		}
		applyBtn.disabled = false;
		say("Done. Unticked résumés were left unchanged.");
	});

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

	async function suggest(form) {
		const out = form.querySelector("[data-bcv-suggest-status]");
		const f = form.elements;
		const facts = { role_key: JSON.parse(form.dataset.bcvEdit).role_key, did: f.did.value.trim(), tools: split(f.tools.value), numbers: split(f.numbers.value), outcome: f.outcome.value.trim() };
		try {
			out.textContent = "Staging facts…";
			const { token } = await post("/api/base-cv/facts", { facts });
			const { run } = await post("/api/skills/run", { skill: "cv-wording", input: token });
			out.textContent = "CV Adapter is writing a suggestion…";
			for (;;) {
				await new Promise((r) => setTimeout(r, 3000));
				const runs = (await (await fetch("/api/skills/runs")).json()).runs;
				if (runs.find((r) => r.id === run.id)?.status !== "running") break;
			}
			const res = await fetch(`/api/base-cv/wording/${encodeURIComponent(run.id)}`);
			const result = await res.json();
			if (result.bullet) {
				f.text.value = result.bullet;
				out.textContent = "Suggestion added below. Check it, then add the bullet.";
			} else {
				out.textContent = result.reason || result.error || "No suggestion.";
			}
		} catch (err) {
			out.textContent = `Suggestion failed: ${err.message}`;
		}
	}

	page.addEventListener("click", (e) => {
		const sug = e.target.closest("[data-bcv-suggest]");
		if (sug) return void suggest(sug.closest("form"));
		const btn = e.target.closest("button[data-bcv-edit]");
		if (!btn) return;
		if (btn.dataset.bcvConfirm && !confirm(btn.dataset.bcvConfirm)) return;
		save(JSON.parse(btn.dataset.bcvEdit));
	});

	page.addEventListener("submit", (e) => {
		const form = e.target.closest("[data-bcv-form]");
		if (!form) return;
		e.preventDefault();
		save(formEdit(form));
	});
})();
