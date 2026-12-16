// Today as a spatial command screen (templates/pages/today.html, _neon_today.html,
// _calendar.html), ported from hompage/Neon/ai_studio_code.html and drawn in the
// site palette (static/tokens.css).
// - Stage: on screens ≥1180×700, glass panels occupy two wings around the
//   fixed core. Overflow goes to deeper layers; tabs move sideways (app.js).
// - Windows: Calendar month grid + day agenda over calendar.js's agenda
//   (calendar:agenda) with "add to this day" through today.js's
//   dashboardCapture; To-do filters/progress over the server-rendered rows;
//   System host metrics from /api/metrics.
// - Calm toggle, sound (off by default), pointer parallax, keyboard controls.
// - 3D: Three.js reticle + bloom over an optional TypeGPU polar canvas
//   (static/tgpu-atmosphere.js). The scene exists only while Today is the
//   active tab: leaving Today releases WebGPU + WebGL. No WebGPU falls back
//   to the GLSL polar plane. Reduced motion renders one frame per change.
const root = document.querySelector("[data-neon-today]");
if (root) init(root);

function init(root) {
	const page = document.getElementById("page-today");
	const fixed = root.querySelector("[data-neon-fixed]");
	document.body.append(fixed);
	const stageLinks = document.querySelector("[data-reticle-links]");
	const scope = [page, fixed];
	const $ = (s) => page.querySelector(s) || fixed.querySelector(s);
	const $$ = (s) => scope.flatMap((el) => Array.from(el.querySelectorAll(s)));
	const reduce = matchMedia("(prefers-reduced-motion: reduce)");
	// The depth stage needs room for at least three columns and a useful height.
	const stageMQ = matchMedia("(min-width: 1180px) and (min-height: 700px)");
	const active = () => page.classList.contains("active") && !document.hidden;
	const shown = () => !document.hidden;
	const pad = (n) => String(n).padStart(2, "0");
	const tok = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	const mastheadClock = document.querySelector("[data-neon-clock]");
	let layoutDoc = {}; // saved Arrange layout (GET/PUT /api/today/layout)
	const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
	const PRESETS = {
		calm: { spd: 0.35, cmd: 0, gain: 1.1, bl: 0.32, bz: 0.16, tv: 0.04, bv: -0.06 },
		command: { spd: 0.95, cmd: 0.45, gain: 1.45, bl: 0.42, bz: 0.28, tv: 0.14, bv: -0.18 },
	};
	let gl = null; // the 3D layer once loaded
	const store = {
		get: (k, d) => {
			try {
				return localStorage.getItem(k) ?? d;
			} catch {
				return d;
			}
		},
		set: (k, v) => {
			try {
				localStorage.setItem(k, v);
			} catch {}
		},
	};
	const el = (tag, cls, text) => {
		const e = document.createElement(tag);
		if (cls) e.className = cls;
		if (text !== undefined) e.textContent = text;
		return e;
	};

	// ── Sound: Web Audio tones, off until switched on ────────────────
	const audio = {
		ctx: null,
		gain: null,
		muted: store.get("neon_today_mute", "1") === "1",
		unlock() {
			if (this.muted) return;
			if (!this.ctx) {
				const AC = window.AudioContext || window.webkitAudioContext;
				if (!AC) return;
				this.ctx = new AC();
				this.gain = this.ctx.createGain();
				this.gain.gain.value = 0.28;
				this.gain.connect(this.ctx.destination);
			}
			if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
		},
		sync() {
			$("[data-mute]").setAttribute("aria-pressed", String(!this.muted));
		},
		tone(f1, f2, dur, vol, type = "sine", delay = 0) {
			if (this.muted || !this.ctx || this.ctx.state !== "running") return;
			const now = this.ctx.currentTime;
			const t0 = now + delay;
			const o = this.ctx.createOscillator();
			const g = this.ctx.createGain();
			o.type = type;
			o.frequency.setValueAtTime(f1, t0);
			if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
			if (delay > 0) g.gain.setValueAtTime(0.0001, now);
			g.gain.setValueAtTime(vol, t0);
			g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
			o.connect(g);
			g.connect(this.gain);
			o.start(t0);
			o.stop(t0 + dur + 0.015);
		},
		click() {
			this.tone(1750, 880, 0.03, 0.06);
		},
		ping(deg = 3) {
			const f = 900 + Math.min(deg, 8) * 110;
			this.tone(f, f * 1.24, 0.05, 0.05, "triangle");
		},
		win(open) {
			if (open) {
				this.tone(240, 960, 0.16, 0.06, "triangle");
				this.tone(1480, 1480, 0.18, 0.04, "sine", 0.1);
			} else this.tone(720, 220, 0.12, 0.05);
		},
		toggle() {
			this.muted = !this.muted;
			store.set("neon_today_mute", this.muted ? "1" : "0");
			this.unlock();
			this.sync();
			this.click();
		},
	};
	audio.sync();
	window.addEventListener("pointerdown", () => active() && audio.unlock(), { passive: true });

	// ── Calendar: dates in the agenda's timezone ───────────────────
	let tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
	const dayIn = (d) => {
		try {
			return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
		} catch {
			return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
		}
	};
	const timeIn = (d) => {
		try {
			return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
		} catch {
			return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
		}
	};
	let today = dayIn(new Date());
	const cal = { yr: +today.slice(0, 4), mo: +today.slice(5, 7) - 1, sel: today, cursor: today, byDay: new Map(), count: 0 };
	const calGrid = $("[data-cal-grid]");

	function agendaFrom(data) {
		const agenda = data?.agenda || {};
		tz = agenda.timezone || data?.config?.timezone || tz;
		today = dayIn(new Date());
		cal.byDay = new Map();
		cal.count = 0;
		for (const it of agenda.items || []) {
			const start = it.start && !it.all_day ? new Date(it.start) : null;
			const timed = start && !Number.isNaN(start.getTime());
			const key = it.date || (it.all_day ? (it.start || "").slice(0, 10) : timed ? dayIn(start) : "");
			if (!key) continue;
			const row = { title: it.title || "Untitled event", kind: it.kind === "task" ? "Task" : "Event", time: timed ? timeIn(start) : it.all_day ? "All day" : "—", at: timed ? start.getTime() : 0, url: it.url, stale: it.stale, item: it };
			if (!cal.byDay.has(key)) cal.byDay.set(key, []);
			cal.byDay.get(key).push(row);
			cal.count++;
		}
		for (const list of cal.byDay.values()) list.sort((a, b) => a.time.localeCompare(b.time));
		renderCal();
		renderTodo();
	}

	const shortDay = (key) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
	const fmtDay = (key) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
	function calSummary() {
		const now = Date.now();
		const todays = cal.byDay.get(today) || [];
		let next = todays.find((x) => x.at && x.at >= now) || todays.find((x) => !x.at);
		if (!next) {
			const later = [...cal.byDay.keys()].filter((k) => k > today).sort()[0];
			if (later) next = { ...cal.byDay.get(later)[0], day: later };
		}
		return {
			todays: todays.length,
			next: next ? `${next.day ? `${shortDay(next.day)}, ` : ""}${next.time} ${next.title}` : "Nothing scheduled",
		};
	}
	const safeUrl = (value) => {
		try {
			const u = new URL(value);
			return u.protocol === "https:" && ["calendar.google.com", "tasks.google.com", "www.google.com"].includes(u.hostname) ? u.href : "";
		} catch {
			return "";
		}
	};

	function renderCal() {
		const month = `${cal.yr}-${pad(cal.mo + 1)}`;
		const label = $("[data-cal-month]");
		const monthName = `${MONTHS[cal.mo]} ${cal.yr}`;
		if (label.textContent !== monthName) label.textContent = monthName;
		if (!cal.cursor.startsWith(`${month}-`)) cal.cursor = cal.sel.startsWith(`${month}-`) ? cal.sel : `${month}-01`;
		const restoreFocus = calGrid.contains(document.activeElement);
		const first = new Date(cal.yr, cal.mo, 1).getDay();
		const days = new Date(cal.yr, cal.mo + 1, 0).getDate();
		const cells = Array.from({ length: first }, () => el("span", "cal-day empty"));
		for (let d = 1; d <= days; d++) {
			const k = `${month}-${pad(d)}`;
			const n = cal.byDay.get(k)?.length || 0;
			const b = el("button", `cal-day${k === today ? " is-today" : ""}${k === cal.sel ? " is-sel" : ""}${n ? " has-ev" : ""}${k < today ? " is-past" : ""}`, String(d));
			b.type = "button";
			b.dataset.d = k;
			b.tabIndex = k === cal.cursor ? 0 : -1;
			b.setAttribute("aria-pressed", String(k === cal.sel));
			b.setAttribute("aria-label", `${fmtDay(k)}${k === today ? ", today" : ""}, ${n ? `${n} item${n > 1 ? "s" : ""}` : "nothing scheduled"}`);
			cells.push(b);
		}
		calGrid.replaceChildren(...cells);
		if (restoreFocus) calGrid.querySelector('[tabindex="0"]').focus({ preventScroll: true });
		$("[data-cal-day]").textContent = cal.sel === today ? `Today · ${shortDay(cal.sel)}` : shortDay(cal.sel);
		const evs = cal.byDay.get(cal.sel) || [];
		$("[data-cal-day-list]").replaceChildren(
			...(evs.length
				? evs.map((x) => {
						const li = el("li", `ag-item${x.kind === "Task" ? " is-task" : ""}`);
						const url = safeUrl(x.url);
						const title = el(url ? "a" : "span", "ag-title", `${x.title}${x.stale ? " (stale)" : ""}`);
						if (url) Object.assign(title, { href: url, target: "_blank", rel: "noopener noreferrer" });
						li.append(el("span", "ag-time", x.time), title, el("span", "ag-kind", x.kind));
						if (window.dashboardCalendar?.editButton) li.append(window.dashboardCalendar.editButton(x.item));
						return li;
					})
				: [el("li", "empty-msg", "Nothing scheduled on this day.")]),
		);
		const s = calSummary();
		$("[data-cal-next]").textContent = s.next;
		$("[data-cal-load]").textContent = `${cal.count} item${cal.count === 1 ? "" : "s"}`;
		summary();
	}

	calGrid.addEventListener("click", (e) => {
		const b = e.target.closest("[data-d]");
		if (!b) return;
		cal.sel = cal.cursor = b.dataset.d;
		audio.click();
		renderCal();
		calGrid.querySelector('[tabindex="0"]').focus({ preventScroll: true });
	});
	calGrid.addEventListener("keydown", (e) => {
		if (!e.target.matches("button[data-d]") || e.altKey || e.ctrlKey || e.metaKey) return;
		const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
		if (!step) return;
		e.preventDefault();
		const [year, month, day] = e.target.dataset.d.split("-").map(Number);
		const date = new Date(year, month - 1, day + step, 12);
		cal.cursor = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
		if (date.getMonth() !== cal.mo || date.getFullYear() !== cal.yr) {
			cal.mo = date.getMonth();
			cal.yr = date.getFullYear();
			renderCal();
		} else {
			const previous = calGrid.querySelector('[tabindex="0"]');
			if (previous) previous.tabIndex = -1;
			const next = calGrid.querySelector(`[data-d="${cal.cursor}"]`);
			next.tabIndex = 0;
			next.focus();
		}
	});
	$$("[data-cal-step]").forEach((b) =>
		b.addEventListener("click", () => {
			cal.mo += Number(b.dataset.calStep);
			if (cal.mo < 0) (cal.mo = 11), cal.yr--;
			if (cal.mo > 11) (cal.mo = 0), cal.yr++;
			audio.click();
			renderCal();
		}),
	);
	$("[data-cal-today]").addEventListener("click", () => {
		today = dayIn(new Date());
		cal.sel = cal.cursor = today;
		cal.yr = +today.slice(0, 4);
		cal.mo = +today.slice(5, 7) - 1;
		audio.click();
		renderCal();
	});

	// "Add to this day" → TASKS.md Inbox with a date (Google Task) or a one-hour event.
	const addForm = $("[data-cal-add]");
	const addStatus = $("[data-cal-add-status]");
	addForm.addEventListener("submit", (e) => {
		e.preventDefault();
		const title = addForm.elements.title.value.trim();
		const time = addForm.elements.time.value;
		if (!title || typeof window.dashboardCapture !== "function") return;
		let schedule = { date: cal.sel };
		if (time) {
			const [h, m] = time.split(":").map(Number);
			const [y, mo, d] = cal.sel.split("-").map(Number);
			const end = new Date(y, mo - 1, d, h + 1, m);
			const local = (dt) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
			schedule = { start: `${cal.sel}T${time}`, end: local(end), timezone: tz };
		}
		const submit = addForm.querySelector("button");
		submit.disabled = true;
		window
			.dashboardCapture(title, schedule)
			.then((body) => {
				addForm.reset();
				audio.ping(5);
				addStatus.textContent = `Saved to TASKS.md line ${body.line} for ${shortDay(cal.sel)}${time ? ` at ${time}` : ""}. Google gets it when automation publishes.`;
			})
			.catch((error) => {
				addStatus.textContent = `Not saved: ${error.message}`;
			})
			.finally(() => {
				submit.disabled = false;
			});
	});

	// ── To-do: filters and progress ──────────────────────────────────
	const todoWin = $(".neon-todo");
	let filter = "ALL";
	let lastDone = -1;
	function todoState() {
		const rows = Array.from(todoWin.querySelectorAll("[data-td-group] .task-item"));
		const done = rows.filter((r) => r.querySelector(".task-check")?.classList.contains("done")).length;
		return { rows, done, tot: rows.length, pct: rows.length ? Math.round((done / rows.length) * 100) : 0 };
	}
	function renderTodo() {
		const { rows, done, tot, pct } = todoState();
		let shown = 0;
		for (const r of rows) {
			const isDone = r.querySelector(".task-check")?.classList.contains("done");
			r.hidden = filter === "ACTIVE" ? isDone : filter === "DONE" ? !isDone : false;
			if (!r.hidden) shown++;
		}
		// A category header hides when every row under it is hidden.
		for (const h of todoWin.querySelectorAll("[data-td-group] .task-category-header")) {
			let n = h.nextElementSibling;
			let any = false;
			while (n && !n.classList.contains("task-category-header")) {
				if (n.classList.contains("task-item") && !n.hidden) any = true;
				n = n.nextElementSibling;
			}
			h.hidden = !any;
		}
		const empty = $("[data-td-empty]");
		empty.hidden = filter === "ALL" || shown > 0;
		// Same-value textContent writes still replace the text node, which would
		// retrigger the observer below and loop every frame.
		const setText = (node, text) => {
			if (node.textContent !== text) node.textContent = text;
		};
		setText(empty, filter === "DONE" ? "Nothing checked off yet." : "Everything here is done.");
		setText($("[data-td-prog]"), `${done} of ${tot} done`);
		$("[data-td-fill]").style.transform = `scaleX(${pct / 100})`;
		if (lastDone >= 0 && done > lastDone) audio.ping(7);
		lastDone = done;
		summary();
		gl?.data(rows.map((r) => r.querySelector(".task-check")?.classList.contains("done")), cal.count);
	}
	$$("[data-tf]").forEach((b) =>
		b.addEventListener("click", () => {
			filter = b.dataset.tf;
			$$("[data-tf]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
			audio.click();
			renderTodo();
		}),
	);
	let queued = false;
	new MutationObserver(() => {
		if (queued) return;
		queued = true;
		requestAnimationFrame(() => {
			queued = false;
			renderTodo();
		});
	}).observe(todoWin, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });

	// ── System: host metrics from /api/metrics ───────────────────────
	const TRACE_SECONDS = 30 * 60;
	const sys = { hosts: [], host: store.get("neon_today_host", ""), traceHost: "", cpu: [], mem: [], net: [], fps: 60, ms: 16.6, snap: null, busy: false, last: 0 };
	const cv = $("[data-sys-canvas]");
	const c2d = cv.getContext("2d");
	const netPct = (bps) => Math.min(100, (Math.log10(1 + bps) / Math.log10(1 + 12.5e6)) * 100); // log scale up to 100 Mbit/s
	const rate = (bps) => (bps >= 1048576 ? `${(bps / 1048576).toFixed(1)} MB/s` : `${(bps / 1024).toFixed(1)} KB/s`);
	const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
	function sysState(text, tone) {
		const s = $("[data-sys-src]");
		s.textContent = text;
		s.dataset.tone = tone;
	}
	async function pollMetrics() {
		if (sys.busy || !active()) return;
		sys.busy = true;
		sys.last = Date.now();
		try {
			const r = await fetch("/api/metrics", { cache: "no-store", signal: AbortSignal.timeout(20000) });
			if (!r.ok) throw new Error(`HTTP ${r.status}`);
			const hosts = (await r.json())?.infrastructure?.hosts || {};
			sys.hosts = Object.keys(hosts);
			if (!sys.hosts.includes(sys.host)) sys.host = sys.hosts.find((h) => hosts[h]?.status === "up") || sys.hosts[0] || "";
			const h = hosts[sys.host];
			$("[data-sys-host]").textContent = sys.host ? cap(sys.host) : "No host";
			$("[data-sys-host]").disabled = sys.hosts.length < 2;
			if (!h || h.status !== "up") {
				sysState(h ? cap(h.status || "unknown") : "No host", "warn");
				$("[data-sys-status]").textContent = sys.host ? `${cap(sys.host)} is not reporting. See Metrics for details.` : "No hosts are reporting. Check the Metrics tab.";
				sys.snap = null;
				return;
			}
			sysState("Live", "ok");
			const bps = (h.physical_receive_bytes_per_second || 0) + (h.physical_transmit_bytes_per_second || 0);
			const s = { cpu: h.cpu_percent ?? 0, mem: h.memory_percent ?? 0, net: netPct(bps), bps, disk: h.disk_percent, threads: h.cpu_threads, load: h.load1, memTotal: h.memory_total_bytes, memAvail: h.memory_available_bytes };
			const host = sys.host;
			const timestamp = Date.now() / 1000;
			if (sys.traceHost !== host) {
				sys.traceHost = host;
				sys.cpu = [];
				sys.mem = [];
				sys.net = [];
				await seedHistory(host);
			}
			if (sys.host !== host) return;
			for (const key of ["cpu", "mem", "net"]) {
				const samples = sys[key];
				if (samples.at(-1)?.[0] < timestamp || !samples.length) samples.push([timestamp, s[key]]);
				const first = samples.findIndex(([at]) => at >= timestamp - TRACE_SECONDS);
				if (first > 0) samples.splice(0, first);
			}
			sys.snap = s;
			$("[data-s='cpu']").textContent = `${s.cpu.toFixed(1)}%${s.load != null ? ` · load ${s.load}` : ""}`;
			$("[data-s='mem']").textContent = `${s.mem.toFixed(0)}%${s.memTotal ? ` · ${((s.memTotal - (s.memAvail || 0)) / 2 ** 30).toFixed(1)} of ${(s.memTotal / 2 ** 30).toFixed(1)} GB` : ""}`;
			$("[data-s='net']").textContent = rate(bps);
			$("[data-s='disk']").textContent = s.disk != null ? `${s.disk.toFixed(0)}% used` : "—";
			for (const k of ["cpu", "mem", "net"]) $(`[data-b='${k}']`).style.transform = `scaleX(${Math.min(100, s[k]) / 100})`;
			$("[data-sys-status]").textContent = "";
			drawTrace();
			summary();
		} catch {
			sysState("Offline", "warn");
			$("[data-sys-status]").textContent = sys.snap
				? "Couldn’t refresh metrics. Showing the last readings; Today will retry."
				: "Couldn’t load metrics. Today will retry automatically.";
		} finally {
			sys.busy = false;
		}
	}
	// Seed only real CPU and memory points; network appears as live samples arrive.
	async function seedHistory(host) {
		try {
			const r = await fetch("/api/metrics/history?window=1h", { cache: "no-store", signal: AbortSignal.timeout(20000) });
			const series = r.ok ? (await r.json())?.hosts?.[host] || {} : {};
			for (const [k, key] of [["cpu", "cpu_percent"], ["mem", "memory_percent"]]) {
				sys[k] = (series[key] || []).filter(([at, value]) => Number.isFinite(at) && Number.isFinite(value) && at >= Date.now() / 1000 - TRACE_SECONDS);
			}
		} catch {
			// Live samples still work without history.
		}
	}
	const rgba = (hex, a) => {
		const n = parseInt(hex.replace("#", ""), 16);
		return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
	};
	function drawTrace() {
		if (!wins.win3.open) return;
		const dpr = Math.min(devicePixelRatio || 1, 2);
		const w = Math.max(10, Math.floor(cv.clientWidth * dpr));
		const h = Math.max(10, Math.floor(cv.clientHeight * dpr));
		if (cv.width !== w || cv.height !== h) Object.assign(cv, { width: w, height: h });
		const c = c2d;
		c.clearRect(0, 0, w, h);
		c.strokeStyle = rgba(tok("--blue"), 0.12);
		c.lineWidth = dpr;
		for (let i = 1; i <= 3; i++) {
			c.beginPath();
			c.moveTo(0, Math.round((h * i) / 4) + 0.5);
			c.lineTo(w, Math.round((h * i) / 4) + 0.5);
			c.stroke();
		}
		const start = Date.now() / 1000 - TRACE_SECONDS;
		const draw = (samples, color, width) => {
			c.beginPath();
			let previous = -Infinity;
			for (const [at, value] of samples) {
				if (at < start || at > start + TRACE_SECONDS) continue;
				const x = ((at - start) / TRACE_SECONDS) * w;
				const y = h - (value / 100) * h * 0.86 - h * 0.06;
				if (at - previous > 90) {
					c.moveTo(x, y);
					c.lineTo(x + 0.01, y);
				} else c.lineTo(x, y);
				previous = at;
			}
			c.strokeStyle = color;
			c.lineWidth = width * dpr;
			c.lineJoin = c.lineCap = "round";
			c.stroke();
		};
		draw(sys.mem, tok("--blue"), 1.25);
		draw(sys.cpu, tok("--purple"), 1.6);
		draw(sys.net, tok("--teal"), 1);
	}
	$("[data-sys-host]").addEventListener("click", () => {
		if (sys.hosts.length < 2) return;
		sys.host = sys.hosts[(sys.hosts.indexOf(sys.host) + 1) % sys.hosts.length];
		store.set("neon_today_host", sys.host);
		audio.click();
		pollMetrics();
	});
	setInterval(() => Date.now() - sys.last > 10000 && pollMetrics(), 2000);

	// ── Clock and pill values ────────────────────────────────────────
	const pillVals = [0, 1, 2].map((i) => $(`[data-pill-val="${i}"]`));
	function summary() {
		const s = calSummary();
		const t = todoState();
		pillVals[0].textContent = `${s.todays} today`;
		pillVals[1].textContent = `${t.done} of ${t.tot} done`;
		pillVals[2].textContent = sys.snap ? `CPU ${sys.snap.cpu.toFixed(0)}%` : "—";
	}
	function clock() {
		const n = new Date();
		mastheadClock.dateTime = n.toTimeString().slice(0, 8);
		mastheadClock.textContent = mastheadClock.dateTime;
		$("[data-neon-date]").textContent = n.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
		$("[data-s='perf']").textContent = gl ? `${Math.round(sys.fps)} fps · ${sys.ms.toFixed(1)} ms` : renderStatus;
		const d = dayIn(n);
		if (d !== today) {
			today = d;
			renderCal();
		}
		summary();
	}
	setInterval(() => active() && clock(), 1000);

	// ── Windows: project from the fixed core ───────────────────────
	const wins = Object.fromEntries(["win1", "win2", "win3"].map((k) => [k, { el: page.querySelector(`[data-neon-win="${k}"]`), open: true, animation: null }]));
	function syncWins() {
		const stage = document.body.classList.contains("neon-stage");
		for (const [k, w] of Object.entries(wins)) {
			const pressed = String(w.open && (!stage || place.get(w.el)?.l === layer));
			const button = $(`[data-win="${k}"]`);
			if (button.getAttribute("aria-pressed") !== pressed) button.setAttribute("aria-pressed", pressed);
		}
		const all = $("[data-win-all]");
		const action = Object.values(wins).every((w) => w.open) ? "Close all windows" : "Open all windows";
		all.setAttribute("aria-label", action);
		all.title = `${action} (W)`;
	}
	const projections = new WeakMap();
	const projectDuration = Number.parseFloat(tok("--reticle-project-duration"));
	const projectEase = tok("--reticle-project-ease");
	function project(panel, spot, index = 0) {
		projections.get(panel)?.cancel();
		if (reduce.matches) return;
		// Stage windows are born at the reticle: they start small and deep at its
		// centre, then travel out to their place in the wrap.
		const EMERGE = 0.12;
		const born = () => {
			const ox = spot.side ? spot.w * (1 - EMERGE / 2) : (spot.w * EMERGE) / 2;
			const oy = spot.top ? (spot.h * EMERGE) / 2 : spot.h * (1 - EMERGE / 2);
			const x = page.clientWidth / 2 - ox;
			const y = innerHeight / 2 - page.offsetTop - oy;
			return `translate3d(${x}px, ${y}px, ${-Z_STEP * 1.5}px) rotateY(${angle(spot)}deg) rotateX(${pitch(spot)}deg) scale(${EMERGE})`;
		};
		const frames = spot
			? [
				{ transform: born(), opacity: 0 },
				{ opacity: 1, offset: 0.35 },
				{ transform: panel.style.transform, opacity: 1 },
			]
			: [
				{ transform: "translateZ(-320px) scale(0.92)", opacity: 0 },
				{ transform: "none", opacity: 1 },
			];
		projections.set(panel, panel.animate(
			frames,
			spot
				? { duration: projectDuration * 1.8, delay: Math.min(index * 70, 420), fill: "backwards", easing: projectEase }
				: { duration: projectDuration, delay: Math.min(index * 32, 96), fill: "backwards", easing: projectEase },
		));
	}
	function setWin(k, open, silent = false) {
		const w = wins[k];
		if (!w || w.open === open) return;
		w.open = open;
		if (!silent) audio.win(open);
		store.set("neon_today_wins", Object.keys(wins).filter((key) => wins[key].open).join(","));
		syncWins();
		w.animation?.cancel();
		if (open) {
			w.el.classList.remove("is-closed");
			arrange();
			const spot = place.get(w.el);
			if (spot && spot.l !== layer) setLayer(spot.l);
			else project(w.el, spot);
			requestAnimationFrame(drawTrace);
		} else {
			projections.get(w.el)?.cancel();
			const close = () => {
				w.el.classList.add("is-closed");
				arrange();
			};
			if (silent || reduce.matches) close();
			else {
				w.animation = w.el.animate(
					[{ clipPath: "inset(0% 0 0% 0)" }, { clipPath: "inset(49% 0 49% 0)", opacity: 0 }],
					{ duration: 180, easing: "ease-out" },
				);
				w.animation.onfinish = close;
			}
		}
	}
	const toggleAll = () => {
		const anyClosed = Object.values(wins).some((w) => !w.open);
		Object.keys(wins).forEach((k, i) => setWin(k, anyClosed, i > 0));
		if (anyClosed) setLayer(0);
	};
	// A dock button brings an open window's layer forward; on the front layer it closes it.
	$$("[data-win]").forEach((b) =>
		b.addEventListener("click", () => {
			const w = wins[b.dataset.win];
			const spot = place.get(w.el);
			if (w.open && spot && spot.l !== layer) setLayer(spot.l);
			else setWin(b.dataset.win, !w.open);
		}),
	);
	$$("[data-close-win]").forEach((b) => b.addEventListener("click", () => {
		setWin(b.dataset.closeWin, false);
		$(`[data-win="${b.dataset.closeWin}"]`).focus({ preventScroll: true });
	}));
	$("[data-win-all]").addEventListener("click", toggleAll);

	// ── Stage: windows wrap around the core like a headset view ─────
	const PAD = 24;
	const GAP = 16;
	const Z_STEP = 560;
	// Must match `perspective` on body.neon-stage #page-today.active (neon-today.css).
	const PERSPECTIVE = 1300;
	// The stage splits into four quadrants around the reticle. Windows are dealt
	// round-robin so each quadrant holds the same number; bigger screens fit more
	// per quadrant. One master turn and tilt apply to all: every window turns
	// that many degrees toward the core, pivoting on its outer edges, so at 0°
	// the deck is flat with its corners aligned.
	const TURN_DEFAULT = 8;
	const TILT_DEFAULT = 5;
	const MIN_CELL_W = 320;
	const MIN_CELL_H = 200;
	const HEART_R = 90;
	const QUADRANTS = [
		{ side: 0, top: true, name: "Top left" },
		{ side: 1, top: true, name: "Top right" },
		{ side: 0, top: false, name: "Bottom left" },
		{ side: 1, top: false, name: "Bottom right" },
	];
	const angle = (s) => (reduce.matches ? 0 : s.side ? -s.turn : s.turn);
	const pitch = (s) => (reduce.matches ? 0 : s.pitch);
	function stageTransform(s, d, approach = 0) {
		const x = s.x + (reduce.matches ? 0 : d > 0 ? 32 : d < 0 ? -96 : 0);
		const z = (d >= 0 ? -d * Z_STEP + (s.z || 0) : 160) - approach;
		return `translate3d(${x}px, ${s.y}px, ${z}px) rotateY(${angle(s)}deg) rotateX(${pitch(s)}deg)`;
	}
	const nowPanel = page.querySelector(".now-card");
	const frontPanels = [nowPanel, wins.win1.el, wins.win2.el];
	const supportPanels = [
		page.querySelector(".neon-clock-card"),
		wins.win3.el,
		page.querySelector(".neon-overview"),
		...page.querySelectorAll(".neon-lower > .card"),
	].filter(Boolean);
	const panels = [...frontPanels, ...supportPanels];
	panels.forEach((p) => p.classList.add("stage-panel"));
	// Stable ids for the Arrange editor's saved layout (routes/layout.py).
	const fixedIds = new Map([[nowPanel, "now"], [wins.win1.el, "calendar"], [wins.win2.el, "todo"], [wins.win3.el, "system"]]);
	for (const p of panels) {
		const name = p.querySelector("h2, h3, .card-title")?.firstChild?.textContent.trim() || "window";
		p.dataset.stageId = fixedIds.get(p) || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
		p.dataset.stageName = name;
	}
	const applications = new Map(panels.map((p) => [p.dataset.stageId, p]));
	const appIn = (frame) => applications.get(layoutDoc.apps?.[frame]) || applications.get(frame);
	let raised = null;
	const ringState = { slots: [], occupants: [], w: 0, W: 0, heart: 0, maxH: 0 };
	let renderStatus = "3D loading";
	const place = new Map();
	let layer = 0;
	let layers = 1;
	let arranging = false;

	function measureShell() {
		const mast = document.querySelector(".masthead");
		const dock = fixed.querySelector(".neon-dock-bar");
		document.body.style.setProperty("--neon-top", `${mast ? mast.offsetHeight : 0}px`);
		document.body.style.setProperty("--neon-bottom", `${dock ? dock.offsetHeight : 0}px`);
	}
	function clearStage() {
		for (const p of panels) {
			for (const prop of ["width", "height", "maxHeight", "transform", "transformOrigin", "opacity", "zIndex"]) p.style[prop] = "";
			delete p.dataset.depth;
			p.inert = false;
		}
		place.clear();
		stageLinks.removeAttribute("d");
	}
	function arrange() {
		measureShell();
		const stage = stageMQ.matches;
		document.body.classList.toggle("neon-stage", stage);
		if (!stage) {
			clearStage();
			syncDepth();
			return;
		}
		if (!page.classList.contains("active") || arranging) return;
		arranging = true;
		const W = page.clientWidth;
		const maxH = page.clientHeight - 2 * PAD;
		const heart = innerHeight / 2 - page.offsetTop;
		const open = panels.filter((frame) => !appIn(frame.dataset.stageId).classList.contains("is-closed"));
		const R = layoutDoc.ring || {};
		page.style.setProperty("--pane-opacity", (R.opacity ?? 52) / 100);
		page.style.setProperty("--pane-glow", (R.glow ?? 35) / 100);
		page.style.setProperty("--pane-radius", `${R.radius ?? 18}px`);
		page.style.setProperty("--pane-warmth", (R.warmth ?? 16) / 100);
		page.style.setProperty("--pane-frost", `${R.frost ?? 18}px`);
		page.style.setProperty("--pane-lift", `${-(R.lift ?? 2)}px`);
		const turnDeg = R.curve ?? TURN_DEFAULT;
		const tiltDeg = R.pitch ?? TILT_DEFAULT;
		// Frame the orbital silhouette without shrinking either wing below one usable tile.
		const gap = Math.round(Math.min(W - 2 * (PAD + MIN_CELL_W), Math.max(2 * HEART_R + 40, W * (R.clearance ?? 28) / 100)));
		const gapY = Math.min(gap * 0.42, maxH * 0.22, Math.max(0, 2 * (heart - PAD - MIN_CELL_H)));
		// Yaw pulls the outer tile's receding edge toward its neighbour in perspective.
		const gutter = GAP + Math.ceil(W * Math.sin(turnDeg * Math.PI / 180) * MIN_CELL_W / (2 * PERSPECTIVE));
		const saved = layoutDoc.windows || {};
		const free = open.filter((p) => saved[p.dataset.stageId]?.free);
		const dealt = open; // Keep other frames in place when one starts floating.
		let slots, per, qW = 0;
		if ((R.layout ?? "orbit") === "orbit") {
			// One ring of windows around the core. Shrink until neighbours clear one another.
			per = R.slots ?? Math.max(4, Math.min(6, dealt.length));
			const ring = (w, h) => {
				const rx = Math.max(0, W / 2 - PAD - w / 2) * (R.orbitx ?? 96) / 100;
				const ry = Math.max(0, Math.min(heart - PAD, PAD + maxH - heart) - h / 2) * (R.orbity ?? 96) / 100;
				return Array.from({ length: per }, (_, k) => {
					const a = (((R.phase ?? 180 / per) + (k * 360) / per) * Math.PI) / 180;
					const ux = Math.cos(a);
					const uy = Math.sin(a);
					return [W / 2 + rx * ux, Math.max(PAD + h / 2, Math.min(PAD + maxH - h / 2, heart + ry * uy)), ux, uy];
				});
			};
			let w = Math.min(560, W * 0.24) * (R.size ?? 0.9);
			let h = Math.min(maxH * 0.34, w * 0.64);
			let centers = ring(w, h);
			const crowded = () => centers.some(([x, y], k) => {
				const [nx, ny] = centers[(k + 1) % per];
				return Math.abs(x - nx) < w + GAP && Math.abs(y - ny) < h + GAP;
			});
			for (let i = 0; i < 30 && w > 200 && crowded(); i++) {
				w *= 0.95;
				h = Math.max(120, h * 0.95);
				centers = ring(w, h);
			}
			w = Math.floor(w);
			h = Math.floor(h);
			slots = centers.map(([cx, cy, ux, uy], k) => ({ x: cx - w / 2, y: cy - h / 2, w, h, cx, cy, side: ux > 0 ? 1 : 0, top: uy < 0, rank: k, orbit: [ux, uy], label: `Orbit ${k + 1}` }));
		} else {
			// Quadrant rectangles (page coords); the cross between them keeps the core clear.
			qW = (W - 2 * PAD - gap) / 2;
			const quads = QUADRANTS.map((q) => {
				const x0 = q.side ? W - PAD - qW : PAD;
				const y0 = q.top ? PAD : heart + gapY / 2;
				const y1 = q.top ? heart - gapY / 2 : PAD + maxH;
				return { ...q, x0, y0, w: qW, h: Math.max(1, y1 - y0) };
			});
			const fits = (q) => [Math.max(1, Math.floor((q.w + gutter) / (MIN_CELL_W + gutter))), Math.max(1, Math.floor((q.h + GAP) / (MIN_CELL_H + GAP)))];
			const room = Math.min(...quads.map((q) => fits(q)[0] * fits(q)[1]));
			per = Math.max(1, Math.min(Math.ceil(dealt.length / 4), room));
			// Each quadrant becomes a grid of `per` cells, those nearest the core first.
			for (const q of quads) {
				const [colsMax, rowsMax] = fits(q);
				let cols = Math.min(colsMax, Math.max(1, Math.round(Math.sqrt((per * q.w * MIN_CELL_H) / (q.h * MIN_CELL_W)))));
				let rows = Math.ceil(per / cols);
				if (rows > rowsMax) [rows, cols] = [rowsMax, Math.ceil(per / rowsMax)];
				const cw = (q.w - gutter * (cols - 1)) / cols;
				const ch = (q.h - GAP * (rows - 1)) / rows;
				const cells = [];
				for (let r = 0; r < rows; r++)
					for (let c = 0; c < cols; c++) cells.push({ x: q.x0 + c * (cw + gutter), y: q.y0 + r * (ch + GAP), w: cw, h: ch });
				const core = (cell) => Math.hypot(cell.x + cell.w / 2 - W / 2, cell.y + cell.h / 2 - heart);
				q.cells = cells.sort((a, b) => core(a) - core(b)).slice(0, per);
			}
			// Slot k is quadrant k % 4, cell k / 4: dealing in slot order spreads windows evenly.
			slots = Array.from({ length: 4 * per }, (_, k) => {
				const q = quads[k % 4];
				const cell = q.cells[Math.floor(k / 4)];
				return { ...cell, cx: cell.x + cell.w / 2, cy: cell.y + cell.h / 2, side: q.side, top: q.top, rank: Math.floor(k / 4), label: `${q.name} ${Math.floor(k / 4) + 1}` };
			});
		}
		const N = slots.length;
		place.clear();
		// Seats a window in a cell, its core-facing corner on the cell's core-facing
		// corner, turned toward the core unless the saved layout overrides it.
		const settle = (frame, l, c, cell) => {
			const id = frame.dataset.stageId;
			const p = appIn(id);
			p.dataset.frameId = id;
			const o = saved[id] || {};
			const pw = Math.floor(Math.min(o.width ?? cell.w, o.free ? W - 2 * PAD : cell.w));
			const h = Math.floor(Math.min(o.height ?? cell.h, o.free ? maxH : cell.h));
			p.style.width = `${pw}px`;
			p.style.height = p.style.maxHeight = `${h}px`;
			const [ux, uy] = cell.orbit || [];
			const turn = cell.orbit ? Math.abs(ux) * turnDeg : turnDeg;
			const lean = cell.orbit ? uy * tiltDeg : (cell.top ? -1 : 1) * tiltDeg;
			const z = cell.orbit ? -(R.depth ?? 90) * Math.abs(ux) : 0;
			const x = o.free ? Math.max(PAD, Math.min(W - PAD - pw, cell.cx - pw / 2)) : cell.orbit ? cell.cx - pw / 2 : cell.side ? cell.x : cell.x + cell.w - pw;
			const y = o.free ? Math.max(PAD, Math.min(PAD + maxH - h, cell.cy - h / 2)) : cell.orbit ? cell.cy - h / 2 : cell.top ? cell.y + cell.h - h : cell.y;
			place.set(p, { l, c, side: cell.side, top: cell.top, rank: cell.rank, turn, pitch: lean, x, y, z, orbit: !!cell.orbit, w: pw, h });
		};
		// Saved order first, then Now, Calendar, To-do and the supporting windows.
		const layer0 = new Set();
		const placed = new Set();
		(layoutDoc.order || []).slice(0, N).forEach((id, c) => {
			const p = dealt.find((x) => x.dataset.stageId === id);
			if (!p) return;
			layer0.add(c);
			placed.add(p);
			if (!saved[id]?.free) settle(p, 0, c, slots[c]);
		});
		let l = 0;
		let used = layer0;
		for (const p of dealt) {
			if (placed.has(p)) continue;
			if (used.size >= N) {
				l++;
				used = new Set();
			}
			const c = [...Array(N).keys()].find((i) => !used.has(i));
			used.add(c);
			if (!saved[p.dataset.stageId]?.free) settle(p, l, c, slots[c]);
		}
		// Freely placed windows stay on the front layer wherever they were dropped.
		for (const p of free) {
			const [fx, fy] = saved[p.dataset.stageId].free;
			const cw = Math.min(slots[0]?.w ?? qW, W / 3);
			const ch = Math.min(maxH * 0.5, slots[0]?.h ?? maxH * 0.5);
			const cx = W / 2 + (fx * W) / 2;
			const cy = heart + (fy * maxH) / 2;
			settle(p, 0, N + free.indexOf(p), { cx, cy, w: cw, h: ch, side: fx > 0 ? 1 : 0, top: fy < 0, rank: 0 });
		}
		Object.assign(ringState, {
			slots,
			w: Math.round(slots[0]?.w ?? qW),
			gap,
			per,
			W,
			heart,
			maxH,
			occupants: slots.map((_, c) => [...place].find(([, s]) => s.l === 0 && s.c === c)?.[0].dataset.frameId || ""),
		});
		layers = l + 1;
		layer = Math.min(layer, layers - 1);
		paintDepth();
		arranging = false;
	}
	function paintDepth() {
		const W = page.clientWidth;
		const cx = W / 2;
		const cy = innerHeight / 2;
		const top = page.offsetTop;
		let links = "";
		for (const [p, s] of place) {
			const d = s.l - layer;
			const back = d === 1;
			// Each panel drifts on its own phase so the deck never bobs in unison.
			p.style.setProperty("--float-delay", `${(-(s.l * 2 + s.c) * 1.9 - s.y / 300).toFixed(2)}s`);
			p.style.setProperty("--core-side", s.side ? "0%" : "100%");
			p.style.setProperty("--core-height", s.top ? "100%" : "0%");
			p.style.transformOrigin = s.orbit ? "50% 50%" : `${s.side ? 100 : 0}% ${s.top ? 0 : 100}%`;
			p.style.transform = stageTransform(s, d);
			p.style.opacity = d === 0 ? "1" : back ? "0.22" : "0";
			p.style.zIndex = String(d === 0 ? (p === raised ? 80 : 50 - s.rank) : back ? 20 : 0);
			p.dataset.depth = d === 0 ? "front" : back ? "back" : "past";
			p.inert = d !== 0;
			if (d === 0) {
				// A straight spoke from the core to the window's nearest edge.
				const hy = cy - top;
				const dx = p.classList.contains("is-held") && !drag?.resize ? drag?.dx || 0 : 0;
				const dy = p.classList.contains("is-held") && !drag?.resize ? drag?.dy || 0 : 0;
				const px = Math.max(s.x + dx, Math.min(s.x + dx + s.w, cx));
				const py = Math.max(s.y + dy, Math.min(s.y + dy + s.h, hy));
				const len = Math.hypot(px - cx, py - hy) || 1;
				links += `M${cx + ((px - cx) / len) * 44} ${cy + ((py - hy) / len) * 44} L${px} ${py + top}`;
			}
		}
		stageLinks.setAttribute("d", links);
		syncDepth();
	}
	function syncDepth() {
		const stage = document.body.classList.contains("neon-stage");
		$("[data-depth-group]").hidden = !stage || layers < 2;
		$("[data-arrange-dock]").hidden = !stage;
		if (!stage && document.body.classList.contains("neon-arrange")) {
			document.body.classList.remove("neon-arrange");
			$("[data-arrange-panel]").hidden = true;
			$("[data-arrange]").setAttribute("aria-pressed", "false");
		}
		syncWins();
		if (!stage) return;
		const names = Array.from({ length: layers }, () => []);
		for (const [panel, spot] of place) {
			if (spot.l > 0 || supportPanels.includes(panel)) names[spot.l].push(panel.querySelector("h2, h3, .card-title").firstChild.textContent.trim());
		}
		names[0].unshift("Plan");
		const label = $("[data-z-label]");
		const text = `${names[layer].join(" · ")} (${layer + 1}/${layers})`;
		if (label.textContent !== text) label.textContent = text;
		label.title = text;
		for (const step of [-1, 1]) {
			const button = $(`[data-z="${step}"]`);
			const destination = names[layer + step];
			button.disabled = !destination;
			const action = destination ? `Show ${destination.join(", ")}` : step < 0 ? "No nearer layer" : "No deeper layer";
			button.setAttribute("aria-label", action);
			button.title = `${action} (${step < 0 ? "[" : "]"})`;
		}
	}
	function setLayer(l) {
		const next = Math.max(0, Math.min(layers - 1, l));
		if (next === layer) return;
		const dir = Math.sign(next - layer);
		layer = next;
		audio.click();
		paintDepth();
		let i = 0;
		for (const [p, spot] of place) {
			if (spot.l === layer) project(p, spot, i++);
			else projections.get(p)?.cancel();
		}
		window.dispatchEvent(new CustomEvent("layerchange", { detail: { dir, depth: true } }));
	}
	$$("[data-z]").forEach((b) => b.addEventListener("click", () => setLayer(layer + Number(b.dataset.z))));
	page.addEventListener("click", (event) => {
		const link = event.target.closest("a[data-focus]");
		if (!link) return;
		const target = document.getElementById(link.dataset.focus);
		const spot = place.get(target?.closest(".stage-panel"));
		if (spot) setLayer(spot.l);
	}, { capture: true });
	let arrangeQueued = false;
	const queueArrange = () => {
		if (arrangeQueued) return;
		arrangeQueued = true;
		requestAnimationFrame(() => {
			arrangeQueued = false;
			arrange();
		});
	};
	const ro = new ResizeObserver(queueArrange);
	panels.forEach((p) => ro.observe(p));
	ro.observe(page);
	ro.observe(document.querySelector(".masthead"));
	stageMQ.addEventListener("change", queueArrange);
	window.addEventListener("resize", queueArrange);

	const savedWins = store.get("neon_today_wins", null);
	if (savedWins !== null) for (const k of Object.keys(wins)) if (!savedWins.split(",").includes(k)) setWin(k, false, true);

	// ── Reticle intensity ──────────────────────────────────────────
	const calmButton = $("[data-calm]");
	let mode = store.get("neon_today_mode", "command") === "calm" ? "calm" : "command";
	calmButton.setAttribute("aria-pressed", String(mode === "calm"));
	document.body.classList.toggle("neon-calm", mode === "calm");
	function setMode(next) {
		mode = next;
		calmButton.setAttribute("aria-pressed", String(mode === "calm"));
		document.body.classList.toggle("neon-calm", mode === "calm");
		store.set("neon_today_mode", mode);
		gl?.mode(PRESETS[mode]);
	}
	calmButton.addEventListener("click", () => {
		audio.click();
		setMode(mode === "calm" ? "command" : "calm");
	});

	// ── Graph, sound, reset, keyboard ───────────────────────────────
	let graph = store.get("neon_today_graph", "1") === "1";
	const syncGraph = () => {
		$("[data-graph]").setAttribute("aria-pressed", String(graph));
		gl?.graph(graph && page.classList.contains("active"));
	};
	$("[data-graph]").addEventListener("click", () => {
		graph = !graph;
		store.set("neon_today_graph", graph ? "1" : "0");
		audio.click();
		syncGraph();
	});
	syncGraph();
	$("[data-mute]").addEventListener("click", () => audio.toggle());
	function reset() {
		audio.click();
		setMode("command");
		for (const k of Object.keys(wins)) setWin(k, true, true);
		setLayer(0);
		gl?.reset();
	}
	$("[data-reset]").addEventListener("click", reset);
	document.addEventListener("keydown", (e) => {
		if (!active() || e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, textarea, select, [contenteditable], dialog")) return;
		const k = e.key.toLowerCase();
		if (k === "1") calmButton.click();
		else if (k === "w") toggleAll();
		else if (k === "g") $("[data-graph]").click();
		else if (k === "m") audio.toggle();
		else if (k === "r") reset();
		else if (k === "]" && document.body.classList.contains("neon-stage")) setLayer(layer + 1);
		else if (k === "[" && document.body.classList.contains("neon-stage")) setLayer(layer - 1);
		else return;
		e.preventDefault();
	});

	reduce.addEventListener("change", queueArrange);

	// ── Arrange editor ───────────────────────────────────────────────
	// Frame geometry and live app assignments save independently.
	const arrangeBtn = $("[data-arrange]");
	const arrangePanel = $("[data-arrange-panel]");
	const arrangeForm = $("[data-arrange-form]");
	const arrangeStatus = $("[data-arrange-status]");
	const UNITS = { curve: "°", pitch: "°", clearance: "%", lift: "px", slots: "", orbitx: "%", orbity: "%", phase: "°", depth: "px", size: "%", opacity: "%", frost: "px", glow: "%", radius: "px", warmth: "%", wwidth: "px", wheight: "px" };
	let picked = "";
	let saveTimer = 0;
	let drag = null;
	const inArrange = () => document.body.classList.contains("neon-arrange");
	// Rebuilds a <select> from [value, label, disabled?] rows only when they change.
	const fillSelect = (sel, rows) => {
		const key = JSON.stringify(rows);
		if (sel.dataset.rows === key) return;
		sel.dataset.rows = key;
		sel.replaceChildren(...rows.map(([value, label, off]) => Object.assign(document.createElement("option"), { value, textContent: label, disabled: !!off })));
	};
	const byId = appIn;
	const winLayout = (id) => ((layoutDoc.windows ||= {})[id] ||= {});
	const clampShare = (n) => Math.round(Math.max(-1.2, Math.min(1.2, n)) * 1000) / 1000;
	const freeAt = (cx, cy) => [
		clampShare((cx - ringState.W / 2) / (ringState.W / 2)),
		clampShare((cy - ringState.heart) / (ringState.maxH / 2)),
	];
	function saveSoon() {
		arrangeStatus.textContent = "Saving…";
		clearTimeout(saveTimer);
		saveTimer = setTimeout(async () => {
			for (const [id, o] of Object.entries(layoutDoc.windows || {})) if (!Object.keys(o).length) delete layoutDoc.windows[id];
			try {
				const r = await fetch("/api/today/layout", {
					method: "PUT",
					headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
					body: JSON.stringify(layoutDoc),
				});
				if (!r.ok) throw new Error(r.status === 422 ? "a value is out of range" : `the server answered ${r.status}`);
				arrangeStatus.textContent = "Saved";
			} catch (err) {
				arrangeStatus.textContent = `Not saved: ${err.message}. Change any value to retry.`;
			}
		}, 500);
	}
	// Put window `id` into ring slot `value` (swapping with its occupant) or free it where it stands.
	function placeIn(id, value) {
		const o = winLayout(id);
		if (value === "free") {
			const s = place.get(byId(id));
			o.free = freeAt(s.x + s.w / 2, s.y + s.h / 2);
			return;
		}
		const c = Number(value);
		const occ = ringState.occupants.slice();
		const from = occ.indexOf(id);
		if (from >= 0) occ[from] = occ[c];
		occ[c] = id;
		delete o.free;
		layoutDoc.order = occ;
	}
	function syncForm() {
		if (!inArrange()) return;
		const R = layoutDoc.ring || {};
		const f = arrangeForm.elements;
		f.curve.value = R.curve ?? TURN_DEFAULT;
		f.pitch.value = R.pitch ?? TILT_DEFAULT;
		f.layout.value = R.layout ?? "orbit";
		f.clearance.value = R.clearance ?? 28;
		f.lift.value = R.lift ?? 2;
		f.slots.value = R.slots ?? Math.max(4, Math.min(8, ringState.slots.length));
		f.orbitx.value = R.orbitx ?? 96;
		f.orbity.value = R.orbity ?? 96;
		f.phase.value = R.phase ?? Math.round(180 / Number(f.slots.value));
		f.depth.value = R.depth ?? 90;
		f.size.value = Math.round((R.size ?? 0.9) * 100);
		f.opacity.value = R.opacity ?? 52;
		f.frost.value = R.frost ?? 18;
		f.glow.value = R.glow ?? 35;
		f.radius.value = R.radius ?? 18;
		f.warmth.value = R.warmth ?? 16;
		const orbit = f.layout.value === "orbit";
		for (const el of arrangePanel.querySelectorAll("[data-orbit-only]")) el.hidden = !orbit;
		for (const el of arrangePanel.querySelectorAll("[data-quadrant-only]")) el.hidden = orbit;
		const onStage = [...place.keys()];
		if (!onStage.some((p) => p.dataset.frameId === picked)) picked = onStage[0]?.dataset.frameId || "";
		fillSelect(f.pick, onStage.map((q) => [q.dataset.frameId, q.dataset.stageName]));
		f.pick.value = picked;
		const p = byId(picked);
		fillSelect(f.app, onStage.map((q) => [q.dataset.stageId, q.dataset.stageName]));
		f.app.value = p?.dataset.stageId || "";
		const s = place.get(p);
		const free = layoutDoc.windows?.[picked]?.free;
		const nameOf = (id) => byId(id)?.dataset.stageName || id;
		fillSelect(f.slot, [
			...ringState.slots.map((slot, c) => {
				const who = ringState.occupants[c];
				return [String(c), `${slot.label}${who && who !== picked ? `, swap with ${nameOf(who)}` : ""}`];
			}),
			["free", "Free, where it is"],
			...(s && s.l > 0 && !free ? [["deeper", `Layer ${s.l + 1}`, true]] : []),
		]);
		f.slot.value = free ? "free" : s?.l === 0 ? String(s.c) : "deeper";
		if (s) {
			f.wwidth.value = Math.round(s.w);
			f.wheight.value = Math.round(s.h);
		}
		for (const out of arrangePanel.querySelectorAll("output[data-for]")) out.value = `${f[out.dataset.for].value}${UNITS[out.dataset.for]}`;
		for (const q of panels) q.classList.toggle("is-picked", q === p);
	}
	function relayout() {
		arrange();
		syncForm();
	}
	function setArrange(on) {
		if (on && !document.body.classList.contains("neon-stage")) return;
		document.body.classList.toggle("neon-arrange", on);
		arrangeBtn.setAttribute("aria-pressed", String(on));
		arrangePanel.hidden = !on;
		if (!on) for (const q of panels) q.classList.remove("is-picked");
		relayout();
		if (on) arrangeForm.elements.curve.focus();
		else arrangeBtn.focus();
	}
	arrangeBtn.addEventListener("click", () => setArrange(!inArrange()));
	stageMQ.addEventListener("change", () => {
		if (!stageMQ.matches && inArrange()) setArrange(false);
	});
	for (const b of arrangePanel.querySelectorAll("[data-arrange-close]")) b.addEventListener("click", () => setArrange(false));
	// The panel can sit on either side so it never hides the window being arranged.
	$("[data-arrange-side]").addEventListener("click", (e) => {
		const left = arrangePanel.classList.toggle("is-left");
		e.currentTarget.setAttribute("aria-label", `Move this panel to the ${left ? "right" : "left"} side`);
	});
	document.addEventListener("keydown", (e) => {
		if (e.key === "Escape" && inArrange() && !document.querySelector("dialog[open]")) setArrange(false);
	});
	arrangeForm.addEventListener("input", (e) => {
		const t = e.target;
		const v = Number(t.value);
		const R = (layoutDoc.ring ||= {});
		if (t.name === "pick") {
			picked = t.value;
			const s = place.get(byId(picked));
			if (s && s.l !== layer) setLayer(s.l);
			syncForm();
			return;
		}
		if (t.name === "layout") {
			R.layout = t.value;
			delete layoutDoc.order;
			layer = 0;
		} else if (t.name === "size") R.size = v / 100;
		else if (["curve", "pitch", "clearance", "lift", "slots", "orbitx", "orbity", "phase", "depth", "opacity", "frost", "glow", "radius", "warmth"].includes(t.name)) R[t.name] = v;
		else if (t.name === "app") {
			const other = applications.get(t.value);
			if (!other || other.dataset.frameId === picked) return;
			const apps = (layoutDoc.apps ||= {});
			apps[other.dataset.frameId] = appIn(picked).dataset.stageId;
			apps[picked] = t.value;
			raised = other;
		}
		else if (t.name === "slot") placeIn(picked, t.value);
		else if (t.name === "wwidth" || t.name === "wheight") {
			const s = place.get(byId(picked));
			if (!s) return;
			const geometry = winLayout(picked);
			const width = t.name === "wwidth" ? v : Math.max(280, Math.min(900, s.w));
			const height = t.name === "wheight" ? v : Math.max(120, Math.min(1600, s.h));
			Object.assign(geometry, { width, height, free: freeAt(s.x + width / 2, s.y + height / 2) });
		}
		relayout();
		saveSoon();
	});
	$("[data-arrange-tile]").addEventListener("click", () => {
		delete layoutDoc.windows;
		delete layoutDoc.order;
		layer = 0;
		relayout();
		saveSoon();
	});
	$("[data-arrange-reset-window]").addEventListener("click", () => {
		if (layoutDoc.windows) delete layoutDoc.windows[picked];
		relayout();
		saveSoon();
	});
	$("[data-arrange-reset-all]").addEventListener("click", async () => {
		clearTimeout(saveTimer);
		try {
			const r = await fetch("/api/today/layout", { method: "DELETE", headers: { "X-Requested-With": "XMLHttpRequest" } });
			if (!r.ok) throw new Error(`the server answered ${r.status}`);
			layoutDoc = {};
			relayout();
			arrangeStatus.textContent = "Default layout restored";
		} catch (err) {
			arrangeStatus.textContent = `Not reset: ${err.message}.`;
		}
	});
	// [-1|1, -1|1] when the pointer is on a frame corner, in the frame's own coordinates.
	// Fingers and pens get a 48px target; a mouse keeps the tighter 30px corner.
	const cornerAt = (p, e) => {
		const hit = Math.min(e.pointerType === "mouse" ? 30 : 48, p.clientWidth / 3, p.clientHeight / 3);
		const x = e.offsetX < hit ? -1 : e.offsetX > p.clientWidth - hit ? 1 : 0;
		const y = e.offsetY < hit ? -1 : e.offsetY > p.clientHeight - hit ? 1 : 0;
		return x && y ? [x, y] : null;
	};
	const spread = (pts) => {
		const [a, b] = [...pts.values()];
		return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
	};
	page.addEventListener("pointerdown", (e) => {
		const p = e.button === 0 && e.target.closest(".stage-panel[data-depth='front']");
		if (!p) return;
		raised = p;
		paintDepth();
		if (!inArrange()) return;
		// A second finger on the held window turns the move into a pinch resize.
		if (drag) {
			if (drag.p !== p || drag.pinch || drag.pts.has(e.pointerId)) return;
			e.preventDefault();
			drag.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
			drag.pinch = spread(drag.pts);
			drag.resize = null;
			p.style.translate = "";
			p.setPointerCapture(e.pointerId);
			return;
		}
		e.preventDefault();
		picked = p.dataset.frameId;
		p.classList.add("is-held");
		syncForm();
		const resize = cornerAt(p, e);
		drag = { p, resize, start: place.get(p), before: layoutDoc.windows?.[picked], id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, pts: new Map([[e.pointerId, { x: e.clientX, y: e.clientY }]]) };
		p.setPointerCapture(e.pointerId);
	});
	page.addEventListener("pointermove", (e) => {
		if (!drag) {
			const p = inArrange() && e.target.closest(".stage-panel[data-depth='front']");
			const c = p && cornerAt(p, e);
			if (p) p.style.cursor = c ? (c[0] === c[1] ? "nwse-resize" : "nesw-resize") : "";
			return;
		}
		if (!drag.pts.has(e.pointerId)) return;
		drag.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
		if (drag.pinch) {
			// Scale around the fingers' midpoint; the window follows the midpoint too.
			const now = spread(drag.pts);
			const k = now.d / drag.pinch.d;
			const { x, y, w, h } = drag.start;
			const width = Math.floor(Math.max(280, Math.min(900, ringState.W - 2 * PAD, w * k)));
			const height = Math.floor(Math.max(120, Math.min(1600, ringState.maxH, h * k)));
			(layoutDoc.windows ||= {})[drag.p.dataset.frameId] = { ...drag.before, width, height, free: freeAt(x + w / 2 + now.x - drag.pinch.x, y + h / 2 + now.y - drag.pinch.y) };
			drag.moved = true;
			relayout();
			return;
		}
		if (e.pointerId !== drag.id) return;
		drag.dx = e.clientX - drag.x;
		drag.dy = e.clientY - drag.y;
		if (drag.resize) {
			// The opposite corner stays fixed while the held corner follows the pointer.
			const [sx, sy] = drag.resize;
			const { x, y, w, h } = drag.start;
			const width = Math.floor(Math.max(280, Math.min(900, w + sx * drag.dx, sx > 0 ? ringState.W - PAD - x : x + w - PAD)));
			const height = Math.floor(Math.max(120, Math.min(1600, h + sy * drag.dy, sy > 0 ? PAD + ringState.maxH - y : y + h - PAD)));
			const left = sx > 0 ? x : x + w - width;
			const top = sy > 0 ? y : y + h - height;
			(layoutDoc.windows ||= {})[drag.p.dataset.frameId] = { ...drag.before, width, height, free: freeAt(left + width / 2, top + height / 2) };
			relayout();
			return;
		}
		drag.p.style.translate = `${drag.dx}px ${drag.dy}px`;
		paintDepth();
	});
	const endDrag = (e, drop) => {
		if (!drag?.pts.has(e.pointerId)) return;
		const { p, dx, dy, resize, before, pinch, moved } = drag;
		drag = null;
		p.style.translate = "";
		p.classList.remove("is-held");
		paintDepth();
		if (resize || pinch) {
			if (!drop) {
				if (before) layoutDoc.windows[p.dataset.frameId] = before;
				else if (layoutDoc.windows) delete layoutDoc.windows[p.dataset.frameId];
			}
			relayout();
			if (drop && (dx || dy || moved)) saveSoon();
			return;
		}
		if (!drop || Math.hypot(dx, dy) < 6) return;
		const s = place.get(p);
		const cx = s.x + s.w / 2 + dx;
		const cy = s.y + s.h / 2 + dy;
		const geometry = winLayout(p.dataset.frameId);
		geometry.free = freeAt(cx, cy);
		geometry.width = Math.min(900, Math.max(280, Math.round(s.w)));
		geometry.height = Math.min(1600, Math.max(120, Math.round(s.h)));
		raised = p;
		relayout();
		saveSoon();
	};
	page.addEventListener("pointerup", (e) => endDrag(e, true));
	page.addEventListener("pointercancel", (e) => endDrag(e, false));

	// ── First paint ──────────────────────────────────────────────────
	clock();
	renderTodo();
	document.addEventListener("calendar:agenda", (e) => agendaFrom(e.detail));
	if (window.dashboardCalendar?.snapshot) agendaFrom(window.dashboardCalendar.snapshot);
	else renderCal();
	arrange();
	fetch("/api/today/layout", { cache: "no-store" })
		.then((r) => (r.ok ? r.json() : null))
		.then((j) => {
			if (j?.layout && Object.keys(j.layout).length) {
				layoutDoc = j.layout;
				arrange();
			}
		})
		.catch(() => {}); // no saved layout: the default ring stands
	// First arrival: the front layer walks in from the depth of the reticle.
	if (document.body.classList.contains("neon-stage")) {
		let i = 0;
		for (const [p, s] of place) if (s.l === layer) project(p, s, i++);
	}
	requestAnimationFrame(() => document.body.classList.add("neon-settled"));
	pollMetrics();

	// The static core and panels paint before the optional WebGL scene. Other
	// tabs need no WebGL context: reticle.css paints their ground in CSS, so the
	// scene is created on arrival at Today and released when it is left.
	let sceneLoad = null;
	function ensureScene() {
		if (gl || sceneLoad) return;
		sceneLoad = scene()
			.then((s) => {
				gl = s;
				gl.mode(PRESETS[mode]);
				syncGraph();
				renderTodo();
				// The tab may have changed while the scene was building.
				if (!page.classList.contains("active")) releaseScene();
			})
			.catch((err) => {
				renderStatus = "Static reticle";
				console.warn("neon-today: 3D layer unavailable", err);
			})
			.finally(() => {
				sceneLoad = null;
			});
	}
	function releaseScene() {
		if (!gl) return;
		gl.park();
		gl = null;
	}
	if (page.classList.contains("active")) ensureScene();
	new MutationObserver(() => {
		const onToday = page.classList.contains("active");
		if (onToday) ensureScene();
		else {
			releaseScene();
			stageLinks.removeAttribute("d");
			if ($("#todayScene").matches(":popover-open")) $("#todayScene").hidePopover();
		}
		syncGraph();
		queueArrange();
		gl?.wake();
		if (onToday && Date.now() - sys.last > 10000) pollMetrics();
	}).observe(page, { attributes: true, attributeFilter: ["class"] });
	document.addEventListener("visibilitychange", () => gl?.wake());
	// The pulse belongs to Today's ground; other tabs have no scene to pulse.
	window.addEventListener("layerchange", () => {
		if (!reduce.matches && page.classList.contains("active")) gl?.pulse();
	});

	async function scene() {
		const [THREE, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
			import("three"),
			import("three/addons/postprocessing/EffectComposer.js"),
			import("three/addons/postprocessing/RenderPass.js"),
			import("three/addons/postprocessing/UnrealBloomPass.js"),
			import("three/addons/postprocessing/OutputPass.js"),
		]);
		const host = document.querySelector("[data-neon-canvas]");
		const size = () => [Math.max(1, host.clientWidth), Math.max(1, host.clientHeight)];
		let [W, H] = size();

		// Colours come from the site tokens: blue structure, ember signal.
		const struct = new THREE.Color(tok("--blue") || "#6aa9ff");
		const sig = new THREE.Color(tok("--ember") || "#ff7a1a");

		// TypeGPU polar glow under the WebGL meshes; GLSL plane is the fallback.
		let atmo = null;
		try {
			const mod = await import("/static/tgpu-atmosphere.js?v=atmo-1");
			atmo = await mod.createAtmosphere(host, {
				struct: [struct.r, struct.g, struct.b],
				sig: [sig.r, sig.g, sig.b],
			});
		} catch (err) {
			console.warn("neon-today: TypeGPU atmosphere unavailable", err);
		}

		const renderer = new THREE.WebGLRenderer({
			antialias: false,
			powerPreference: "high-performance",
			alpha: !!atmo,
		});
		renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
		renderer.setSize(W, H);
		renderer.toneMapping = THREE.ACESFilmicToneMapping;
		if (atmo) renderer.setClearColor(0x000000, 0);
		const scn = new THREE.Scene();
		const cam = new THREE.PerspectiveCamera(42, W / H, 0.1, 50);
		cam.position.set(0, 0, 6.2);
		const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }));
		composer.setPixelRatio(renderer.getPixelRatio());
		const rp = new RenderPass(scn, cam);
		rp.clearColor = new THREE.Color(0);
		rp.clearAlpha = atmo ? 0 : 1;
		const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.42, 0.36, 1.05);
		composer.addPass(rp);
		composer.addPass(bloom);
		composer.addPass(new OutputPass());

		const rig3 = new THREE.Group();
		scn.add(rig3);
		const add = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false };
		// Shared polar state: TypeGPU write() or GLSL ShaderMaterial uniforms.
		const polarState = { t: 0, spd: 0.95, cmd: 0.45, gain: 1.45, burst: 0 };
		let polarMat = null;
		if (!atmo) {
			polarMat = new THREE.ShaderMaterial({
				...add,
				uniforms: { uT: { value: 0 }, uSpd: { value: 0.95 }, uCmd: { value: 0.45 }, uGain: { value: 1.45 }, uStruct: { value: struct }, uSig: { value: sig }, uBurst: { value: 0 } },
				vertexShader: "varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
				fragmentShader: `uniform float uT,uSpd,uCmd,uGain,uBurst; uniform vec3 uStruct,uSig; varying vec2 vUv;
					void main(){
						float r=length(vUv); if(r>1.) discard;
						float halo=exp(-6.*r);
						float wave=fract(uT*uSpd*.21);
						float ripple=exp(-90.*abs(r-wave))*(1.-wave)*uCmd;
						float burst=exp(-40.*abs(r-(1.-uBurst)))*uBurst;
						float flare=exp(-abs(vUv.y)*115.-abs(vUv.x)*5.);
						vec3 col=uSig*(halo*.82+flare*.62+ripple*.15+burst*.48)*uGain;
						gl_FragColor=vec4((col+uStruct*halo*.08)*(1.-smoothstep(.76,1.,r)),1.);
					}`,
			});
			const polar = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 4.3), polarMat);
			polar.position.z = -0.35;
			rig3.add(polar);
		}

		// Each orbit has a bevel, a recessed inner wall and a narrow luminous seam.
		// Different inclinations make the near limb cross in front of the heart.
		const alloy = new THREE.MeshStandardMaterial({ color: 0x7392ad, metalness: 0.58, roughness: 0.31 });
		const blueSeam = new THREE.MeshBasicMaterial({ color: struct.clone().multiplyScalar(0.84) });
		const emberSeam = new THREE.MeshBasicMaterial({ color: sig.clone().multiplyScalar(1.25) });
		function orbitBand(radius, width, depth, pitch, roll, z, seam) {
			const inner = radius - width;
			const bevel = Math.min(width * 0.23, depth * 0.32);
			const half = depth * 0.5;
			const profile = [[inner + bevel, -half], [radius - bevel, -half], [radius, bevel - half],
				[radius, half - bevel], [radius - bevel, half], [inner + bevel, half],
				[inner, half - bevel], [inner, bevel - half], [inner + bevel, -half]];
			const body = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 160);
			body.rotateX(Math.PI / 2);
			const ring = new THREE.Mesh(body, alloy);
			const thread = new THREE.Mesh(new THREE.TorusGeometry(radius - bevel * 1.8, bevel * 0.42, 8, 160), seam);
			thread.position.z = half;
			ring.add(thread);
			ring.rotation.order = "ZXY";
			ring.rotation.set(pitch, 0, roll);
			ring.position.z = z;
			rig3.add(ring);
			return ring;
		}
		orbitBand(2.12, 0.046, 0.065, 0.71, -0.44, -0.52, blueSeam);
		const middleOrbit = orbitBand(1.53, 0.066, 0.09, -0.98, 0.28, -0.13, blueSeam);
		const nearOrbit = orbitBand(0.83, 0.049, 0.074, 1.29, 0.42, 0.035, emberSeam);
		const coreLight = new THREE.PointLight(0xffa257, 6, 6);
		rig3.add(coreLight);

		const tc = new THREE.Color();
		const dum = new THREE.Object3D();
		const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.011, 0.044, 0.018), new THREE.MeshStandardMaterial({ roughness: 0.38 }), 72);
		for (let i = 0; i < 72; i++) {
			const a = (i / 72) * Math.PI * 2;
			const maj = i % 6 === 0;
			const rad = 1.56;
			dum.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0);
			dum.rotation.z = a - Math.PI / 2;
			dum.scale.set(maj ? 1.5 : 1, maj ? 1.85 : 1, 1);
			dum.updateMatrix();
			ticks.setMatrixAt(i, dum.matrix);
			ticks.setColorAt(i, tc.copy(struct));
		}
		middleOrbit.add(ticks);
		const paintTicks = () => {
			for (let i = 0; i < 72; i++) ticks.setColorAt(i, i % 6 === 0 ? tc.copy(sig).multiplyScalar(0.72) : tc.copy(struct).multiplyScalar(0.36));
			ticks.instanceColor.needsUpdate = true;
		};

		const brackets = new THREE.Group();
		brackets.position.z = 0.28;
		const brkMat = new THREE.MeshStandardMaterial({ color: sig, emissive: sig, emissiveIntensity: 0.28, metalness: 0.45, roughness: 0.35 });
		const arc = new THREE.TorusGeometry(0.98, 0.018, 12, 48, 0.88);
		const anchors = [0, 1, 2].map((i) => {
			const off = (i * Math.PI * 2) / 3;
			const rail = new THREE.Mesh(arc, brkMat);
			rail.rotation.z = off - 0.44;
			brackets.add(rail);
			const a = new THREE.Object3D();
			a.position.set(Math.cos(off) * 0.99, Math.sin(off) * 0.99, 0);
			brackets.add(a);
			return a;
		});
		nearOrbit.add(brackets);

		// Heart: a lit, high-poly core the windows emerge from. Folded like a
		// brain, its circuitry glows ember and beats; slower in Calm.
		const heart = (() => {
			// Detail from projected size: ~84k triangles on large stages, ~21k in small canvases.
			const big = Math.min(W, H) >= 700;
			const geo = new THREE.IcosahedronGeometry(0.3, big ? 64 : 32);
			const pos = geo.attributes.position;
			const n = new THREE.Vector3();
			const folds = [
				[0.9, 0.3, 0.2, 21, 0.0],
				[-0.2, 0.95, 0.25, 17, 1.7],
				[0.35, -0.3, 0.9, 25, 3.1],
				[-0.6, -0.5, 0.6, 13, 4.4],
			].map(([x, y, z, f, p]) => ({ k: new THREE.Vector3(x, y, z).normalize(), f, p }));
			for (let i = 0; i < pos.count; i++) {
				n.fromBufferAttribute(pos, i).normalize();
				let ridge = 0;
				for (const { k, f, p } of folds) ridge += Math.sin(n.dot(k) * f + p + Math.sin(n.x * 7 + n.y * 5) * 0.9);
				// Ridges (gyri) rise, grooves (sulci) sink; |sin| keeps the grooves sharp.
				const r = 0.3 * (1 + 0.09 * (Math.abs(ridge) / folds.length - 0.35));
				pos.setXYZ(i, n.x * r, n.y * r, n.z * r);
			}
			geo.computeVertexNormals();

			// Circuitry texture, sized from the core's projected circumference.
			const tw = H >= 1200 ? 2048 : 1024;
			const cv = Object.assign(document.createElement("canvas"), { width: tw, height: tw / 2 });
			const g = cv.getContext("2d");
			g.fillStyle = "#aaa";
			g.fillRect(0, 0, cv.width, cv.height);
			let seed = 7;
			const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
			const cell = tw / 128;
			g.strokeStyle = "#fff";
			g.fillStyle = "#fff";
			g.lineCap = "round";
			for (let k = 0; k < 190; k++) {
				let x = Math.floor(rnd() * 128) * cell;
				let y = Math.floor((0.12 + rnd() * 0.76) * 64) * cell;
				g.lineWidth = cell * (rnd() < 0.2 ? 0.34 : 0.18);
				g.globalAlpha = 0.45 + rnd() * 0.55;
				g.beginPath();
				g.moveTo(x, y);
				for (let s = 0, steps = 3 + Math.floor(rnd() * 7); s < steps; s++) {
					const d = Math.floor(rnd() * 4);
					x += (d === 0 ? 1 : d === 1 ? -1 : 0) * cell * (2 + Math.floor(rnd() * 5));
					y += (d === 2 ? 1 : d === 3 ? -1 : 0) * cell * (1 + Math.floor(rnd() * 3));
					g.lineTo(x, y);
				}
				g.stroke();
				g.beginPath();
				g.arc(x, y, cell * 0.42, 0, Math.PI * 2);
				g.fill();
			}
			const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
			const glow = new THREE.CanvasTexture(cv);
			glow.colorSpace = THREE.SRGBColorSpace;
			const relief = new THREE.CanvasTexture(cv);
			for (const t of [glow, relief]) {
				t.anisotropy = aniso;
				t.wrapS = THREE.RepeatWrapping;
			}
			const mat = new THREE.MeshPhysicalMaterial({
				color: 0xca723a,
				metalness: 0.55,
				roughness: 0.36,
				clearcoat: 0.6,
				clearcoatRoughness: 0.22,
				emissive: 0xffae66,
				emissiveMap: glow,
				emissiveIntensity: 2.4,
				bumpMap: relief,
				bumpScale: 0.038,
			});
			const mesh = new THREE.Mesh(geo, mat);
			rig3.add(mesh);

			scn.add(new THREE.HemisphereLight(struct, 0x05070d, 0.9));
			const key = new THREE.DirectionalLight(0xfff1e0, 3.2);
			key.position.set(2.5, 3, 4);
			const rim = new THREE.DirectionalLight(struct, 1.6);
			rim.position.set(-3, -1.2, -2.5);
			scn.add(key, rim);
			return { mesh, mat };
		})();
		// Two-beat pulse (lub-dub) over one period; 0 at rest, 1 at the first peak.
		const beat = (ph) => Math.exp(-((ph - 0.08) ** 2) / 0.0016) + 0.6 * Math.exp(-((ph - 0.26) ** 2) / 0.0016);
		let heartPhase = 0;

		// Graph: one node per to-do row (outer ring, done ones dim) and one per
		// agenda item (inner ring), linked to the core.
		const MAXN = 48;
		const graphGroup = new THREE.Group();
		const nodes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, ...add }), MAXN);
		nodes.count = 0;
		nodes.frustumCulled = false;
		const linkGeo = new THREE.BufferGeometry();
		linkGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAXN * 6), 3));
		linkGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(MAXN * 6), 3));
		const links = new THREE.LineSegments(linkGeo, new THREE.LineBasicMaterial({ vertexColors: true, ...add }));
		links.frustumCulled = false;
		graphGroup.add(links, nodes);
		rig3.add(graphGroup);
		let nodeSpec = [];
		const kin = { tv: 0.14, bv: -0.18 };
		const target = { spd: 0.95, cmd: 0.45, gain: 1.45, bl: 0.42, bz: 0.28 };
		function paintNodes() {
			const ca = linkGeo.attributes.color.array;
			nodeSpec.forEach((n, i) => {
				tc.copy(n.inner ? struct : sig).multiplyScalar(n.done ? 0.3 : 1.8);
				nodes.setColorAt(i, tc);
				tc.multiplyScalar(n.done ? 0.4 : 0.2);
				ca.set([tc.r, tc.g, tc.b, tc.r, tc.g, tc.b], i * 6);
			});
			if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;
			linkGeo.attributes.color.needsUpdate = true;
			brkMat.color.copy(sig).multiplyScalar(0.65);
			paintTicks();
		}
		function layoutNodes(t) {
			const pa = linkGeo.attributes.position.array;
			nodeSpec.forEach((n, i) => {
				const a = n.a + t * (n.inner ? -0.12 : 0.08);
				const x = Math.cos(a) * n.r;
				const y = Math.sin(a) * n.r;
				const z = 0.12 + Math.sin(t * 1.6 + i) * 0.03;
				dum.position.set(x, y, z);
				dum.rotation.set(0, t * 0.8 + i, 0);
				dum.scale.setScalar(n.inner ? 1 : 1.25);
				dum.updateMatrix();
				nodes.setMatrixAt(i, dum.matrix);
				pa.set([0, 0, 0.14, x, y, z], i * 6);
			});
			if (nodeSpec.length) nodes.instanceMatrix.needsUpdate = linkGeo.attributes.position.needsUpdate = true;
			linkGeo.setDrawRange(0, nodeSpec.length * 2);
		}

		const callouts = [0, 1, 2].map((i) => ({
			g: fixed.querySelector(`[data-callout="${i}"]`),
			ring: fixed.querySelector(`[data-callout="${i}"] .nc-ring`),
			dot: fixed.querySelector(`[data-callout="${i}"] .nc-dot`),
			line: fixed.querySelector(`[data-callout="${i}"] .nc-line`),
			pill: fixed.querySelector(`[data-pill="${i}"]`),
		}));
		const wv = new THREE.Vector3();
		const vv = new THREE.Vector3();

		const clk = new THREE.Clock();
		let raf = 0;
		let t = 0;
		let parked = false;
		function frame() {
			raf = 0;
			const raw = clk.getDelta();
			const dt = Math.min(raw, 0.05);
			sys.fps += (Math.min(240, 1 / Math.max(0.001, raw)) - sys.fps) * 0.08;
			sys.ms += (raw * 1000 - sys.ms) * 0.08;
			if (!reduce.matches) t += dt;
			const ease = reduce.matches ? 1 : Math.min(1, dt * 4);
			polarState.spd += (target.spd - polarState.spd) * ease;
			polarState.cmd += (target.cmd - polarState.cmd) * ease;
			polarState.gain += (target.gain - polarState.gain) * ease;
			bloom.strength += (target.bl - bloom.strength) * ease;
			brackets.position.z += (target.bz - brackets.position.z) * ease;
			polarState.t = t;
			if (polarState.burst > 0) {
				polarState.burst *= Math.exp(-dt * 2.2);
				if (polarState.burst < 0.004) polarState.burst = 0;
			}
			if (atmo) {
				atmo.write(polarState);
			} else if (polarMat) {
				const u = polarMat.uniforms;
				u.uT.value = polarState.t;
				u.uSpd.value = polarState.spd;
				u.uCmd.value = polarState.cmd;
				u.uGain.value = polarState.gain;
				u.uBurst.value = polarState.burst;
			}
			if (!reduce.matches) {
				ticks.rotation.z += kin.tv * dt;
				brackets.rotation.z += kin.bv * dt;
			}
			// Heart rate follows the mode: Command ~52 bpm, Calm ~32 bpm.
			heartPhase = (heartPhase + dt / (1.1 / Math.max(0.6, target.spd))) % 1;
			const b = reduce.matches ? 0 : beat(heartPhase);
			heart.mesh.rotation.y = t * 0.16;
			heart.mesh.scale.setScalar(1 + 0.035 * b);
			heart.mat.emissiveIntensity = 2.4 + 0.95 * b + polarState.burst;
			middleOrbit.rotation.y = Math.sin(t * 0.17) * 0.025;
			nearOrbit.rotation.y = Math.sin(t * 0.12) * 0.035;
			coreLight.intensity = 6 + 1.8 * b + 2 * polarState.burst;
			if (graphGroup.visible) layoutNodes(t);

			// Callouts: project the bracket anchors and park each pill beside its anchor.
			if (active()) anchors.forEach((a, i) => {
				const c = callouts[i];
				a.getWorldPosition(wv);
				vv.copy(wv).applyMatrix4(cam.matrixWorldInverse);
				if (vv.z >= -0.05) {
					c.g.style.opacity = c.pill.style.opacity = "0";
					return;
				}
				wv.project(cam);
				const sx = (wv.x * 0.5 + 0.5) * W;
				const sy = (-wv.y * 0.5 + 0.5) * H;
				const rx = sx >= W * 0.5 ? 1 : -1;
				const ry = sy < H * 0.5 ? -1 : 1;
				const ex = sx + rx * 22;
				const ey = sy + ry * 18;
				const shx = ex + rx * 30;
				for (const node of [c.ring, c.dot]) {
					node.setAttribute("cx", sx.toFixed(1));
					node.setAttribute("cy", sy.toFixed(1));
				}
				c.line.setAttribute("points", `${sx.toFixed(1)},${sy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${shx.toFixed(1)},${ey.toFixed(1)}`);
				const pw = c.pill.offsetWidth || 120;
				const px = Math.max(10, Math.min(W - pw - 10, rx > 0 ? shx + 4 : shx - pw - 4));
				const py = Math.max(10, Math.min(H - 48, ey - 18));
				c.pill.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
				c.g.style.opacity = c.pill.style.opacity = "1";
				c.pill.classList.toggle("win-active", wins[`win${i + 1}`].open);
			});
			composer.render();
			// Continuous motion only on Today. Other tabs finish the tab-change
			// pulse, then keep the last frame as a still ring layer.
			if (shown() && !reduce.matches && (active() || polarState.burst > 0)) raf = requestAnimationFrame(frame);
		}
		const wake = () => {
			if (parked || raf || !shown()) return;
			raf = requestAnimationFrame(frame);
		};
		new ResizeObserver(() => {
			[W, H] = size();
			cam.aspect = W / H;
			// Portrait screens: pull back so the reticle still fits the width.
			cam.position.z = W / H < 1 ? 6.2 * Math.min(1.8, 1 / (W / H)) : 6.2;
			cam.updateProjectionMatrix();
			renderer.setSize(W, H);
			composer.setSize(W, H);
			atmo?.resize(W, H);
			wake();
		}).observe(host);
		reduce.addEventListener("change", wake);
		wake();
		host.append(renderer.domElement);

		return {
			wake,
			// Free the GPU off Today: stop the loop, then drop geometries,
			// materials, textures, the composer's render targets and the WebGL
			// context itself so other tabs hold no 3D memory.
			park() {
				parked = true;
				cancelAnimationFrame(raf);
				raf = 0;
				atmo?.dispose();
				atmo = null;
				scn.traverse((o) => {
					o.geometry?.dispose();
					for (const m of [].concat(o.material || [])) {
						for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
						m.dispose();
					}
				});
				bloom.dispose?.();
				composer.dispose?.();
				renderer.dispose();
				renderer.forceContextLoss?.();
				renderer.domElement.remove();
			},
			pulse() {
				polarState.burst = 1;
				wake();
			},
			mode(p) {
				Object.assign(target, { spd: p.spd, cmd: p.cmd, gain: p.gain, bl: p.bl, bz: p.bz });
				Object.assign(kin, { tv: p.tv, bv: p.bv });
				wake();
			},
			graph(on) {
				graphGroup.visible = on;
				wake();
			},
			reset() {
				brackets.rotation.z = ticks.rotation.z = 0;
				wake();
			},
			data(taskDone, events) {
				const tasks = taskDone.slice(0, MAXN - Math.min(events, 16));
				const evN = Math.min(events, MAXN - tasks.length);
				nodeSpec = [
					...tasks.map((done, i) => ({ r: 1.3, a: (i / Math.max(1, tasks.length)) * Math.PI * 2, done })),
					...Array.from({ length: evN }, (_, i) => ({ r: 0.72, a: (i / Math.max(1, evN)) * Math.PI * 2 + 0.3, inner: true })),
				];
				nodes.count = nodeSpec.length;
				paintNodes();
				layoutNodes(t);
				wake();
			},
		};
	}
}
