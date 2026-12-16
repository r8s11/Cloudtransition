// Boot screen on every page load: hold the plate until the window has loaded,
// then lift it. A minimum hold lets the ignition read; a ceiling keeps a slow
// load from trapping the app. Any click or key skips it.
(function () {
	const boot = document.getElementById("boot");
	if (!boot) return;

	const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const MIN = reduce ? 300 : 800;
	const MAX = 7000;
	const start = performance.now();
	const status = boot.querySelector("[data-boot-status]");

	let loaded = document.readyState === "complete";
	let done = false;

	function say(text) {
		if (status && !done) status.textContent = text;
	}

	function finish() {
		if (done) return;
		done = true;
		boot.classList.add("is-leaving");
		const remove = () => boot.remove();
		boot.addEventListener("transitionend", remove, { once: true });
		setTimeout(remove, 350);
	}

	function check() {
		if (!loaded) return;
		setTimeout(finish, Math.max(0, MIN - (performance.now() - start)));
	}

	say("Reading workspace");
	window.addEventListener("load", () => {
		loaded = true;
		check();
	});
	setTimeout(finish, MAX);
	boot.addEventListener("click", finish);
	window.addEventListener("keydown", finish, { once: true });
	if (loaded) check();
})();
