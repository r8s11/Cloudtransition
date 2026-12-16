(() => {
	const page = document.getElementById("page-skills");
	const content = page?.querySelector("[data-skill-gaps]");
	if (!content) return;

	const roleSelect = "[data-skill-gap-role]";
	const feedback = page.querySelector("[data-skill-gap-feedback]");
	const last = page.querySelector("[data-skill-gap-last]");
	let requested = new URLSearchParams(location.search).get("skill_job") || "";
	let dirty = !content.hasAttribute("data-loaded");
	let pending;

	function notice(text) {
		feedback.hidden = !text;
		feedback.textContent = text;
	}

	// The offer lands in the Base CV updates card; this link just takes you there.
	function reviewLink() {
		const a = document.createElement("a");
		a.href = "#base-cv";
		a.textContent = "Review in Base CV";
		return a;
	}

	async function refresh() {
		if (!page.classList.contains("active") || !dirty) return;
		pending?.abort();
		const controller = new AbortController();
		pending = controller;
		dirty = false;
		content.setAttribute("aria-busy", "true");
		const url = new URL("/skills/gaps", location.origin);
		if (requested) url.searchParams.set("skill_job", requested);
		try {
			const response = await fetch(url, { signal: controller.signal });
			if (!response.ok) throw new Error(`Skill Gaps HTTP ${response.status}`);
			const html = await response.text();
			if (pending !== controller) return;
			const restoreFocus = document.activeElement?.matches(roleSelect);
			content.innerHTML = html;
			syncTickbar();
			if (restoreFocus) content.querySelector(roleSelect)?.focus({ preventScroll: true });
			notice("");
		} catch (error) {
			if (error.name === "AbortError" || pending !== controller) return;
			dirty = true;
			notice("Could not load current role prep. Reopen Skills to try again.");
		} finally {
			if (pending === controller) {
				pending = null;
				content.removeAttribute("aria-busy");
			}
		}
	}

	// The ticked count and its action stay at the bottom of the list, where the ticking happens.
	function syncTickbar() {
		const bar = content.querySelector("[data-skill-tickbar]");
		if (!bar) return;
		const n = content.querySelectorAll("[data-skill-pick]:checked").length;
		bar.hidden = n === 0;
		bar.querySelector("[data-skill-tickcount]").textContent = `${n} selected`;
		bar.querySelector("[data-skill-learning]").textContent = `Add ${n} to learning plan`;
	}

	function tickResult(text, state) {
		const out = content.querySelector("[data-skill-tick-result]");
		if (!out) return notice(text);
		out.textContent = text;
		if (state) out.dataset.state = state;
		else delete out.dataset.state;
	}

	async function rebuildCopy(btn) {
		const out = content.querySelector("[data-skill-rebuild-status]");
		btn.disabled = true;
		if (out) out.textContent = "Rebuilding…";
		try {
			const response = await post("/api/base-cv/rebuild", {});
			const data = await json(response);
			if (!response.ok || !data.ok) throw new Error(data.error || `Rebuild HTTP ${response.status}`);
			dirty = true;
			await refresh();
			notice("Agent copy rebuilt. Evidence is current again.");
		} catch (error) {
			if (out) { out.textContent = `Not rebuilt: ${why(error)}`; out.dataset.state = "bad"; }
			btn.disabled = false;
		}
	}

	const json = async (response) => response.json().catch(() => ({}));
	const post = (url, body) => fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
		body: JSON.stringify(body),
	});
	const why = (error) => (error instanceof TypeError ? "Could not reach the dashboard. Check that it is running, then try again." : error.message || "try again.");

	// One line under a row saying what happened to it, so the answer sits where the click was.
	function rowResult(form, text, state) {
		const row = form.closest("li") || form;
		let out = row.querySelector(":scope > [data-row-result]");
		if (!out) {
			out = document.createElement("p");
			out.className = "skill-gap-note skill-gap-row-result";
			out.dataset.rowResult = "";
			out.setAttribute("role", "status");
			row.append(out);
		}
		out.textContent = text;
		if (state) out.dataset.state = state;
		else delete out.dataset.state;
	}

	// Save one skill to master.md. Throws with the server's reason; never refreshes the list.
	async function saveSkill(form) {
		const name = form.dataset.skillName;
		const category = form.elements.namedItem("category").value;
		const building = form.elements.namedItem("building").checked;
		// Read the hash now, not at render time: the previous add changed master.md.
		const current = await fetch("/api/base-cv", { cache: "no-store" });
		const master = await json(current);
		if (!current.ok) throw new Error(master.error || `Base CV HTTP ${current.status}`);
		const response = await post("/api/base-cv/save", { base_hash: master.hash, edit: { type: "skill_add", category, item: name, building } });
		const result = await json(response);
		if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : `Base CV HTTP ${response.status}`);
		return { name, category, building, rebuilt: Boolean(result.rebuild?.ok), change: result.change, previews: result.previews || {} };
	}

	async function addToBaseCv(form) {
		const button = form.querySelector("button[type=submit]");
		button.disabled = true;
		rowResult(form, "Adding…", "running");
		try {
			const saved = await saveSkill(form);
			document.dispatchEvent(new CustomEvent("base-cv:changed"));
			dirty = true;
			await refresh();
			const rebuilt = saved.rebuilt ? "" : " The agent copy was not rebuilt, so this list may still show it.";
			notice(`${saved.name} added to master.md under ${saved.category}${saved.building ? " as currently building" : ""}. The Base CV tab shows which résumés can take it.${rebuilt}`);
			feedback.append(" ", reviewLink());
			document.dispatchEvent(new CustomEvent("base-cv:offer", { detail: { change: saved.change, previews: saved.previews } }));
		} catch (error) {
			rowResult(form, `Not added: ${why(error)}`, "bad");
		} finally {
			button.disabled = false;
		}
	}

	const onHandForms = () => [...content.querySelectorAll("[data-skill-on-hand] [data-skill-cv-add]")];
	const bulkButtons = () => [...content.querySelectorAll("[data-skill-add-all], [data-skill-jev-rows]")];
	function bulkStatus(text, state) {
		const bar = content.querySelector(".skill-gap-bulk");
		if (!bar) { notice(text); return null; }
		let out = bar.nextElementSibling?.matches("[data-skill-bulk-status]") ? bar.nextElementSibling : null;
		if (!out) {
			out = document.createElement("p");
			out.className = "skill-gap-note skill-gap-bulk-status";
			out.dataset.skillBulkStatus = "";
			out.setAttribute("role", "status");
			bar.after(out);
		}
		out.textContent = text;
		if (state) out.dataset.state = state;
		else delete out.dataset.state;
		return out;
	}

	// Every listed skill, one after another, each into the row its select shows now.
	async function addAll() {
		const forms = onHandForms();
		if (!forms.length) return;
		bulkButtons().forEach((b) => { b.disabled = true; });
		const failed = [];
		let added = 0;
		for (const [i, form] of forms.entries()) {
			bulkStatus(`Adding ${i + 1} of ${forms.length}…`, "running");
			rowResult(form, "Adding…", "running");
			try {
				const saved = await saveSkill(form);
				added += 1;
				rowResult(form, `Added under ${saved.category}`, "ok");
				document.dispatchEvent(new CustomEvent("base-cv:offer", { detail: { change: saved.change, previews: saved.previews } }));
			} catch (error) {
				failed.push([form.dataset.skillName, why(error)]);
				rowResult(form, `Not added: ${why(error)}`, "bad");
			}
		}
		bulkButtons().forEach((b) => { b.disabled = false; });
		if (added) {
			document.dispatchEvent(new CustomEvent("base-cv:changed"));
			dirty = true;
			await refresh();
		}
		// The refresh replaced the rows; put each failure back on the row it belongs to.
		for (const [name, reason] of failed) {
			const form = onHandForms().find((f) => f.dataset.skillName === name);
			if (form) rowResult(form, `Not added: ${reason}`, "bad");
		}
		const summary = `Added ${added} of ${forms.length} to master.md.`;
		if (failed.length) bulkStatus(`${summary} Not added: ${failed.map(([n, w]) => `${n}: ${w}`).join(" · ")}`, "bad");
		else {
			const out = bulkStatus(`${summary} The Base CV tab shows which résumés can take them.`, "ok");
			if (out) out.append(" ", reviewLink());
		}
	}

	// Jev (paid) suggests a row per skill; the selects change, nothing is saved.
	async function askJev() {
		const forms = onHandForms();
		if (!forms.length) return;
		bulkButtons().forEach((b) => { b.disabled = true; });
		bulkStatus(`Asking Jev about ${forms.length} skills…`, "running");
		try {
			const skills = forms.map((f) => ({ name: f.dataset.skillName, category: f.dataset.inventoryCategory || "" }));
			const response = await post("/api/skills/cv-rows", { skills });
			const data = await json(response);
			if (!response.ok) throw new Error(data.error || `Jev HTTP ${response.status}`);
			let unsure = 0;
			for (const form of forms) {
				const s = data.suggestions?.[form.dataset.skillName];
				if (!s) continue;
				const select = form.elements.namedItem("category");
				if ([...select.options].some((o) => o.value === s.row)) select.value = s.row;
				let tag = form.querySelector(".skill-jev");
				if (!tag) {
					tag = document.createElement("span");
					tag.className = "skill-gap-state skill-jev";
					form.querySelector(".skill-cv-row").after(tag);
				}
				const [first, second] = s.closest || [];
				tag.title = `Jev: fits a row ${Math.round(s.fits * 100)}% · this row ${Math.round(s.confidence * 100)}%`;
				if (s.status === "sure") {
					tag.dataset.state = "ok";
					tag.textContent = `Jev picked ${s.row}`;
				} else {
					unsure += 1;
					tag.dataset.state = "act";
					tag.textContent = s.status === "no_fit"
						? "Jev: no row fits well; check it"
						: `Jev unsure: ${first?.[0] || s.row}${second ? ` or ${second[0]}` : ""}`;
				}
			}
			bulkStatus(unsure
				? `Jev picked rows for ${forms.length - unsure}; ${unsure} need your check. Then Add all.`
				: `Jev picked a row for all ${forms.length}. Check them, then Add all.`, unsure ? "act" : "ok");
		} catch (error) {
			bulkStatus(`Jev did not answer: ${why(error)} The rows were left as they were.`, "bad");
		} finally {
			bulkButtons().forEach((b) => { b.disabled = false; });
		}
	}

	// "I have this" / undo: a priority mark. Confirmed skills sink to the bottom.
	async function toggleConfirm(btn) {
		const skill = btn.dataset.skillConfirm;
		const confirmed = btn.getAttribute("aria-pressed") !== "true";
		btn.disabled = true;
		try {
			const response = await post("/api/skills/confirm", { skill, confirmed });
			const data = await json(response);
			if (!response.ok) throw new Error(data.error || `Confirm HTTP ${response.status}`);
			dirty = true;
			await refresh();
			notice(confirmed
				? `${skill} marked as a skill you have. It moves down the priorities.`
				: `${skill} moved back up the priorities.`);
		} catch (error) {
			notice(`Could not update ${skill}: ${why(error)}`);
			btn.disabled = false;
		}
	}

	// Add the ticked missing skills to skills_to_develop (the learning/review plan).
	async function addLearning(btn) {
		const picked = [...content.querySelectorAll("[data-skill-pick]:checked")].map((c) => c.value);
		if (!picked.length) return notice("Tick at least one missing skill first.");
		btn.disabled = true;
		tickResult(`Adding ${picked.length} skill(s) to your learning plan…`, "running");
		try {
			const response = await post("/api/skills/learning", { skills: picked });
			const data = await json(response);
			if (!response.ok) throw new Error(data.error || `Learning plan HTTP ${response.status}`);
			dirty = true;
			await refresh();
			const added = data.added || [];
			const already = data.already || [];
			let msg = added.length ? `Added ${added.join(", ")} to your learning plan (skills_to_develop).` : "No new skills added.";
			if (already.length) msg += ` Already in the plan: ${already.join(", ")}.`;
			tickResult(msg, "ok");
		} catch (error) {
			tickResult(`Could not update the learning plan: ${why(error)}`, "bad");
			btn.disabled = false;
		}
	}

	// Close a learned skill: drop its skills_to_develop entry; the base CV is untouched.
	async function removePlan(btn) {
		const skill = btn.dataset.removePlan;
		if (!window.confirm(`Remove ${skill} from the learning plan? Your base CV is not changed.`)) return;
		btn.disabled = true;
		try {
			const response = await post("/api/skills/learning/remove", { skill, rev: btn.dataset.rev || "" });
			const data = await json(response);
			if (!response.ok) throw new Error(data.error || `Learning plan HTTP ${response.status}`);
			dirty = true;
			await refresh();
			notice(`${skill} removed from the learning plan.`);
		} catch (error) {
			notice(`Could not remove ${skill}: ${why(error)}`);
			btn.disabled = false;
		}
	}

	// Learning target → tracker lead. The server moves the reading to the new row's job id.
	async function addLead(btn) {
		const out = content.querySelector("[data-skill-lead-status]");
		const { company, title, url, jobId } = btn.dataset;
		btn.disabled = true;
		out.textContent = "Adding…";
		delete out.dataset.state;
		try {
			const response = await post("/api/interviews/create", {
				company, role: title, job_url: url, status: "new_lead", reading_job_id: jobId,
			});
			const data = await json(response);
			if (!response.ok) throw new Error(data.error || `Tracker HTTP ${response.status}`);
			document.dispatchEvent(new CustomEvent("interview:saved", { detail: data }));
			requested = data.row?.agent?.job_id || "";
			dirty = true;
			await refresh();
			notice(`${company} · ${title} added to Interviews as a new lead.`);
		} catch (error) {
			out.textContent = `Not added: ${why(error)}`;
			out.dataset.state = "bad";
			btn.disabled = false;
		}
	}

	content.addEventListener("click", (event) => {
		const rebuild = event.target.closest("[data-skill-rebuild]");
		if (rebuild) return void rebuildCopy(rebuild);
		const confirm = event.target.closest("[data-skill-confirm]");
		if (confirm) return void toggleConfirm(confirm);
		if (event.target.closest("[data-skill-learning]")) return void addLearning(event.target.closest("[data-skill-learning]"));
		const lead = event.target.closest("[data-skill-lead]");
		if (lead) return void addLead(lead);
		if (event.target.closest("[data-skill-add-all]")) return void addAll();
		if (event.target.closest("[data-skill-jev-rows]")) return void askJev();
		const remove = event.target.closest("[data-remove-plan]");
		if (remove) return void removePlan(remove);
		const jump = event.target.closest("[data-gap-jump]");
		if (!jump) return;
		const target = content.querySelector(`#${CSS.escape(jump.dataset.gapJump)}`);
		if (!target) return;
		const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
		target.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
		target.focus({ preventScroll: true });
		target.classList.remove("is-target");
		void target.offsetWidth; // restart the highlight when the same bar is chosen twice
		target.classList.add("is-target");
	});

	content.addEventListener("submit", async (event) => {
		const cvForm = event.target.closest("[data-skill-cv-add]");
		if (cvForm) {
			event.preventDefault();
			if (!cvForm.querySelector("button[type=submit]").disabled) void addToBaseCv(cvForm);
			return;
		}
		const form = event.target.closest("[data-skill-add]");
		if (!form) return;
		event.preventDefault();
		const button = form.querySelector("button[type=submit]");
		const name = form.dataset.skillName;
		button.disabled = true;
		try {
			const response = await fetch("/api/skills/inventory", {
				method: "POST",
				headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
				body: JSON.stringify({
					name,
					category: form.elements.namedItem("category").value,
					proficiency: form.elements.namedItem("proficiency").value,
				}),
			});
			const row = await response.json().catch(() => ({}));
			if (!response.ok) throw new Error(row.error || `Skill inventory HTTP ${response.status}`);
			dirty = true;
			await refresh();
			notice(`${row.name} recorded under ${row.category} as ${row.proficiency}. The base CV has no evidence for it yet.`);
		} catch (error) {
			notice(error.message || "Could not add the skill. Try again.");
		} finally {
			button.disabled = false;
		}
	});

	content.addEventListener("change", (event) => {
		if (event.target.matches("[data-skill-pick]")) return syncTickbar();
		if (!event.target.matches(roleSelect)) return;
		requested = event.target.value;
		dirty = true;
		void refresh();
	});

	// A Base CV save changes what Skill Gaps can prove; refetch on the event and when the
	// tab is next shown. `requested` keeps the selected role across the refetch.
	document.addEventListener("base-cv:changed", () => {
		dirty = true;
		void refresh();
	});
	let skillsWasActive = page.classList.contains("active");
	new MutationObserver(() => {
		const skillsActive = page.classList.contains("active");
		if (skillsActive && !skillsWasActive) void refresh();
		skillsWasActive = skillsActive;
	}).observe(page, { attributes: true, attributeFilter: ["class"] });

	document.addEventListener("runner:started", ({ detail }) => {
		if (detail.skill !== "skill-gaps") return;
		if (last) last.hidden = true;
		notice("");
	});
	document.addEventListener("runner:finished", ({ detail }) => {
		if (detail.skill === "skill-gaps") {
			if (last) last.hidden = true;
			if (detail.status === "failed") {
				notice("Skill Gaps run failed. Check Output before using the workspace report.");
				return;
			}
		} else if (detail.skill !== "job-reader" || detail.status !== "done") {
			return;
		}
		dirty = true;
		void refresh();
	});

	new MutationObserver(() => {
		if (page.classList.contains("active")) {
			void refresh();
		} else if (pending) {
			pending.abort();
			pending = null;
			dirty = true;
			content.removeAttribute("aria-busy");
		}
	}).observe(page, { attributes: true, attributeFilter: ["class"] });
	syncTickbar();
	void refresh();
})();
