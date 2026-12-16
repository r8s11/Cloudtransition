// Interviews tab (templates/pages/interviews.html): inline tracker edits and Interview mode dialog.

// ── Interviews tab: inline tracker edits ────────────────────
// Every control writes through a small JSON endpoint and updates the row in
// place; the entry never moves, so the screen stays still while editing.
// Notes and signals are saved without a reload, so the tab stays usable during a call.
(() => {
	const page = document.getElementById("page-interviews");
	if (!page) return;

	// Each application's editor ships inert inside <template data-iv-entry="company|role">
	// and joins the live page the first time something needs it, so the page holds
	// one or two live editors instead of every tracked application's forms.
	// get(key) materializes on demand; all() also returns the inert roots for read-only scans.
	const liveEntries = () => [...page.querySelectorAll("[data-interview]")];
	const inertRoots = () => [...page.querySelectorAll("template[data-iv-entry]")].map((t) => t.content.firstElementChild).filter(Boolean);
	window.interviewEntries = {
		get(key) {
			const live = liveEntries().find((e) => e.dataset.key === key);
			if (live) return live;
			const template = [...page.querySelectorAll("template[data-iv-entry]")].find((t) => t.dataset.ivEntry === key);
			const entry = template?.content.firstElementChild;
			if (!entry) return null;
			template.replaceWith(entry);
			for (const select of entry.querySelectorAll("[data-interview-select]")) select.dataset.initial = select.value;
			page.dispatchEvent(new CustomEvent("interview:hydrated", { detail: { entry } }));
			return entry;
		},
		all: () => [...liveEntries(), ...inertRoots()],
	};
	const activeStatuses = new Set((page.dataset.interviewActive || "").split(",").filter(Boolean));

	function post(url, payload) {
		return fetch(url, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-Requested-With": "XMLHttpRequest",
			},
			body: JSON.stringify(payload),
		}).then((r) => r.json().then((j) => {
			// Every tracker write tells Today and Career to refetch (static/refresh.js).
			if (r.ok) document.dispatchEvent(new CustomEvent("tracker:changed", { detail: { area: "applications" } }));
			return { ok: r.ok, body: j };
		}));
	}

	function errorText(body) {
		if (Array.isArray(body.detail)) return body.detail.map((d) => d.msg).join("; ");
		return body.error || body.message || "failed";
	}

	const parseHTML = (html) => new DOMParser().parseFromString(html, "text/html");
	const eligibilityChanged = () => page.dispatchEvent(new Event("interview:eligibility"));

	const keyOf = (row) => ({
		company: row.dataset.company,
		role: row.dataset.role,
	});

	function feedback(form, text, kind) {
		const el = form.querySelector("[data-interview-feedback]");
		if (!el) return;
		el.textContent = text;
		el.className = `run-status ${kind}`;
	}

	// Pipeline stat boxes roll their digits with NumberFlow (static/vendor/number-flow,
	// MIT). It retargets mid-roll and honours reduced motion; section badges and
	// segment counts stay plain text. If the module fails to load, text still updates.
	const FLOW_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
	import("/static/vendor/number-flow/number-flow.js?v=0.6.2")
		.then(() => {
			for (const el of page.querySelectorAll(".stat-value[data-interview-count]")) {
				const n = Number(el.textContent);
				if (el.textContent.trim() === "" || !Number.isFinite(n)) continue;
				const flow = document.createElement("number-flow");
				// 40ms behind the status badge, the change they report on.
				flow.transformTiming = { duration: 240, delay: 40, easing: FLOW_EASE };
				flow.spinTiming = { duration: 240, delay: 40, easing: FLOW_EASE };
				flow.opacityTiming = { duration: 150, delay: 40, easing: "ease-out" };
				el.replaceChildren(flow);
				flow.update(n);
			}
		})
		.catch(() => {});

	function setCounts(counts) {
		if (!counts) return;
		for (const el of document.querySelectorAll("[data-interview-count]")) {
			const key = el.dataset.interviewCount;
			if (!(key in counts)) continue;
			const flow = el.querySelector("number-flow");
			if (flow) flow.update(Number(counts[key]));
			else el.textContent = String(counts[key]);
		}
	}

	function paintStatus(row, data) {
		row.toggleAttribute("data-archived", data.archived);
		const status = row.querySelector("[data-interview-status]");
		if (status) {
			status.textContent = data.status_label;
			status.className = `badge ${data.status_badge}`;
		}
		const priority = row.querySelector("[data-interview-priority]");
		if (priority) {
			priority.textContent = `${data.priority_label} priority`;
			priority.className = `badge ${data.priority_badge}`;
		}
		row.querySelector("[data-mark-applied]").hidden = data.status !== "new_lead";
		// Interview mode is the region's primary action only while a conversation is live.
		row.querySelector("[data-interview-mode]").classList.toggle("action-btn-ghost", !activeStatuses.has(data.status));
	}

	function paintNext(row, data) {
		if (window.dashboardCalendar) window.dashboardCalendar.updateInterviews(row, data);
		const line = row.querySelector("[data-interview-next]");
		if (!line) return;
		line.hidden = !data.next_step;
		row.querySelector("[data-interview-next-task]").textContent = data.next_step
			? data.next_step.task
			: "";
		row.querySelector("[data-interview-next-date]").textContent = data.next_step
			? data.next_step.date
			: "";
		row.querySelector("[data-interview-overdue]").hidden = !data.overdue;
		page.dispatchEvent(new CustomEvent("interview:next", { detail: { row, data } }));
	}

	function paintSignal(row, data) {
		const line = row.querySelector("[data-interview-last]");
		if (!line || !data.last_event) return;
		line.hidden = false;
		row.querySelector("[data-interview-last-date]").textContent = data.last_event.date;
		row.querySelector("[data-interview-last-stage]").textContent = data.last_event.stage
			? ` \u2014 ${data.last_event.stage}`
			: "";
	}

	page.addEventListener("interview:updated", ({ detail }) => {
		for (const data of detail.rows || (detail.row ? [detail.row] : [])) {
			const entry = window.interviewEntries.get(`${data.company}|${data.role}`);
			if (!entry) continue;
			paintStatus(entry, data);
			paintSignal(entry, data);
			const select = entry.querySelector('[data-interview-select="status"]');
			select.value = select.dataset.initial = data.status;
			page.dispatchEvent(new CustomEvent("interview:status", { detail: { row: entry, data } }));
			if (detail.next) {
				const fields = entry.querySelector("form[data-interview-next-form]").elements;
				for (const name of ["task", "date"]) {
					const field = fields[name];
					const draft = field.value !== field.defaultValue;
					const value = data.next_step?.[name] || "";
					if (!draft) field.value = value;
					field.defaultValue = value;
				}
				paintNext(entry, data);
			}
		}
		setCounts(detail.counts);
		eligibilityChanged();
	});

	// Status/priority selects save immediately and update the entry in place.
	for (const select of page.querySelectorAll("[data-interview-select]")) {
		select.dataset.initial = select.value;
	}

	page.addEventListener("change", (e) => {
		const select = e.target.closest("[data-interview-select]");
		if (!select) return;
		const row = select.closest("[data-interview]");
		const status = row.querySelector("[data-interview-field-status]");
		// Disabling a focused select drops focus to <body>; give it back after the save.
		const hadFocus = document.activeElement === select;
		const settle = () => {
			select.disabled = false;
			if (hadFocus) select.focus({ preventScroll: true });
		};
		select.disabled = true;
		post("/api/interviews/field", {
			...keyOf(row),
			field: select.dataset.interviewSelect,
			value: select.value,
		})
			.then(({ ok, body }) => {
				if (!ok) {
					select.value = select.dataset.initial;
					settle();
					if (status) {
						status.textContent = errorText(body);
						status.className = "run-status is-failed";
					}
					return;
				}
				select.dataset.initial = select.value;
				settle();
				paintStatus(row, body.row);
				setCounts(body.counts);
				// The deck list marks the row's new group; the entry stays where it is.
				page.dispatchEvent(
					new CustomEvent("interview:status", { detail: { row, data: body.row } }),
				);
				eligibilityChanged();
				if (status) {
					const at = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
					status.textContent = `Saved ${at}`;
					status.className = "run-status is-done";
				}
			})
			.catch(() => {
				select.value = select.dataset.initial;
				settle();
				if (status) {
					status.textContent = "network error";
					status.className = "run-status is-failed";
				}
			});
	});

	page.addEventListener("submit", (e) => {
		const form = e.target;
		const row = form.closest("[data-interview]");
		if (!row) return;

		if (form.matches("[data-interview-url-form]")) {
			e.preventDefault();
			const url = form.elements.job_url.value.trim();
			feedback(form, "Saving\u2026", "is-running");
			post("/api/interviews/field", { ...keyOf(row), field: "job_url", value: url })
				.then(({ ok, body }) => {
					if (!ok) {
						feedback(form, errorText(body), "is-failed");
						return;
					}
					const agent = body.row && body.row.agent;
					if (!agent || !agent.reader_input) {
						feedback(form, "URL saved; Job Reader cannot use it yet.", "is-done");
						return;
					}
					// Unlock the step in place: the form becomes the Read posting button.
					const step = form.closest(".iv-step");
					step.dataset.state = "ready";
					step.querySelector(".iv-step-state").textContent = "Ready";
					const read = document.createElement("button");
					read.type = "button";
					read.className = "action-btn action-btn-ghost";
					read.dataset.agentFill = "job-reader";
					read.dataset.agentInput = agent.reader_input;
					read.setAttribute("aria-label", `Read posting for ${row.dataset.company} with Job Reader`);
					read.textContent = "Read posting";
					form.replaceWith(read);
					read.focus({ preventScroll: true });
					const actions = row.querySelector(".interview-actions");
					if (actions && !actions.querySelector("[data-posting-link]")) {
						const link = document.createElement("a");
						link.className = "action-btn action-btn-ghost";
						link.href = body.row.url;
						link.target = "_blank";
						link.rel = "noopener noreferrer";
						link.dataset.postingLink = "";
						link.setAttribute("aria-label", `Posting for ${row.dataset.company}`);
						link.textContent = "Posting";
						actions.append(link);
					}
					eligibilityChanged();
				})
				.catch(() => feedback(form, "network error", "is-failed"));
			return;
		}

		if (form.matches("[data-interview-next-form]")) {
			e.preventDefault();
			const fields = form.elements;
			feedback(form, "Saving\u2026", "is-running");
			post("/api/interviews/next-step", {
				...keyOf(row),
				task: fields.task.value,
				date: fields.date.value,
			})
				.then(({ ok, body }) => {
					if (!ok) {
						feedback(form, errorText(body), "is-failed");
						return;
					}
					paintNext(row, body.row);
					feedback(form, "Next action saved.", "is-done");
				})
				.catch(() => feedback(form, "network error", "is-failed"));
			return;
		}

		if (form.matches("[data-interview-signal-form]")) {
			e.preventDefault();
			const fields = form.elements;
			feedback(form, "Logging\u2026", "is-running");
			post("/api/interviews/timeline", {
				...keyOf(row),
				date: fields.date.value,
				stage: fields.stage.value,
				notes: fields.notes.value,
			})
				.then(({ ok, body }) => {
					if (!ok) {
						feedback(form, errorText(body), "is-failed");
						return;
					}
					paintSignal(row, body.row);
					fields.stage.value = "";
					fields.notes.value = "";
					feedback(form, "Signal logged.", "is-done");
				})
				.catch(() => feedback(form, "network error", "is-failed"));
			return;
		}

		if (form.matches("[data-interview-notes-form]")) {
			e.preventDefault();
			feedback(form, "Saving\u2026", "is-running");
			post("/api/interviews/text", {
				...keyOf(row),
				field: "interview_notes",
				text: form.elements.notes.value,
			})
				.then(({ ok, body }) => {
					feedback(
						form,
						ok ? "Notes saved." : errorText(body),
						ok ? "is-done" : "is-failed",
					);
				})
				.catch(() => feedback(form, "network error", "is-failed"));
		}
	});

	// ── Update the server-rendered results without replacing the editor ──
	const refreshButton = page.querySelector("[data-interview-refresh]");
	const refreshStatus = page.querySelector("[data-interview-refresh-status]");
	const latest = new Map();
	const missed = new Set();

	async function refreshResults(part) {
		const previous = latest.get(part);
		const request = new AbortController();
		latest.set(part, request);
		previous?.abort();
		try {
			const response = await fetch(`/interviews/updates?part=${part}`, { signal: request.signal });
			if (!response.ok) throw new Error("Could not update results");
			const fragment = parseHTML(await response.text());
			if (latest.get(part) !== request) return;
			if (part === "leads") {
				for (const selector of ["[data-interview-lead-count]", "[data-interview-lead-lists]"]) {
					const next = fragment.querySelector(selector);
					const current = page.querySelector(selector);
					if (!next) throw new Error("Missing lead results");
					if (!current.isEqualNode(next)) current.replaceWith(next);
				}
			} else {
				const pipelines = new Map([...fragment.querySelectorAll("[data-interview-pipeline]")]
					.map((node) => [node.dataset.interviewPipeline, node]));
				const roots = window.interviewEntries.all();
				for (const current of roots.flatMap((root) => [...root.querySelectorAll("[data-interview-pipeline]")])) {
					const next = pipelines.get(current.dataset.interviewPipeline);
					if (!next) continue;
					const replacements = [...next.children];
					for (const [index, step] of [...current.children].entries()) {
						const replacement = replacements[index];
						// An open Files disclosure stays open when its step is refreshed.
						if (step.querySelector(".iv-files[open]")) replacement?.querySelector(".iv-files")?.setAttribute("open", "");
						if (step.isEqualNode(replacement)) continue;
						const url = step.querySelector('input[name="job_url"]');
						if (url && url.value !== url.defaultValue) continue;
						const focused = step.contains(document.activeElement);
						step.replaceWith(replacement);
						if (focused) (replacement.querySelector("button, a, input") ||
							current.querySelector("button, a, input") || current.closest("[data-interview]"))
							.focus({ preventScroll: true });
					}
				}
				eligibilityChanged();
			}
			missed.delete(part);
		} catch {
			if (latest.get(part) !== request) return;
			missed.add(part);
		} finally {
			if (latest.get(part) === request) {
				latest.delete(part);
				refreshStatus.textContent = missed.size ? "Could not show the latest results." : "";
				refreshButton.hidden = !missed.size;
			}
		}
	}
	refreshButton.addEventListener("click", () => {
		for (const part of missed) refreshResults(part);
	});
	document.addEventListener("runner:finished", ({ detail }) => {
		if (["job-reader", "cv-tailor", "cv-base"].includes(detail.skill)) refreshResults("pipeline");
		if (["scout-scan", "gig-scan"].includes(detail.skill) && detail.status !== "cancelled") refreshResults("leads");
	});
	document.addEventListener("base-cv:changed", () => refreshResults("pipeline"));
	// Rows saved elsewhere (Skills → Add as a lead) join the tracker without a reload.
	document.addEventListener("interview:saved", ({ detail }) => addSavedRow(detail));

	// A base CV or posting can change in another tab or window: freshness is recomputed on return.
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "visible" && page.querySelector("[data-interview-pipeline]")) refreshResults("pipeline");
	});

	function addSavedRow(result) {
		const fragment = parseHTML(result.html);
		const row = fragment.querySelector("[data-iv-row]");
		const entry = fragment.querySelector("[data-interview]");
		if (!row || !entry) return false;
		for (const select of entry.querySelectorAll("[data-interview-select]")) select.dataset.initial = select.value;
		page.dispatchEvent(new CustomEvent("interview:added", { detail: { row, entry } }));
		setCounts(result.counts);
		eligibilityChanged();
		const sameLead = [...page.querySelectorAll("[data-agent-lead]")].filter((button) =>
			button.dataset.company.toLowerCase() === entry.dataset.company.toLowerCase() &&
			button.dataset.role.toLowerCase() === entry.dataset.role.toLowerCase());
		if (sameLead.length) {
			for (const button of sameLead) button.closest("li").remove();
			refreshResults("leads");
		}
		return true;
	}

	// ── Agents on the Interviews tab ──────────────────────────
	// A row button only fills the matching runner card; the card's own run
	// button starts the agent, so no model call happens on a stray tap.
	page.addEventListener("click", (e) => {
		const fill = e.target.closest("[data-agent-fill]");
		if (fill) {
			const item = page.querySelector(
				`#interviewAgents .run-item[data-skill="${CSS.escape(fill.dataset.agentFill)}"]`,
			);
			const input = item && item.querySelector("[data-run-input]");
			if (!input) return;
			input.value = fill.dataset.agentInput;
			const panel = item.closest("details");
			if (panel && !panel.open) {
				// Open at full height at once: scrolling to the runner needs its final position.
				panel.classList.add("is-instant");
				panel.open = true;
				panel.getBoundingClientRect();
				panel.classList.remove("is-instant");
			}
			item.scrollIntoView({ block: "center" });
			(item.querySelector("[data-run]") || input).focus();
			return;
		}
		const lead = e.target.closest("[data-agent-lead]");
		if (!lead || lead.disabled) return;
		const status = document.getElementById("interviewLeadStatus");
		const say = (text, cls) => {
			status.textContent = text;
			status.className = `run-status ${cls}`;
		};
		lead.disabled = true;
		say("Adding\u2026", "is-running");
		post("/api/interviews/create", {
			company: lead.dataset.company,
			role: lead.dataset.role,
			status: "new_lead",
			priority: "medium",
			location: lead.dataset.location,
			salary_range: lead.dataset.salary,
			job_url: lead.dataset.url,
			// Gig leads carry data-lead-track="gig"; Scout's IT leads have none.
			track: lead.dataset.leadTrack || "it",
		})
			.then(({ ok, body }) => {
				if (!ok) {
					say(errorText(body), "is-failed");
					lead.disabled = false;
					return;
				}
				const shown = addSavedRow(body);
				say(shown ? "Added to tracker." : "Saved to tracker, but could not display the row.", shown ? "is-done" : "is-failed");
			})
			.catch(() => {
				say("network error", "is-failed");
				lead.disabled = false;
			});
	});

	const addForm = document.getElementById("interviewAddForm");
	const addStatus = document.getElementById("interviewAddStatus");
	if (addForm) {
		addForm.addEventListener("submit", (e) => {
			e.preventDefault();
			const input = Object.fromEntries(new FormData(addForm));
			addStatus.textContent = "Adding\u2026";
			addStatus.className = "run-status is-running";
			const button = addForm.querySelector("button[type=submit]");
			button.disabled = true;
			post("/api/interviews/create", input)
				.then(({ ok, body }) => {
					if (!ok) {
						addStatus.textContent = errorText(body);
						addStatus.className = "run-status is-failed";
						button.disabled = false;
						return;
					}
					const shown = addSavedRow(body);
					if (JSON.stringify(Object.fromEntries(new FormData(addForm))) === JSON.stringify(input)) addForm.reset();
					addStatus.textContent = shown ? "Added to tracker." : "Saved to tracker, but could not display the row.";
					addStatus.className = `run-status ${shown ? "is-done" : "is-failed"}`;
					button.disabled = false;
				})
				.catch(() => {
					addStatus.textContent = "network error";
					addStatus.className = "run-status is-failed";
					button.disabled = false;
				});
		});
	}

	// ── Interview mode dialog ─────────────────────────────────
	// One application, everything needed while the call is live: who you are
	// talking to, resume/posting/prep links, the tracker's job-fit notes, the
	// history, and three editable blocks (questions, preparation, notes).
	const dialog = document.getElementById("interviewMode");
	if (dialog) {
		const $ = (id) => document.getElementById(id);
		const fields = {
			interview_questions: $("interviewModeQuestions"),
			interview_preparation: $("interviewModePreparation"),
			interview_notes: $("interviewModeNotes"),
		};
		const el = (tag, className, text) => {
			const node = document.createElement(tag);
			if (className) node.className = className;
			if (text) node.textContent = text;
			return node;
		};

		function fileLink(label, href, note) {
			const row = el("div", "interview-dialog-file");
			if (href) {
				const a = el("a", "interview-dialog-file-link", label);
				a.href = href;
				a.target = "_blank";
				a.rel = "noopener noreferrer";
				row.appendChild(a);
			} else {
				row.appendChild(el("span", "interview-dialog-file-link is-missing", label));
			}
			if (note) row.appendChild(el("span", "interview-dialog-file-note", note));
			return row;
		}

		// CV Adapter's tailored résumé for this role, once one exists, with its freshness.
		function paintPitch(row) {
			$("interviewModePitchSection").hidden = !row.pitch;
			$("interviewModePitch").textContent = row.pitch || "";
		}

		function paintCv(row) {
			const cv = $("interviewModeCv");
			cv.textContent = "";
			const agent = row.agent || {};
			const docs = agent.documents || {};
			const info = agent.export || {};
			const stale = info.state === "outdated" || info.state === "unverified";
			$("interviewModeCvSection").hidden = !(agent.tailored || docs.html || docs.pdf || docs.docx);
			const note = $("interviewModeCvStatus");
			note.hidden = !info.label;
			note.classList.toggle("is-stale", stale);
			note.textContent = info.label
				? stale
					? `${info.label}: ${(info.reasons || []).join(" ")} Files still open; re-tailor to refresh.`
					: "Current: built from this posting reading and base CV."
				: "";
			if (agent.tailored) {
				const text = el("button", "action-btn action-btn-ghost", "Text");
				text.type = "button";
				text.dataset.output = agent.tailored;
				text.dataset.outputLabel = `Tailored CV \u00b7 ${row.company}`;
				text.setAttribute("aria-label", `Open tailored CV text for ${row.company}`);
				cv.appendChild(text);
			}
			if (docs.html) {
				const preview = el("button", "action-btn action-btn-ghost", "Preview");
				preview.type = "button";
				preview.dataset.cvPreview = agent.job_id;
				preview.dataset.cvLabel = `${row.company} \u00b7 ${row.role}`;
				preview.dataset.cvState = info.label || "";
				preview.setAttribute("aria-label", `Preview tailored CV for ${row.company}`);
				cv.appendChild(preview);
			}
			for (const [fmt, label] of [["pdf", "PDF"], ["docx", "Word"]]) {
				if (!docs[fmt]) continue;
				const link = el("a", "action-btn action-btn-ghost", label);
				link.href = `/api/cv/document?job_id=${encodeURIComponent(agent.job_id)}&format=${fmt}`;
				link.download = "";
				link.setAttribute("aria-label", `Download tailored CV ${label} for ${row.company}${stale ? ` (${info.label})` : ""}`);
				cv.appendChild(link);
			}
		}

		function paint(row, requirements) {
			paintEvidence(requirements || []);
			$("interviewModeTitle").textContent = row.company;
			$("interviewModeRole").textContent = row.role;
			const meta = [row.status_label, row.location, row.salary]
				.filter(Boolean)
				.join(" \u00b7 ");
			$("interviewModeMeta").textContent = meta;

			const resume = $("interviewModeResume");
			resume.hidden = !row.resume_href;
			if (row.resume_href) resume.href = row.resume_href;
			const posting = $("interviewModePosting");
			posting.hidden = !row.url;
			if (row.url) posting.href = row.url;
			if (row.sheet_href) $("interviewModeSheet").href = row.sheet_href;

			const contacts = $("interviewModeContacts");
			contacts.textContent = "";
			for (const c of row.contacts || []) {
				const line = el("div", "interview-dialog-contact");
				line.appendChild(el("strong", "", c.name || "Contact"));
				if (c.role) line.appendChild(el("span", "interview-dialog-contact-role", c.role));
				if (c.email) {
					const mail = el("a", "interview-dialog-contact-email", c.email);
					mail.href = `mailto:${c.email}`;
					line.appendChild(mail);
				}
				contacts.appendChild(line);
			}
			$("interviewModeNoContacts").hidden = (row.contacts || []).length > 0;

			const files = $("interviewModeFiles");
			files.textContent = "";
			if (row.resume) {
				files.appendChild(
					fileLink(row.resume.split("/").pop(), row.resume_href, row.resume_href ? "resume/" + row.resume : "missing under resume/"),
				);
			}
			for (const f of row.prep_files || []) {
				files.appendChild(fileLink(f.label, f.href, f.href ? "" : "recorded, file missing"));
			}
			if (!files.children.length) {
				files.appendChild(el("p", "interview-dialog-hint", "No resume or prep files recorded for this application."));
			}

			paintCv(row);

			// Job Reader's extraction, when one exists for this row. Text only.
			const reading = $("interviewModeReading");
			reading.textContent = "";
			const sections = (row.agent && row.agent.reading && row.agent.reading.sections) || [];
			for (const s of sections) {
				reading.appendChild(el("p", "interview-dialog-hint", s.label));
				const list = el("ul", "interview-dialog-history");
				for (const text of s.items) list.appendChild(el("li", "interview-dialog-event", text));
				reading.appendChild(list);
			}
			$("interviewModeReadingSection").hidden = !sections.length;

			paintPitch(row);

			const fit = $("interviewModeFitSection");
			fit.hidden = !row.fit_notes;
			$("interviewModeFit").textContent = row.fit_notes || "";

			const history = $("interviewModeHistory");
			history.textContent = "";
			for (const h of row.history || []) {
				const item = el("li", "interview-dialog-event");
				item.appendChild(el("span", "interview-dialog-event-date", h.date));
				item.appendChild(el("span", "interview-dialog-event-stage", h.stage));
				if (h.notes) item.appendChild(el("span", "interview-dialog-event-notes", h.notes));
				history.appendChild(item);
			}
			$("interviewModeHistorySection").hidden = !(row.history || []).length;

			for (const [field, input] of Object.entries(fields)) {
				input.value = row[
					field === "interview_questions"
						? "questions"
						: field === "interview_preparation"
							? "preparation"
							: "notes"
				] || "";
				input.dataset.initial = input.value;
			}
		}

		let lastRequirements = [];
		const KIND_LABEL = { lab: "Lab", project: "Project", work: "Work experience" };

		// The posting's skill requirements, each with the examples the user linked to it.
		function paintEvidence(requirements) {
			lastRequirements = requirements;
			const box = $("interviewModeEvidence");
			const form = $("interviewModeEvidenceForm");
			const select = $("interviewModeEvidenceSkill");
			box.textContent = "";
			select.textContent = "";
			$("interviewModeEvidenceSection").hidden = !requirements.length;
			form.hidden = !requirements.length;
			const seen = new Set();
			for (const req of requirements) {
				const block = el("div", "interview-dialog-evidence-row");
				block.appendChild(el("strong", "", req.skill));
				block.appendChild(el("p", "interview-dialog-hint", req.text));
				for (const ex of req.linked || []) {
					block.appendChild(el("span", "skill-gap-state", `${KIND_LABEL[ex.kind] || ex.kind} · ${ex.example}`));
				}
				box.appendChild(block);
				if (!seen.has(req.skill)) {
					seen.add(req.skill);
					const option = el("option", "", req.skill);
					option.value = req.skill;
					select.appendChild(option);
				}
			}
		}

		$("interviewModeEvidenceForm")?.addEventListener("submit", (e) => {
			e.preventDefault();
			const form = e.currentTarget;
			const status = form.querySelector("[data-interview-dialog-status]");
			const example = $("interviewModeEvidenceExample").value.trim();
			if (!example) return;
			status.textContent = "Saving…";
			fetch("/api/interviews/skill-evidence", {
				method: "POST",
				headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
				body: JSON.stringify({
					skill: $("interviewModeEvidenceSkill").value,
					kind: $("interviewModeEvidenceKind").value,
					example,
				}),
			})
				.then((r) => r.json().then((j) => ({ ok: r.ok, body: j })))
				.then(({ ok, body }) => {
					status.textContent = ok ? "Linked." : errorText(body);
					if (!ok) return;
					$("interviewModeEvidenceExample").value = "";
					paintEvidence(lastRequirements.map((req) => ({
						...req,
						linked: req.skill === body.entry.skill ? body.linked : req.linked,
					})));
				})
				.catch(() => { status.textContent = "network error"; });
		});

		function open(row, requirements) {
			dialog.dataset.company = row.company;
			dialog.dataset.role = row.role;
			paint(row, requirements);
			for (const status of dialog.querySelectorAll("[data-interview-dialog-status]")) {
				status.textContent = "";
				status.className = "run-status";
			}
			if (typeof dialog.showModal === "function") dialog.showModal();
			else dialog.setAttribute("open", "");
		}

		// Never leave the previous application's text on screen: during a call,
		// stale notes would read as if they belonged to this one.
		function fail(reason) {
			dialog.dataset.company = "";
			$("interviewModeTitle").textContent = "Could not load this application";
			$("interviewModeRole").textContent = reason;
			$("interviewModeMeta").textContent = "";
			$("interviewModeContacts").textContent = "";
			$("interviewModeNoContacts").hidden = true;
			$("interviewModeFiles").textContent = "";
			$("interviewModeEvidence").textContent = "";
			$("interviewModeEvidenceSection").hidden = true;
			$("interviewModeCv").textContent = "";
			$("interviewModeCvSection").hidden = true;
			$("interviewModeCvStatus").hidden = true;
			$("interviewModeFitSection").hidden = true;
			$("interviewModeHistorySection").hidden = true;
			$("interviewModeResume").hidden = true;
			$("interviewModePosting").hidden = true;
			for (const input of Object.values(fields)) input.value = "";
			if (typeof dialog.showModal === "function") dialog.showModal();
		}

		// One fetch path for both entry points: a pipeline row's button and
		// Today's “Interview mode” quick action.
		function openFor(company, role) {
			const query = new URLSearchParams({ company, role }).toString();
			fetch(`/api/interviews/detail?${query}`, { cache: "no-store" })
				.then((r) => r.json().then((j) => ({ ok: r.ok, body: j })))
				.then(({ ok, body }) => (ok ? open(body.row, body.skill_requirements) : fail(errorText(body))))
				.catch(() => fail("network error"));
		}

		// A posting or CV run can finish while the dialog is open: repaint only the CV block
		// (never the note fields), and only if the same application is still showing.
		let cvRefresh = 0;
		function refreshDialogCv() {
			if (!dialog.open || !dialog.dataset.company) return;
			const version = ++cvRefresh;
			const { company, role } = dialog.dataset;
			const query = new URLSearchParams({ company, role }).toString();
			fetch(`/api/interviews/detail?${query}`, { cache: "no-store" })
				.then((r) => r.json().then((j) => ({ ok: r.ok, body: j })))
				.then(({ ok, body }) => {
					if (ok && version === cvRefresh && dialog.open && dialog.dataset.company === company && dialog.dataset.role === role) {
						paintCv(body.row);
						paintPitch(body.row);
					}
				})
				.catch(() => {});
		}
		document.addEventListener("runner:finished", ({ detail }) => {
			if (["job-reader", "cv-tailor", "cv-base"].includes(detail.skill)) refreshDialogCv();
		});
		document.addEventListener("base-cv:changed", refreshDialogCv);
		document.addEventListener("visibilitychange", () => {
			if (document.visibilityState === "visible") refreshDialogCv();
		});

		page.addEventListener("click", (e) => {
			const trigger = e.target.closest("[data-interview-mode]");
			if (!trigger) return;
			const row = trigger.closest("[data-interview]");
			if (!row) return;
			openFor(row.dataset.company, row.dataset.role);
		});

		// Today's quick action: the href switches to the Interviews tab, and the
		// dialog opens on top of it without a reload.
		document.addEventListener("click", (e) => {
			const trigger = e.target.closest("[data-interview-open]");
			if (!trigger) return;
			const [company, role] = (trigger.dataset.interviewOpen || "").split("|");
			if (company && role) openFor(company, role);
		});

		const preview = document.getElementById("cvPreviewDialog");
		preview?.addEventListener("close", () => preview.querySelector("iframe")?.remove());
		document.addEventListener("click", (e) => {
			const button = e.target.closest("[data-cv-preview]");
			if (!preview || !button) return;
			const { cvLabel, cvState, cvPreview } = button.dataset;
			const warning = cvState && cvState !== "Current" ? ` · ${cvState.toUpperCase()}` : "";
			preview.querySelector("h2").textContent = `Tailored CV · ${cvLabel}${warning}`;
			const frame = document.createElement("iframe");
			frame.title = "Tailored CV document";
			frame.setAttribute("sandbox", "");
			frame.referrerPolicy = "no-referrer";
			frame.src = `/api/cv/document?job_id=${encodeURIComponent(cvPreview)}&format=html`;
			preview.append(frame);
			preview.showModal();
		});

		dialog.addEventListener("click", (e) => {
			if (e.target.closest("[data-close-interview]")) {
				dialog.close();
				return;
			}
			const save = e.target.closest("[data-interview-save]");
			if (!save) return;
			const field = save.dataset.interviewSave;
			const input = fields[field];
			const status = save.parentElement.querySelector("[data-interview-dialog-status]");
			if (!input || !dialog.dataset.company) return;
			save.disabled = true;
			status.textContent = "Saving\u2026";
			status.className = "run-status is-running";
			post("/api/interviews/text", {
				company: dialog.dataset.company,
				role: dialog.dataset.role,
				field,
				text: input.value,
			})
				.then(({ ok, body }) => {
					save.disabled = false;
					if (!ok) {
						status.textContent = errorText(body);
						status.className = "run-status is-failed";
						return;
					}
					input.dataset.initial = input.value;
					status.textContent = "Saved.";
					status.className = "run-status is-done";
					// The page's own notes box shows the same field.
					if (field === "interview_notes") {
						const row = window.interviewEntries?.get(`${dialog.dataset.company}|${dialog.dataset.role}`);
						const pageNotes = row && row.querySelector("textarea[name=notes]");
						if (pageNotes) pageNotes.value = input.value;
					}
				})
				.catch(() => {
					save.disabled = false;
					status.textContent = "network error";
					status.className = "run-status is-failed";
				});
		});
	}
})();


