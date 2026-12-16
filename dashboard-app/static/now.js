// Today's "Now" card (templates/pages/today.html, core/now.py) and the
// one-tap "Mark applied" on Today and the Interviews tab.
//
// Mark applied posts /api/interviews/applied: the server logs an `applied`
// timeline entry for today, parks the row as `waiting` and schedules a
// follow-up a week out in one write. Interviews patches the saved row; Today
// recomputes its plan only if the user is still on Today.
(() => {
	const say = (button, text) => {
		const status = button.closest(".now-card")?.querySelector("[data-now-status]") ||
			button.closest("[data-interview]")?.querySelector("[data-interview-apply-status]");
		if (status) status.textContent = text;
		else button.title = text;
	};

	document.addEventListener("click", async (e) => {
		const mark = e.target.closest("[data-mark-applied]");
		if (mark) {
			e.preventDefault();
			if (mark.disabled) return;
			const key = mark.dataset.markApplied || "";
			const entry = mark.closest("[data-interview]");
			const cut = key.indexOf("|");
			const company = entry?.dataset.company || key.slice(0, cut);
			const role = entry?.dataset.role || key.slice(cut + 1);
			const label = mark.textContent;
			mark.disabled = true;
			mark.textContent = "Saving…";
			try {
				const res = await fetch("/api/interviews/applied", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"X-Requested-With": "XMLHttpRequest",
					},
					body: JSON.stringify({ company, role }),
				});
				const body = await res.json().catch(() => ({}));
				if (!res.ok || !body.ok) throw new Error(body.error || `HTTP ${res.status}`);
				say(mark, `Logged ${company} as applied today; follow-up scheduled.`);
				document.getElementById("page-interviews")?.dispatchEvent(
					new CustomEvent("interview:updated", { detail: { ...body, next: true } }),
				);
				if (!entry) {
					mark.textContent = "Applied";
					setTimeout(() => {
						if (document.getElementById("page-today")?.classList.contains("active")) location.reload();
					}, 600);
				} else {
					mark.textContent = label;
					mark.disabled = false;
					if (mark.hidden && entry.classList.contains("is-current") && document.activeElement === document.body) {
						entry.querySelector("[data-interview-mode]").focus({ preventScroll: true });
					}
				}
			} catch (err) {
				mark.disabled = false;
				mark.textContent = label;
				say(mark, `Not saved: ${err.message}`);
			}
			return;
		}

		const scroll = e.target.closest("[data-now-scroll]");
		if (scroll) {
			document.getElementById(scroll.dataset.nowScroll)?.scrollIntoView({
				block: "start",
				behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
			});
			return;
		}

		if (e.target.closest("[data-now-refresh]")) location.reload();
	});

	const review = document.querySelector("[data-job-review]");
	if (review) {
		const find = (name) => review.querySelector(`[data-job-${name}]`);
		const jobs = JSON.parse(find("seed").textContent).map(([company, role, status, label]) => ({
			company, role, status, label, key: JSON.stringify([company, role]),
		}));
		const storageKey = "today.jobReview";
		let saved = {};
		try { saved = JSON.parse(sessionStorage.getItem(storageKey)) || {}; } catch {}
		const skipped = new Set(Array.isArray(saved.skipped) ? saved.skipped : []);
		const heading = find("heading"), feedback = find("feedback");
		const form = find("form"), select = form.elements.status;
		const submit = form.querySelector("button[type=submit]");
		const actions = find("actions"), pass = find("pass"), next = find("next"), restart = find("restart");
		const closed = new Set(review.dataset.closedStatuses.split(","));
		const live = jobs.filter((job) => !closed.has(job.status));
		let current, busy = false;

		function persist(message = "") {
			try { sessionStorage.setItem(storageKey, JSON.stringify({ skipped: [...skipped], message })); } catch {}
		}

		function show(job = live.find((item) => !skipped.has(item.key))) {
			current = job;
			heading.textContent = job ? `${job.company} · ${job.role} — ${job.label}` : live.length ? "Review finished." : "No open jobs to review.";
			actions.hidden = !job;
			restart.hidden = !live.length || !!job;
			form.hidden = true;
			next.setAttribute("aria-expanded", "false");
		}

		function choose(value) {
			if (!current) return;
			select.value = value;
			form.hidden = false;
			next.setAttribute("aria-expanded", "true");
			submit.disabled = !select.value || select.value === current.status;
		}

		show();
		if (saved.message) {
			review.open = true;
			feedback.textContent = saved.message;
			persist();
		}
		const url = new URL(location.href);
		const proposal = ["job_company", "job_role", "job_from", "job_to"];
		if (proposal.some((key) => url.searchParams.has(key))) {
			const [company, role, from, to] = proposal.map((key) => url.searchParams.get(key));
			const target = live.find((job) => job.company === company && job.role === role);
			review.open = true;
			if (target && target.status === from && [...select.options].some((option) => option.value === to) && to !== from) {
				show(target);
				choose(to);
				const label = select.selectedOptions[0].textContent;
				feedback.textContent = `Proposed: ${target.label} → ${label}. Save status to confirm.`;
			} else {
				feedback.textContent = "This status proposal could not be matched to the current tracker. No change was made.";
			}
			for (const key of proposal) url.searchParams.delete(key);
			history.replaceState(history.state, "", url);
		}

		pass.addEventListener("click", () => {
			if (!current || busy) return;
			const company = current.company;
			skipped.add(current.key);
			persist();
			show();
			feedback.textContent = `Passed on ${company} for this review. Status unchanged.`;
			(current ? pass : restart).focus();
		});
		next.addEventListener("click", () => {
			if (busy || !current) return;
			choose(current.status);
			select.focus();
		});
		restart.addEventListener("click", () => {
			skipped.clear();
			persist();
			show();
			feedback.textContent = "Review restarted.";
			pass.focus();
		});
		select.addEventListener("change", () => { submit.disabled = select.value === current?.status; });
		form.addEventListener("submit", async (event) => {
			event.preventDefault();
			if (!current || busy || !select.value || select.value === current.status) return;
			const { company, role, status: expected_status, key } = current;
			const value = select.value;
			busy = select.disabled = submit.disabled = pass.disabled = next.disabled = true;
			feedback.textContent = "Saving status…";
			try {
				const response = await fetch("/api/interviews/field", {
					method: "POST",
					headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
					body: JSON.stringify({ company, role, field: "status", value, expected_status }),
				});
				const result = await response.json();
				if (!response.ok || !result.ok) throw new Error(result.error || `HTTP ${response.status}`);
				skipped.add(key);
				persist(`Saved ${company} · ${role}: ${result.row.status_label}.`);
				if (document.getElementById("page-today")?.classList.contains("active")) location.reload();
				else {
					document.getElementById("page-interviews")?.dispatchEvent(
						new CustomEvent("interview:updated", { detail: result }),
					);
					current.status = value;
					current.label = result.row.status_label;
					busy = select.disabled = pass.disabled = next.disabled = false;
					show();
				}
			} catch (error) {
				feedback.textContent = `Not saved: ${error.message}`;
				busy = select.disabled = submit.disabled = pass.disabled = next.disabled = false;
				submit.focus();
			}
		});
	}

	const aws = document.querySelector("[data-aws-progress]");
	if (aws) {
		const checks = [...aws.querySelectorAll(".task-check")];
		const progress = aws.querySelector("[data-aws-count]");
		const observer = new MutationObserver(() => {
			progress.textContent = `${checks.filter((check) => check.dataset.done === "true").length} of ${checks.length} checked`;
		});
		for (const check of checks) observer.observe(check, { attributes: true, attributeFilter: ["data-done"] });
	}

	// The plan is built for one routine block; once it ends, say so instead of
	// silently showing the wrong directive. Never reloads on its own: a form on
	// the page may hold unsaved text.
	const card = document.querySelector(".now-card[data-now-until]");
	const until = card && Date.parse(card.dataset.nowUntil);
	if (!until) return;
	const check = () => {
		if (Date.now() >= until) {
			card.querySelector("[data-now-stale]").hidden = false;
			clearInterval(timer);
		}
	};
	const timer = setInterval(check, 60_000);
	document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && check());
	check();
})();


