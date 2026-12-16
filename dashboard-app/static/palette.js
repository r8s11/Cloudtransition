// Command palette: ⌘K / Ctrl+K jumps to a tab, opens a runner card or a Reader file, or asks
// the second brain. A native modal <dialog>: Escape closes it, and app.js's ←/→ tab keys
// already stand down while any dialog is open. Focus returns to where it was on close
// unless the chosen action moved it.
(() => {
	const MAX_SHOWN = 50;
	let runners = null; // [{id, label}] from /api/skills/catalog, loaded on first open
	let files = null; // [{path, name, folder}] from /api/files, loaded on first open
	let returnTo = null;
	let items = [];
	let active = 0;

	const dialog = document.createElement("dialog");
	dialog.className = "palette";
	dialog.setAttribute("aria-label", "Command palette");
	dialog.innerHTML = `
		<input class="palette-input" type="text" role="combobox" aria-expanded="true"
			aria-controls="paletteList" aria-autocomplete="list" autocomplete="off" spellcheck="false"
			placeholder="Jump to a tab, runner or file — or ask the brain" aria-label="Search commands" />
		<ul class="palette-list" id="paletteList" role="listbox" aria-label="Results"></ul>
		<p class="palette-hint">↑↓ move · Enter open · Esc close</p>`;
	document.body.appendChild(dialog);
	const input = dialog.querySelector(".palette-input");
	const list = dialog.querySelector(".palette-list");

	function tabs() {
		return Array.from(document.querySelectorAll('.section-nav [role="tab"]')).map((t) => ({
			kind: "Tab",
			label: t.textContent.trim(),
			run: () => goTab(t.dataset.page),
		}));
	}

	function goTab(page) {
		const tab = document.getElementById(`tab-${page}`);
		if (tab) {
			tab.click();
			tab.focus({ preventScroll: true });
		}
		return Boolean(tab);
	}

	function openRunner(id) {
		goTab("run");
		let tries = 0;
		const find = () => {
			const card = document.querySelector(`#page-run .run-item[data-skill="${CSS.escape(id)}"]`);
			if (!card) return void (++tries < 40 && setTimeout(find, 100)); // cards render after the catalogue loads
			card.closest("details")?.setAttribute("open", "");
			card.scrollIntoView({ block: "center" });
			(card.querySelector("input, select, button") || card).focus({ preventScroll: true });
		};
		find();
	}

	function askBrain(q) {
		goTab("today");
		const form = document.getElementById("brainAskForm");
		if (!form) return;
		form.elements.q.value = q;
		form.requestSubmit();
		form.scrollIntoView({ block: "center" });
		form.elements.q.focus({ preventScroll: true });
	}

	function candidates(q) {
		const all = [
			...tabs(),
			...(runners || []).map((r) => ({ kind: "Runner", label: r.label, run: () => openRunner(r.id) })),
			...(files || []).map((f) => ({
				kind: "File",
				label: f.path,
				run: () => (window.location.href = `/reader?file=${encodeURIComponent(f.path)}`),
			})),
		];
		const words = q.toLowerCase().split(/\s+/).filter(Boolean);
		const hits = words.length ? all.filter((c) => words.every((w) => c.label.toLowerCase().includes(w))) : all.slice(0, 20);
		const shown = hits.slice(0, MAX_SHOWN);
		if (q.trim()) shown.push({ kind: "Brain", label: `Ask the brain: ${q.trim()}`, run: () => askBrain(q.trim()) });
		return shown;
	}

	function render() {
		items = candidates(input.value);
		active = Math.min(active, Math.max(0, items.length - 1));
		list.replaceChildren(
			...items.map((c, i) => {
				const li = document.createElement("li");
				li.id = `palette-opt-${i}`;
				li.className = "palette-item";
				li.setAttribute("role", "option");
				li.setAttribute("aria-selected", String(i === active));
				const kind = document.createElement("span");
				kind.className = "palette-kind";
				kind.textContent = c.kind;
				const label = document.createElement("span");
				label.className = "palette-label";
				label.textContent = c.label;
				li.append(kind, label);
				li.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus in the input
				li.addEventListener("click", () => choose(i));
				return li;
			}),
		);
		if (items.length) {
			input.setAttribute("aria-activedescendant", `palette-opt-${active}`);
			list.children[active].scrollIntoView({ block: "nearest" });
		} else {
			input.removeAttribute("aria-activedescendant");
		}
	}

	function choose(i) {
		const item = items[i];
		if (!item) return;
		returnTo = null; // the action decides where focus goes
		dialog.close();
		item.run();
	}

	function load(url, pick) {
		return fetch(url)
			.then((r) => (r.ok ? r.json() : null))
			.then((d) => (d ? pick(d) : []))
			.catch(() => []);
	}

	function open() {
		if (dialog.open) return;
		returnTo = document.activeElement;
		input.value = "";
		active = 0;
		render();
		dialog.showModal();
		input.focus();
		if (!runners) load("/api/skills/catalog", (d) => d.skills || []).then((r) => { runners = r; if (dialog.open) render(); });
		if (!files) load("/api/files", (d) => (Array.isArray(d) ? d : [])).then((f) => { files = f; if (dialog.open) render(); });
	}

	dialog.addEventListener("close", () => {
		if (returnTo && document.contains(returnTo)) returnTo.focus({ preventScroll: true });
		returnTo = null;
	});
	dialog.addEventListener("click", (e) => {
		if (e.target === dialog) dialog.close(); // backdrop click
	});
	input.addEventListener("input", () => {
		active = 0;
		render();
	});
	input.addEventListener("keydown", (e) => {
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			if (!items.length) return;
			active = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
			render();
		} else if (e.key === "Enter") {
			e.preventDefault();
			choose(active);
		}
	});
	document.addEventListener("keydown", (e) => {
		if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
		e.preventDefault();
		if (dialog.open) dialog.close();
		else if (!document.querySelector("dialog[open]")) open();
	});
})();
