// Today's Calendar, To-do and System cards (templates/pages/today.html,
// _neon_today.html, _calendar.html), drawn in the site palette (static/tokens.css).
// - Calendar: month grid + day agenda over calendar.js's agenda
//   (calendar:agenda) with "add to this day" through today.js's dashboardCapture.
// - To-do: filters and progress over the server-rendered rows.
// - System: host metrics from /api/metrics, polled while Today is on screen.
const root = document.querySelector("[data-neon-today]");
if (root) init();

function init() {
	const page = document.getElementById("page-today");
	const $ = (s) => page.querySelector(s);
	const $$ = (s) => Array.from(page.querySelectorAll(s));
	const active = () => page.classList.contains("active") && !document.hidden;
	const pad = (n) => String(n).padStart(2, "0");
	const tok = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	const mastheadClock = document.querySelector("[data-neon-clock]");
	const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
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
	}

	const shortDay = (key) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
	const fmtDay = (key) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
	function nextUp() {
		const now = Date.now();
		const todays = cal.byDay.get(today) || [];
		let next = todays.find((x) => x.at && x.at >= now) || todays.find((x) => !x.at);
		if (!next) {
			const later = [...cal.byDay.keys()].filter((k) => k > today).sort()[0];
			if (later) next = { ...cal.byDay.get(later)[0], day: later };
		}
		return next ? `${next.day ? `${shortDay(next.day)}, ` : ""}${next.time} ${next.title}` : "Nothing scheduled";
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
		$("[data-cal-next]").textContent = nextUp();
		$("[data-cal-load]").textContent = `${cal.count} item${cal.count === 1 ? "" : "s"}`;
	}

	calGrid.addEventListener("click", (e) => {
		const b = e.target.closest("[data-d]");
		if (!b) return;
		cal.sel = cal.cursor = b.dataset.d;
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
			renderCal();
		}),
	);
	$("[data-cal-today]").addEventListener("click", () => {
		today = dayIn(new Date());
		cal.sel = cal.cursor = today;
		cal.yr = +today.slice(0, 4);
		cal.mo = +today.slice(5, 7) - 1;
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
	function renderTodo() {
		const rows = Array.from(todoWin.querySelectorAll("[data-td-group] .task-item"));
		const done = rows.filter((r) => r.querySelector(".task-check")?.classList.contains("done")).length;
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
		setText($("[data-td-prog]"), `${done} of ${rows.length} done`);
		$("[data-td-fill]").style.transform = `scaleX(${rows.length ? done / rows.length : 0})`;
	}
	$$("[data-tf]").forEach((b) =>
		b.addEventListener("click", () => {
			filter = b.dataset.tf;
			$$("[data-tf]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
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
	const sys = { hosts: [], host: store.get("neon_today_host", ""), traceHost: "", cpu: [], mem: [], net: [], snap: null, busy: false, last: 0 };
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
			const s = { cpu: h.cpu_percent ?? 0, mem: h.memory_percent ?? 0, net: netPct(bps), bps, disk: h.disk_percent, load: h.load1, memTotal: h.memory_total_bytes, memAvail: h.memory_available_bytes };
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
		pollMetrics();
	});
	setInterval(() => Date.now() - sys.last > 10000 && pollMetrics(), 2000);

	// ── Clock ─────────────────────────────────────────────────────────
	function clock() {
		const n = new Date();
		mastheadClock.dateTime = n.toTimeString().slice(0, 8);
		mastheadClock.textContent = mastheadClock.dateTime;
		$("[data-neon-date]").textContent = n.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
		const d = dayIn(n);
		if (d !== today) {
			today = d;
			renderCal();
		}
	}
	setInterval(() => active() && clock(), 1000);

	// ── Now card: fluid surface ──────────────────────────────────────
	// Ported from Satori UI's FluidShader (React + WebGL) to one canvas and
	// one WebGL pass. It paints a still frame under reduced motion and sleeps
	// while scrolled away or in a hidden tab.
	function initNowFluid() {
		const host = $(".now-primary");
		if (!host) return;
		const wrap = el("div", "now-fluid");
		wrap.setAttribute("aria-hidden", "true");
		const canvas = el("canvas");
		wrap.appendChild(canvas);
		host.prepend(wrap);

		const gl = canvas.getContext("webgl", { antialias: true }) || canvas.getContext("experimental-webgl");
		if (!gl) {
			wrap.remove();
			return;
		}
		const reduce = matchMedia("(prefers-reduced-motion: reduce)");

		const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
		const toVec3 = (css) => {
			if (!probe || !css) return [1, 1, 1];
			probe.clearRect(0, 0, 1, 1);
			probe.fillStyle = "#ffffff";
			probe.fillStyle = css;
			probe.fillRect(0, 0, 1, 1);
			const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
			return [r / 255, g / 255, b / 255];
		};

		const vs = "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }";
		const fs = `
    precision highp float;
    uniform vec2 u_resolution; uniform float u_time;
    uniform vec3 u_color1; uniform vec3 u_color2; uniform vec3 u_bg;
    uniform float u_speed; uniform float u_complexity; uniform float u_scale;
    uniform float u_elevation; uniform float u_glossiness;

    vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }

    float snoise(vec3 v) {
      const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
      vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
      vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g;
      vec3 i1 = min( g.xyz, l.zxy ); vec3 i2 = max( g.xyz, l.zxy );
      vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy;
      i = mod289(i);
      vec4 p = permute( permute( permute( i.z + vec4(0.0, i1.z, i2.z, 1.0 )) + i.y + vec4(0.0, i1.y, i2.y, 1.0 )) + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
      float n_ = 0.142857142857; vec3 ns = n_ * D.wyz - D.xzx;
      vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
      vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
      vec4 x = x_ *ns.x + ns.yyyy; vec4 y = y_ *ns.x + ns.yyyy;
      vec4 h = 1.0 - abs(x) - abs(y); vec4 b0 = vec4( x.xy, y.xy ); vec4 b1 = vec4( x.zw, y.zw );
      vec4 s0 = floor(b0)*2.0 + 1.0; vec4 s1 = floor(b1)*2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
      vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
      vec3 p0 = vec3(a0.xy,h.x); vec3 p1 = vec3(a0.zw,h.y); vec3 p2 = vec3(a1.xy,h.z); vec3 p3 = vec3(a1.zw,h.w);
      vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
      p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
      vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
      m = m * m; return 105.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
    }

    float surface(vec2 p) {
        vec3 p3 = vec3(p * u_scale, u_time * u_speed * 0.15);
        float n1 = snoise(p3);
        float n2 = snoise(p3 + vec3(4.1, 2.3, u_time * 0.1) + n1 * u_complexity);
        float n3 = snoise(p3 + vec3(1.2, 5.7, -u_time * 0.1) + n2 * u_complexity);
        return n3;
    }

    float random(vec2 st) { return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123); }

    void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution.xy;
        vec2 p = uv - 0.5;
        p.x *= u_resolution.x / u_resolution.y;

        float h = surface(p);

        float eps = 0.01;
        float dx = (surface(p + vec2(eps, 0.0)) - surface(p - vec2(eps, 0.0))) / (2.0 * eps);
        float dy = (surface(p + vec2(0.0, eps)) - surface(p - vec2(0.0, eps))) / (2.0 * eps);
        vec3 normal = normalize(vec3(-dx * u_elevation, -dy * u_elevation, 1.0));

        vec3 lightDir = normalize(vec3(0.5, 0.8, 1.2));
        vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));
        vec3 halfVector = normalize(lightDir + viewDir);

        float diff = max(dot(normal, lightDir), 0.0);
        float spec = pow(max(dot(normal, halfVector), 0.0), u_glossiness);
        float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);

        float mixVal = smoothstep(-0.6, 0.6, h);
        vec3 baseColor = mix(u_color1, u_color2, mixVal);

        float sss = smoothstep(-0.8, 0.8, h) * 0.3;
        vec3 litColor = baseColor * (diff * 0.6 + 0.4 + sss);

        litColor += vec3(1.0) * spec * 0.4;
        litColor += u_color2 * fresnel * 0.4;

        float ao = smoothstep(-0.8, 0.2, h);
        litColor -= (1.0 - ao) * 0.15;

        float dist = length(p);
        float mask = smoothstep(0.48, 0.15, dist + h * 0.15);
        float shadowMask = smoothstep(0.55, 0.2, length(p - vec2(0.03, -0.06)) + h * 0.1);
        vec3 bgShadowed = mix(u_bg, mix(u_bg, vec3(0.0), 1.0), shadowMask * 0.15);

        vec3 finalCol = mix(bgShadowed, litColor, mask);

        finalCol += (random(uv) - 0.5) * 0.012;

        gl_FragColor = vec4(finalCol, 1.0);
    }`;

		const shader = (type, src) => {
			const s = gl.createShader(type);
			if (!s) return null;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
				console.error("Fluid shader:", gl.getShaderInfoLog(s));
				gl.deleteShader(s);
				return null;
			}
			return s;
		};
		const program = gl.createProgram();
		const vsShader = shader(gl.VERTEX_SHADER, vs);
		const fsShader = shader(gl.FRAGMENT_SHADER, fs);
		if (!program || !vsShader || !fsShader) {
			wrap.remove();
			return;
		}
		gl.attachShader(program, vsShader);
		gl.attachShader(program, fsShader);
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			console.error("Fluid program:", gl.getProgramInfoLog(program));
			wrap.remove();
			return;
		}
		gl.useProgram(program);

		const buffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
		const pos = gl.getAttribLocation(program, "p");
		gl.enableVertexAttribArray(pos);
		gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

		const loc = {
			res: gl.getUniformLocation(program, "u_resolution"),
			time: gl.getUniformLocation(program, "u_time"),
			c1: gl.getUniformLocation(program, "u_color1"),
			c2: gl.getUniformLocation(program, "u_color2"),
			bg: gl.getUniformLocation(program, "u_bg"),
			speed: gl.getUniformLocation(program, "u_speed"),
			comp: gl.getUniformLocation(program, "u_complexity"),
			scale: gl.getUniformLocation(program, "u_scale"),
			elev: gl.getUniformLocation(program, "u_elevation"),
			gloss: gl.getUniformLocation(program, "u_glossiness"),
		};
		const color1 = toVec3(tok("--ember"));
		const color2 = toVec3(tok("--ember-light"));
		const background = toVec3(tok("--panel"));

		// The surface is a soft glow, so it renders at 0.75x CSS pixels: the
		// shader costs 15 noise samples per pixel and the upscale is invisible.
		const resize = () => {
			const dpr = Math.min(window.devicePixelRatio || 1, 1) * 0.75;
			canvas.width = Math.max(1, Math.round((canvas.clientWidth || 1) * dpr));
			canvas.height = Math.max(1, Math.round((canvas.clientHeight || 1) * dpr));
			gl.viewport(0, 0, canvas.width, canvas.height);
			if (reduce.matches) render();
		};

		let raf = 0;
		let elapsed = 0;
		let last = performance.now();
		function render() {
			elapsed += Math.min(0.1, (performance.now() - last) / 1000);
			last = performance.now();
			if (loc.res) gl.uniform2f(loc.res, canvas.width, canvas.height);
			if (loc.time) gl.uniform1f(loc.time, reduce.matches ? 0 : elapsed);
			if (loc.c1) gl.uniform3fv(loc.c1, color1);
			if (loc.c2) gl.uniform3fv(loc.c2, color2);
			if (loc.bg) gl.uniform3fv(loc.bg, background);
			if (loc.speed) gl.uniform1f(loc.speed, 0.6);
			if (loc.comp) gl.uniform1f(loc.comp, 0.8);
			if (loc.scale) gl.uniform1f(loc.scale, 2.2);
			if (loc.elev) gl.uniform1f(loc.elev, 1.2);
			if (loc.gloss) gl.uniform1f(loc.gloss, 53);
			gl.drawArrays(gl.TRIANGLES, 0, 6);
		}
		let lastPaint = 0;
		const loop = () => {
			const now = performance.now();
			if (now - lastPaint >= 33) {
				lastPaint = now;
				render();
			}
			raf = requestAnimationFrame(loop);
		};

		// Sleep while scrolled away or in a hidden tab; a reduced-motion still
		// frame never starts a loop.
		let onScreen = true;
		const sync = () => {
			cancelAnimationFrame(raf);
			raf = 0;
			if (reduce.matches) {
				render();
				return;
			}
			if (onScreen && document.visibilityState === "visible") {
				last = performance.now();
				raf = requestAnimationFrame(loop);
			}
		};
		if (typeof IntersectionObserver !== "undefined") {
			new IntersectionObserver(([entry]) => {
				onScreen = entry.isIntersecting;
				sync();
			}, { rootMargin: "200px" }).observe(wrap);
		}
		document.addEventListener("visibilitychange", sync);
		reduce.addEventListener("change", sync);
		if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);
		else window.addEventListener("resize", resize);
		resize();
		sync();
	}

	// ── Now actions: pixel arrow ─────────────────────────────────────
	// Ported from Satori UI's pro-button. The 5x5 grid slides a pixel arrow
	// through 9 frames; hover or keyboard focus holds a smile instead.
	// Reduced motion parks the centred arrow and never loops.
	const PIXEL_SMILE = [
		0, 1, 0, 1, 0,
		0, 1, 0, 1, 0,
		0, 0, 0, 0, 0,
		1, 0, 0, 0, 1,
		0, 1, 1, 1, 0,
	];
	const pixelArrow = (offset) =>
		Array.from({ length: 25 }, (_, k) => {
			const i = Math.floor(k / 5);
			const pos = (k % 5) - offset;
			if (pos < 0 || pos > 4) return 0;
			return (i === 2 && pos <= 4) || (i === 1 && pos === 3) || (i === 0 && pos === 2) || (i === 3 && pos === 3) || (i === 4 && pos === 2) ? 1 : 0;
		});
	function initPixelArrows() {
		const reduce = matchMedia("(prefers-reduced-motion: reduce)");
		for (const button of $$(".now-actions .action-btn")) {
			if (button.classList.contains("action-btn-ghost") || button.disabled) continue;
			button.classList.add("has-pixel-arrow");
			const box = el("span", "pixel-arrow");
			box.setAttribute("aria-hidden", "true");
			const grid = el("span", "pixel-arrow-grid");
			const cells = Array.from({ length: 25 }, () => grid.appendChild(el("i")));
			box.appendChild(grid);
			button.prepend(box);
			const paint = (pattern) => cells.forEach((cell, k) => cell.classList.toggle("on", Boolean(pattern[k])));
			let frame = 0;
			let smiling = false;
			const rest = () => paint(pixelArrow(reduce.matches ? 0 : frame - 5));
			const smile = () => {
				smiling = true;
				paint(PIXEL_SMILE);
			};
			const wake = () => {
				smiling = false;
				rest();
			};
			button.addEventListener("pointerenter", smile);
			button.addEventListener("pointerleave", wake);
			button.addEventListener("focus", () => button.matches(":focus-visible") && smile());
			button.addEventListener("blur", wake);
			rest();
			if (reduce.matches) continue;
			setInterval(() => {
				if (smiling || document.hidden) return;
				frame = (frame + 1) % 9;
				rest();
			}, 150);
		}
	}

	// ── First paint ──────────────────────────────────────────────────
	initNowFluid();
	initPixelArrows();
	clock();
	renderTodo();
	document.addEventListener("calendar:agenda", (e) => agendaFrom(e.detail));
	if (window.dashboardCalendar?.snapshot) agendaFrom(window.dashboardCalendar.snapshot);
	else renderCal();
	pollMetrics();
	// Returning to Today refreshes stale metrics and redraws the trace at its current size.
	new MutationObserver(() => {
		if (!page.classList.contains("active")) return;
		if (Date.now() - sys.last > 10000) pollMetrics();
		requestAnimationFrame(drawTrace);
	}).observe(page, { attributes: true, attributeFilter: ["class"] });
	window.addEventListener("resize", () => requestAnimationFrame(drawTrace));
}