// ── Practice card (templates/_practice_card.html) ────────────────────────
// One unanswered prep-kit question at a time. Save appends "Practice Q: …/A: …" to the
// row's interview_notes via /api/interviews/text; `expected` makes a stale tab fail with 409.
// Skip only moves on in this page; nothing is written.
(() => {
	const card = document.querySelector("[data-practice]");
	if (!card || !card.querySelector("[data-practice-seed]")) return; // a capped card has no form
	const seed = JSON.parse(card.querySelector("[data-practice-seed]").textContent);
	const form = card.querySelector("[data-practice-form]");
	const question = card.querySelector("[data-practice-question]");
	const count = card.querySelector("[data-practice-count]");
	const status = card.querySelector("[data-practice-status]");
	const field = form.elements.answer;
	const save = form.querySelector("[type=submit]");
	const queue = [...seed.questions];
	let notes = seed.notes;
	let at = 0;
	let stopped = false;

	// Characters still free in the row's notes for this question's answer (see prep_kit._room).
	const room = (q) => seed.cap - (notes ? notes.length + 2 : 0) - `Practice Q: ${q}\nA: `.length;

	function show() {
		const done = at >= queue.length;
		form.hidden = done;
		if (done) {
			question.textContent = queue.length
				? "No more questions in this kit. Skipped ones come back when Today reloads."
				: "Every question in this kit is answered.";
			count.textContent = "";
			return;
		}
		const left = Math.min(1200, room(queue[at]));
		if (left < 40) {
			stopped = true;
			form.hidden = true;
			question.textContent = `Interview notes for ${seed.company} are full, so no more practice answers fit. Trim them in Interview mode to practise this kit again.`;
			count.textContent = "";
			return;
		}
		question.textContent = queue[at];
		count.textContent = `Question ${at + 1} of ${queue.length} left`;
		field.maxLength = left;
		field.value = "";
	}

	card.querySelector("[data-practice-skip]").addEventListener("click", () => {
		status.textContent = "";
		at += 1;
		show();
	});

	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const answer = field.value.replace(/\s+/g, " ").trim();
		if (stopped || !answer) return;
		save.disabled = true;
		status.textContent = "Saving\u2026";
		try {
			const res = await fetch("/api/interviews/text", {
				method: "POST",
				headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
				body: JSON.stringify({
					company: seed.company,
					role: seed.role,
					field: "interview_notes",
					text: `Practice Q: ${queue[at]}\nA: ${answer}`,
					append: true,
					expected: notes,
				}),
			});
			const body = await res.json().catch(() => ({}));
			if (!res.ok || !body.ok) {
				stopped = res.status === 409;
				throw new Error(
					Array.isArray(body.detail) ? body.detail.map((d) => d.msg).join("; ") : body.error || `HTTP ${res.status}`,
				);
			}
			notes = typeof body.row?.notes === "string" ? body.row.notes.replace(/^\n+|\n+$/g, "") : notes;
			queue.splice(at, 1);
			status.textContent = "Answer saved to interview notes.";
			show();
			save.disabled = false;
		} catch (err) {
			status.textContent = `Not saved: ${err.message}`;
			save.disabled = stopped;
		}
	});
})();
