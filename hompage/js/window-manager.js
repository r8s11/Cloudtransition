import gsap from 'gsap';

/* =========================================================================
   MODULE 03 // CHOREOGRAPHED VOLUMETRIC WINDOW MANAGER
   Manages 5-stage GSAP laser deployment & retraction animations.
   ========================================================================= */
export class SpatialWindowManager {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.windows = {
      win1: { el: document.getElementById('win-01'), isOpen: false, tl: null, pitch: 0.95 },
      win2: { el: document.getElementById('win-02'), isOpen: false, tl: null, pitch: 1.08 },
      win3: { el: document.getElementById('win-03'), isOpen: false, tl: null, pitch: 0.84 },
    };
  }

  syncUiButtons() {
    Object.keys(this.windows).forEach((key) => {
      const isOpen = this.windows[key].isOpen;
      document.querySelectorAll(`[data-win-toggle="${key}"]`).forEach((btn) => {
        btn.classList.toggle('active', isOpen);
      });
      document.querySelectorAll(`[data-open-win="${key}"]`).forEach((pill) => {
        pill.classList.toggle('win-active', isOpen);
      });
    });

    const allOpen = Object.values(this.windows).every((w) => w.isOpen);
    const allBtn = document.getElementById('toggle-all-win-btn');
    if (allBtn) allBtn.classList.toggle('active', allOpen);
  }

  openWindow(key, silent = false) {
    const win = this.windows[key];
    if (!win || !win.el || win.isOpen) return;
    win.isOpen = true;
    win.el.classList.add('is-open');
    this.syncUiButtons();

    if (!silent) this.audioEngine?.playWindowOpen(win.pitch);
    win.tl?.kill();

    const laser = win.el.querySelector('.win-laser-bar');
    const wipe = win.el.querySelector('.win-scan-wipe');
    const rows = win.el.querySelectorAll('.telem-row');

    const tl = gsap.timeline();
    tl.set(win.el, { opacity: 1, clipPath: 'inset(49% 0% 49% 0%)' })
      .fromTo(laser, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.16, ease: 'power3.out' })
      .to(win.el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.34, ease: 'power3.out' }, 0.1)
      .to(laser, { opacity: 0, duration: 0.18 }, 0.22)
      .fromTo(wipe, { yPercent: -100 }, { yPercent: 120, duration: 0.45, ease: 'power2.inOut' }, 0.18)
      .fromTo(
        rows,
        { opacity: 0, x: -8 },
        { opacity: 1, x: 0, duration: 0.22, stagger: 0.045, ease: 'power2.out' },
        0.22
      );

    win.tl = tl;
  }

  closeWindow(key, silent = false) {
    const win = this.windows[key];
    if (!win || !win.el || !win.isOpen) return;
    win.isOpen = false;
    win.el.classList.remove('is-open');
    this.syncUiButtons();

    if (!silent) this.audioEngine?.playWindowClose();
    win.tl?.kill();

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(win.el, { opacity: 0 });
      },
    });
    tl.to(win.el, {
      clipPath: 'inset(50% 0% 50% 0%)',
      duration: 0.24,
      ease: 'power3.in',
    });

    win.tl = tl;
  }

  toggleWindow(key) {
    const win = this.windows[key];
    if (!win) return;
    if (win.isOpen) this.closeWindow(key);
    else this.openWindow(key);
  }

  toggleAll() {
    const anyClosed = Object.values(this.windows).some((w) => !w.isOpen);
    Object.keys(this.windows).forEach((key, idx) => {
      if (anyClosed) this.openWindow(key, idx > 0);
      else this.closeWindow(key, idx > 0);
    });
  }

  applyStateChoreography(stateName, silent = false) {
    if (stateName === 'idle') {
      this.closeWindow('win1', true);
      this.closeWindow('win2', true);
      this.closeWindow('win3', true);
    } else if (stateName === 'scanning') {
      this.openWindow('win1', silent);
      this.closeWindow('win2', true);
      this.closeWindow('win3', true);
    } else if (stateName === 'locked') {
      this.openWindow('win1', silent);
      this.openWindow('win2', true);
      this.closeWindow('win3', true);
    } else if (stateName === 'alert') {
      this.openWindow('win1', true);
      this.openWindow('win2', true);
      this.openWindow('win3', silent);
    }
  }

  getStates() {
    return {
      win1: this.windows.win1.isOpen,
      win2: this.windows.win2.isOpen,
      win3: this.windows.win3.isOpen,
    };
  }
}