// ── Sent résumé snapshot ────────────────────────────────────────────────
// The user names the exported file they actually sent; the server keeps a
// private copy apart from the latest draft. A download is not evidence of
// submission, and nothing here submits anything.
(() => {
	const page = document.getElementById("page-interviews");
	if (!page) return;
	const CSRF = { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" };

	async function fillSelect(details) {
		const select = details.querySelector("[data-sent-select]");
		if (select.dataset.loaded) return;
		const entry = details.closest("[data-interview]");
		const query = new URLSearchParams({ company: entry.dataset.company, role: entry.dataset.role });
		try {
			const res = await fetch(`/api/interviews/sent-files?${query}`);
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Could not list exports.");
			for (const file of data.files || []) {
				const option = document.createElement("option");
				option.value = file.path;
				option.textContent = `${file.name} (${file.format})`;
				select.append(option);
			}
			if (!select.options.length) select.append(Object.assign(document.createElement("option"), { value: "", textContent: "No PDF or Word export exists yet", disabled: true, selected: true }));
			select.dataset.loaded = "1";
		} catch (error) {
			details.querySelector("[data-sent-status]").textContent = error.message;
		}
	}

	page.addEventListener("toggle", (e) => {
		const details = e.target.closest?.(".interview-sent");
		if (details?.open) void fillSelect(details);
	}, true);

	page.addEventListener("click", async (e) => {
		const button = e.target.closest("[data-sent-record]");
		if (!button) return;
		const details = button.closest(".interview-sent");
		const status = details.querySelector("[data-sent-status]");
		const select = details.querySelector("[data-sent-select]");
		if (!select.value) {
			status.textContent = "Choose the file you sent, or leave it unrecorded.";
			return;
		}
		const entry = button.closest("[data-interview]");
		button.disabled = true;
		status.textContent = "Recording…";
		try {
			const res = await fetch("/api/interviews/sent", {
				method: "POST",
				headers: CSRF,
				body: JSON.stringify({ company: entry.dataset.company, role: entry.dataset.role, path: select.value }),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) throw new Error(data.error || "Could not record the sent résumé.");
			const name = select.value.split("/").pop();
			details.querySelector("summary").textContent = "Sent résumé · recorded";
			const note = details.querySelector(".run-status");
			const link = document.createElement("a");
			link.className = "action-btn action-btn-ghost";
			link.href = `/api/interviews/sent?company=${encodeURIComponent(entry.dataset.company)}&role=${encodeURIComponent(entry.dataset.role)}`;
			link.setAttribute("download", "");
			link.textContent = "Download sent copy";
			note.replaceWith(link, Object.assign(document.createElement("span"), { className: "run-status", textContent: name }));
			status.textContent = "Recorded. The snapshot keeps this copy even if the export is rerendered.";
		} catch (error) {
			status.textContent = error.message;
		} finally {
			button.disabled = false;
		}
	});
})();
