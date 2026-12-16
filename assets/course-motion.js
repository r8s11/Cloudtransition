/* Personal-agents course — run-flow diagrams.
 *
 * Progressive enhancement for <figure data-flow>. Without this script the
 * figure is an ordered list of steps. With it, each step sits in the lane of
 * whoever owns it (the model proposes, your code decides, the person
 * approves) and a line draws from step to step as the run advances, so the
 * hand-offs across the trust boundary are visible. Plays once when scrolled
 * into view; Replay and the step buttons are always available. Reduced
 * motion: no autoplay, the full path is shown, steps change instantly.
 */
(function () {
  'use strict';

  var SVG = 'http://www.w3.org/2000/svg';
  var STEP_MS = 1500;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function button(cls, label, text) {
    var b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    return b;
  }

  function parseLanes(spec) {
    return spec.split('|').map(function (pair) {
      var i = pair.indexOf(':');
      return { id: pair.slice(0, i).trim(), label: pair.slice(i + 1).trim() };
    });
  }

  function enhance(fig) {
    var list = fig.querySelector('.flow-steps');
    var steps = Array.prototype.slice.call(list.children);
    var lanes = parseLanes(fig.getAttribute('data-lanes') || 'model:The model proposes|you:Your code decides');
    var laneIndex = {};
    lanes.forEach(function (lane, i) { laneIndex[lane.id] = i; });

    fig.classList.add('is-enhanced');
    fig.style.setProperty('--flow-steps', steps.length);
    fig.style.setProperty('--flow-lanes', lanes.length);

    var stage = el('div', 'flow-stage');
    list.parentNode.insertBefore(stage, list);
    lanes.forEach(function (lane, i) {
      var label = el('p', 'flow-lane', lane.label);
      label.style.setProperty('--lane', i + 1);
      label.setAttribute('aria-hidden', 'true');
      stage.appendChild(label);
    });
    stage.appendChild(list);

    steps.forEach(function (step, i) {
      var lane = laneIndex[step.getAttribute('data-owner')];
      step.style.setProperty('--step', i + 1);
      step.style.setProperty('--lane', (lane === undefined ? 0 : lane) + 1);
      step.setAttribute('tabindex', '-1');
      step.addEventListener('click', function () { stop(); go(i); });
    });

    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'flow-wire');
    svg.setAttribute('aria-hidden', 'true');
    var track = document.createElementNS(SVG, 'path');
    track.setAttribute('class', 'flow-wire-track');
    var ink = document.createElementNS(SVG, 'path');
    ink.setAttribute('class', 'flow-wire-ink');
    svg.appendChild(track);
    svg.appendChild(ink);
    stage.insertBefore(svg, stage.firstChild);

    var controls = el('div', 'flow-controls');
    var prev = button('flow-btn', 'Previous step', 'Back');
    var replay = button('flow-btn flow-btn-primary', null, 'Play the run');
    var next = button('flow-btn', 'Next step', 'Next');
    var count = el('p', 'flow-count');
    count.setAttribute('aria-live', 'polite');
    controls.appendChild(prev);
    controls.appendChild(replay);
    controls.appendChild(next);
    controls.appendChild(count);
    fig.appendChild(controls);

    var current = -1;
    var stops = [];
    var timer = null;
    var played = false;

    function layout() {
      var box = stage.getBoundingClientRect();
      svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
      var points = steps.map(function (step) {
        var r = step.getBoundingClientRect();
        return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
      });
      var d = '';
      points.forEach(function (p, i) {
        if (i === 0) { d = 'M' + p[0] + ' ' + p[1]; return; }
        var q = points[i - 1];
        var midY = (q[1] + p[1]) / 2;
        d += ' C' + q[0] + ' ' + midY + ' ' + p[0] + ' ' + midY + ' ' + p[0] + ' ' + p[1];
      });
      track.setAttribute('d', d);
      ink.setAttribute('d', d);
      // Arc length to each step centre, so the ink can stop exactly on a node.
      var total = ink.getTotalLength();
      stops = [0];
      var probe = document.createElementNS(SVG, 'path');
      svg.appendChild(probe);
      var partial = '';
      points.forEach(function (p, i) {
        if (i === 0) { partial = 'M' + p[0] + ' ' + p[1]; return; }
        var q = points[i - 1];
        var midY = (q[1] + p[1]) / 2;
        partial += ' C' + q[0] + ' ' + midY + ' ' + p[0] + ' ' + midY + ' ' + p[0] + ' ' + p[1];
        probe.setAttribute('d', partial);
        stops.push(probe.getTotalLength());
      });
      svg.removeChild(probe);
      ink.style.strokeDasharray = total + ' ' + total;
      paint(current, false);
    }

    function paint(i, animate) {
      var total = parseFloat(ink.style.strokeDasharray) || 0;
      var drawn = i < 0 ? 0 : stops[i] || 0;
      if (reduce.matches && !played) drawn = total;
      ink.classList.toggle('is-instant', !animate || reduce.matches);
      ink.style.strokeDashoffset = String(total - drawn);
    }

    function go(i, animate) {
      current = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach(function (step, n) {
        step.classList.toggle('is-active', n === current);
        step.classList.toggle('is-done', n < current);
        if (n === current) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
      played = true;
      paint(current, animate !== false);
      prev.disabled = current === 0;
      next.disabled = current === steps.length - 1;
      count.textContent = 'Step ' + (current + 1) + ' of ' + steps.length + ': ' + steps[current].textContent.replace(/\s+/g, ' ').trim();
    }

    function stop() {
      if (timer) { clearTimeout(timer); timer = null; }
      fig.classList.remove('is-playing');
      count.setAttribute('aria-live', 'polite');
      replay.textContent = 'Replay the run';
    }

    function play() {
      stop();
      fig.classList.add('is-playing');
      count.setAttribute('aria-live', 'off');
      replay.textContent = 'Pause';
      var i = 0;
      (function tick() {
        go(i, i > 0); // a replay restarts the line at the first step instead of rewinding it
        if (i >= steps.length - 1) { stop(); return; }
        i += 1;
        timer = setTimeout(tick, STEP_MS);
      })();
    }

    replay.addEventListener('click', function () {
      if (fig.classList.contains('is-playing')) { stop(); return; }
      play();
    });
    prev.addEventListener('click', function () { stop(); go(current - 1); });
    next.addEventListener('click', function () { stop(); go(current + 1); });

    count.textContent = steps.length + ' steps. Play the run, or step through it.';
    prev.disabled = true;

    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage);
    else window.addEventListener('resize', layout);
    layout();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !played && !reduce.matches) play();
          if (!entry.isIntersecting && timer) stop();
        });
      }, { threshold: 0.6 }).observe(fig);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  }

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    Array.prototype.forEach.call(document.querySelectorAll('figure[data-flow]'), enhance);
  });
})();
