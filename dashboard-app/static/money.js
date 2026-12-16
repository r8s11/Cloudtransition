// Money tab: Verify/Undo, and add, edit and remove of plan rows, bills and debts.
// Mount the server-rendered panel on first activation; refresh it after a write.
(function () {
	const page = document.getElementById("page-money");
	if (!page) return;
	const HEADERS = { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" };

	async function post(url, body) {
		const res = await fetch(url, { method: "POST", headers: HEADERS, body: JSON.stringify(body) });
		const data = await res.json().catch(() => ({}));
		if (!res.ok) throw Object.assign(new Error(data.error || `Save failed (${res.status})`), { stale: res.status === 409 });
		document.dispatchEvent(new CustomEvent("tracker:changed", { detail: { area: "money" } })); // Today's money row (static/refresh.js)
		return data;
	}

	async function fetchPanel() {
		const res = await fetch("/money/panel", { cache: "no-store" });
		return res.ok ? new DOMParser().parseFromString(await res.text(), "text/html").getElementById(page.id) : null;
	}

	const loadStatus = page.querySelector("[data-money-load-status]");
	const retry = page.querySelector("[data-money-retry]");

	async function mount() {
		if (page.hasAttribute("aria-busy")) return;
		page.setAttribute("aria-busy", "true");
		retry.setAttribute("aria-disabled", "true");
		loadStatus.textContent = "Loading Money…";
		try {
			const fresh = await fetchPanel();
			if (!fresh) throw new Error("Money panel missing");
			const restoreFocus = document.activeElement === retry;
			page.replaceChildren(...fresh.childNodes);
			mounted = true;
			if (restoreFocus) page.querySelector(".hud-title h2")?.focus({ preventScroll: true });
		} catch {
			loadStatus.textContent = "Could not load Money.";
			retry.hidden = false;
			retry.removeAttribute("aria-disabled");
		} finally {
			page.removeAttribute("aria-busy");
		}
	}

	// First activation mounts the panel; every later return to the tab refetches it, so a
	// write never starts from figures another tab or a hand edit has since changed.
	let mounted = false;
	let wasActive = false;
	function mountWhenActive() {
		const active = page.classList.contains("active");
		if (active && !wasActive) (mounted ? refresh("") : mount());
		wasActive = active;
	}

	const activation = new MutationObserver(mountWhenActive);
	activation.observe(page, { attributes: true, attributeFilter: ["class"] });
	retry.addEventListener("click", mount);
	mountWhenActive();

	// Swap in the server's fresh panel; keep open sections, then focus `focus` and announce `message`.
	async function refresh(message, focus) {
		const open = [...page.querySelectorAll("details[data-money-key][open]")].map((d) => d.dataset.moneyKey);
		const figures = page.querySelector(".money-figures")?.open;
		const fresh = await fetchPanel();
		if (!fresh) {
			location.reload();
			return;
		}
		page.replaceChildren(...fresh.childNodes);
		for (const key of open) page.querySelector(`details[data-money-key="${CSS.escape(key)}"]`)?.setAttribute("open", "");
		if (figures) page.querySelector(".money-figures")?.setAttribute("open", "");
		(focus && page.querySelector(focus))?.focus({ preventScroll: false });
		// Set after the swap settles so the new live region announces it.
		setTimeout(() => {
			const status = document.getElementById("moneyStatus");
			if (status) status.textContent = message;
		}, 50);
	}

	function formError(form, text) {
		const status = form.querySelector("[data-money-form-status]");
		status.textContent = text;
		status.classList.toggle("is-failed", Boolean(text));
	}

	// A failed Verify reports beside its own row; the panel status line may be a screen away.
	function rowError(button, text) {
		const row = button.closest(".money-item") || button.closest("tr");
		if (!row) return;
		const isTr = row.tagName === "TR";
		let note = row.nextElementSibling?.matches("[data-money-row-error]") ? row.nextElementSibling : null;
		if (!note) {
			if (isTr) {
				note = document.createElement("tr");
				const cell = document.createElement("td");
				cell.colSpan = row.children.length;
				note.appendChild(cell);
			} else {
				note = document.createElement("p");
			}
			note.className = "run-status is-failed money-row-error";
			note.setAttribute("role", "alert");
			note.dataset.moneyRowError = "";
			row.after(note);
		}
		(isTr ? note.firstChild : note).textContent = text;
	}

	function disarm(remove) {
		if (remove?.dataset.armed) {
			delete remove.dataset.armed;
			remove.textContent = remove.dataset.label;
		}
	}

	// The dialog is closed before the panel swap, so removing it never leaves the page inert.
	function closeDialog(form) {
		const dialog = form.closest("ui-dialog");
		if (dialog) dialog.open = false;
	}

	function triggerSelector(kind, id) {
		return id ? `#money-${kind}-${CSS.escape(id)}-dialog ui-dialog-trigger button` : `#money-${kind}-add`;
	}

	async function verify(button) {
		const { kind, id, name, rev } = button.dataset;
		const on = !button.dataset.verified;
		try {
			await post("/api/money/verify", { kind, id, verified: on, rev });
			await refresh(on ? `Verified ${name}.` : `Undid verification of ${name}.`, `#money-${kind}-${CSS.escape(id)} [data-money-verify]`);
		} catch (err) {
			if (err.stale) return refresh(`${name}: ${err.message}`, `#money-${kind}-${CSS.escape(id)} [data-money-verify]`);
			rowError(button, `Not saved: ${err.message}. The tracker is unchanged.`);
		}
	}

	async function remove(button) {
		const form = button.closest("form");
		const { kind, id, rev } = form.dataset;
		try {
			await post("/api/money/item", { action: "delete", kind, id, rev });
			closeDialog(form);
			await refresh(`Removed ${button.dataset.label.replace(/^Remove /, "")}.`, `#money-${kind}-add`);
		} catch (err) {
			if (err.stale) {
				closeDialog(form);
				return refresh(`Not removed: ${err.message}`, triggerSelector(kind, id));
			}
			formError(form, `Not removed: ${err.message}`);
		}
	}

	// ui-button's `action` doesn't bubble; one capture listener hears every button on the tab.
	page.addEventListener(
		"action",
		(event) => {
			const button = event.target.querySelector?.(":scope > button");
			if (!button) return;
			if (button.matches("[data-money-verify]")) {
				event.detail.waitUntil(verify(button));
			} else if (button.matches("[data-money-remove]")) {
				if (!button.dataset.armed) {
					button.dataset.label = button.textContent;
					button.dataset.armed = "1";
					button.textContent = "Confirm remove";
					return;
				}
				event.detail.waitUntil(remove(button));
			}
		},
		{ capture: true },
	);

	page.addEventListener("focusout", (event) => {
		if (event.target.matches?.("[data-money-remove]")) disarm(event.target);
	});

	page.addEventListener("submit", (event) => {
		const form = event.target.closest("form[data-money-form]");
		if (!form) return;
		event.preventDefault();
		const data = new FormData(form);
		const fields = {};
		for (const [key, value] of data) if (key !== "verified") fields[key] = value;
		const { kind } = form.dataset;
		const id = form.dataset.id || null;
		const name = fields.category || fields.name || "item";
		const submit = form.querySelector('[type="submit"]').closest("ui-button");
		submit.disabled = true;
		formError(form, "");
		post("/api/money/item", { action: "save", kind, id, fields, verified: data.has("verified"), rev: form.dataset.rev || null })
			.then(async (saved) => {
				closeDialog(form);
				await refresh(id ? `Saved ${name}.` : `Added ${name}.`, triggerSelector(kind, saved.id));
			})
			.catch(async (err) => {
				if (!err.stale) return formError(form, `Not saved: ${err.message}`);
				closeDialog(form);
				await refresh(`Not saved: ${err.message}`, triggerSelector(kind, id));
			})
			.finally(() => {
				if (submit.isConnected) submit.disabled = false;
			});
	});
})();
