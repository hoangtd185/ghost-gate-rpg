// Phone controls: thumb pad, action buttons around the attack button, the ☰ menu and the chat button (mixed into GameUI).
// The look is in ../../touch.css, under html.touch-ui; without that class the HUD is the desktop one.
import { $ } from './helpers.js';

export const TOUCH_HTML = `
      <div class="touch-top"><button id="tMenu" aria-label="Menu" aria-expanded="false">☰</button><button id="tChat" aria-label="Chat">💬</button></div>
      <p class="touch-turn">Xoay ngang điện thoại để màn chơi to hơn</p>
      <div class="touch">
        <div class="tpad" id="tPad"><button data-k="left" aria-label="Trái">◀</button><button data-k="up" aria-label="Lên, qua cổng">▲</button><button data-k="down" aria-label="Xuống, ngồi">▼</button><button data-k="right" aria-label="Phải">▶</button></div>
        <div class="tact"><button data-k="jump">Nhảy</button><button data-k="attack" class="atk">Đánh</button><button data-k="interact">Nói</button></div>
      </div>`;

// Which way the thumb points, from the middle of the pad. Near the middle it keeps the last direction, so sliding
// from one side to the other never brushes "up" (which would take a portal).
export function padDirection(dx, dy, unit, last) {
  if (Math.hypot(dx, dy) < unit * 0.35) return last;
  if (Math.abs(dy) > Math.abs(dx) * 1.15) return dy < 0 ? 'up' : 'down';
  return dx < 0 ? 'left' : 'right';
}

export const TouchUI = {
  setupTouch() {
    const doc = document.documentElement;
    const start = () => doc.classList.add('touch-ui');
    // Phones and tablets get the controls at once; a laptop with a touch screen only after the first touch
    if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) start();
    else window.addEventListener('touchstart', start, { once: true, passive: true });

    this.root.querySelectorAll('.tact button').forEach((b) => this.holdButton(b, b.dataset.k));
    const releasePad = this.bindPad($('#tPad', this.root));

    const menu = $('.hud-menu', this.root), tMenu = $('#tMenu', this.root), chat = $('#hChat', this.root), inp = $('#chatIn', this.root);
    const showMenu = (on) => { menu.classList.toggle('open', on); tMenu.setAttribute('aria-expanded', on); };
    tMenu.addEventListener('click', () => showMenu(!menu.classList.contains('open')));
    menu.addEventListener('click', () => showMenu(false));
    window.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.hud-menu, #tMenu')) showMenu(false); });
    $('#tChat', this.root).addEventListener('click', () => { showMenu(false); this.openChat(); });
    inp.addEventListener('blur', () => chat.classList.remove('typing'));

    const extra = { trade: () => this.askTrade(), party: () => this.askParty(), pet: () => this.togglePet(), full: () => this.fullScreen() };
    menu.querySelectorAll('[data-do]').forEach((b) => b.addEventListener('click', () => { if (this.world) extra[b.dataset.do](); }));
    $('[data-do=full]', menu).hidden = !document.fullscreenEnabled; // iPhones cannot
    // the controls make room while a window is open
    const win = $('#win', this.root);
    new MutationObserver(() => {
      this.root.classList.toggle('has-win', !win.hidden);
      if (win.hidden) return;
      showMenu(false); // windows also open by themselves (death, timed dialogues)
      releasePad(); // a thumb still resting on the hidden pad must not keep walking
    }).observe(win, { attributes: true, attributeFilter: ['hidden'] });
  },

  // The text box is hidden on touch screens until .typing is set, and a hidden box cannot take the focus
  openChat() {
    $('#hChat', this.root).classList.add('typing');
    $('#chatIn', this.root).focus();
  },

  // Presses `action` while a finger (or the mouse) holds the button. The release is caught on the window: the button may
  // be hidden meanwhile (talking opens a dialogue), and a missed release would leave the action stuck.
  holdButton(b, action) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.input.setVirtual(action, true); b.classList.add('on');
      this.onPointerEnd(e.pointerId, () => { this.input.setVirtual(action, false); b.classList.remove('on'); });
    });
    b.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // no click afterwards on whatever opened under the finger
  },
  onPointerEnd(id, fn) {
    const end = (e) => {
      if (e.pointerId !== id) return;
      window.removeEventListener('pointerup', end, true); window.removeEventListener('pointercancel', end, true);
      fn();
    };
    window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
  },

  // The whole pad is one control: the thumb can slide to another direction without lifting. Returns a function that lets go.
  bindPad(pad) {
    let finger = null, dir = null;
    const turn = (next) => {
      if (next === dir) return;
      if (dir) this.input.setVirtual(dir, false);
      dir = next;
      if (dir) this.input.setVirtual(dir, true);
      pad.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === dir));
    };
    const follow = (e) => {
      if (e.pointerId !== finger) return;
      const r = pad.getBoundingClientRect();
      if (!r.width) { turn(null); return; } // a window opened and hid the pad under the thumb
      turn(padDirection(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r.width / 3, dir));
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (finger !== null) return;
      finger = e.pointerId;
      follow(e);
      window.addEventListener('pointermove', follow);
      this.onPointerEnd(finger, () => { window.removeEventListener('pointermove', follow); finger = null; turn(null); });
    });
    pad.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    return () => turn(null);
  },

  async fullScreen() {
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); return; }
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation?.lock?.('landscape');
    } catch { /* the browser refused: the game still works in the page */ }
  },
};
