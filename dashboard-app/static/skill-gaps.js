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

	content.addEventListener("change", (event) => {
		if (!event.target.matches(roleSelect)) return;
		requested = event.target.value;
		dirty = true;
		void refresh();
	});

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
	void refresh();
})();
