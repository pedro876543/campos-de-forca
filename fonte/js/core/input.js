// Teclado, mouse (com pointer lock quando possível) e controles de toque.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // teclas apertadas neste quadro
    this.mouse = { dx: 0, dy: 0, left: false, right: false, leftPressed: false };
    this.locked = false;
    this.enabled = true;
    this.touch = { x: 0, y: 0, active: false };
    this.virtual = new Set(); // botões de toque mantidos

    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.code;
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouse.left = this.mouse.right = false; });

    canvas.addEventListener('mousedown', e => {
      if (!this.enabled || this.ignoreMouse) return;
      if (!this.locked && this.wantLock && this.gameActive?.()) { this.requestLock(); return; }
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftPressed = true; }
      if (e.button === 2) this.mouse.right = true;
    });
    addEventListener('mouseup', e => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => {
      if (!this.enabled || this.ignoreMouse) return;
      // Sem pointer lock: gira a câmera arrastando com qualquer botão.
      if (this.locked || this.mouse.left || this.mouse.right) {
        this.mouse.dx += e.movementX || 0; this.mouse.dy += e.movementY || 0;
      }
    });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    this.wantLock = true;
  }

  requestLock() {
    try {
      const p = this.canvas.requestPointerLock?.();
      if (p && p.catch) p.catch(() => { this.wantLock = false; });
    } catch { this.wantLock = false; }
  }
  releaseLock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { /* ok */ } }

  down(...codes) { return codes.some(c => this.keys.has(c) || this.virtual.has(c)); }
  hit(...codes) { return codes.some(c => this.pressed.has(c)); }
  press(code) { this.pressed.add(code); } // usado pelos botões de toque

  endFrame() { this.pressed.clear(); this.mouse.dx = 0; this.mouse.dy = 0; this.mouse.leftPressed = false; }
}
