// Keyboard and mouse state for Harbour Lights Soccer.
// One file, one job: turn raw DOM events into a clean per-frame input snapshot.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    shootPressed: false,
    passPressed: false,
    anyPressed: false,
    restartPressed: false,
    mouseX: 0,
    mouseY: 0,
    mouseClicked: false,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    Space: 'shoot',
    KeyP: 'pass', KeyX: 'pass',
    Enter: 'confirm', KeyR: 'restart',
  };

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (action === 'shoot' || action === 'pass' || action === 'confirm' || action === 'restart') e.preventDefault();
    if (!e.repeat) {
      keys.add(action);
      if (action === 'shoot') state.shootPressed = true;
      if (action === 'pass') state.passPressed = true;
      if (action === 'confirm' || action === 'restart') state.restartPressed = true;
      state.anyPressed = true;
    }
  }

  function onKeyUp(e) {
    keys.delete(KEYMAP[e.code]);
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
    state.mouseY = ((e.clientY - rect.top) / rect.height) * 720;
  }

  function onMouseDown(e) {
    onMouseMove(e);
    state.mouseClicked = true;
    state.anyPressed = true;
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  // Read the held keys into a movement vector; edge-triggered presses are
  // consumed here so a single tap fires exactly one kick or pass.
  function poll() {
    let x = 0;
    let y = 0;
    if (keys.has('left')) x -= 1;
    if (keys.has('right')) x += 1;
    if (keys.has('up')) y -= 1;
    if (keys.has('down')) y += 1;
    const len = Math.hypot(x, y);
    state.moveX = len > 0 ? x / len : 0;
    state.moveY = len > 0 ? y / len : 0;
    state.sprint = keys.has('sprint');
    const snap = {
      moveX: state.moveX, moveY: state.moveY, sprint: state.sprint,
      shoot: state.shootPressed, pass: state.passPressed,
      restart: state.restartPressed, any: state.anyPressed,
      click: state.mouseClicked, mouseX: state.mouseX, mouseY: state.mouseY,
    };
    state.shootPressed = false;
    state.passPressed = false;
    state.restartPressed = false;
    state.anyPressed = false;
    state.mouseClicked = false;
    return snap;
  }

  return { poll };
}
