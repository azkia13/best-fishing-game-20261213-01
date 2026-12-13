// input.js — keyboard, mouse and touch, unified into press / hold / release.
// A press means different things per mode (start charging, hook the bite,
// reel while held); main.js interprets it against the fishing state machine.

import { VIEW } from './config.js';
import { unlockAudio } from './audio.js';
import { shopHitRegions } from './hud.js';

export function makeInput(canvas, handlers) {
  const input = { holding: false, pressedAt: 0 };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  function press(event) {
    unlockAudio();
    handlers.onAnyInput();
    if (event) {
      const point = toGameCoords(event);
      const shopRow = shopHitRegions().find(
        (row) => point.x >= row.x && point.x <= row.x + row.w && point.y >= row.y && point.y <= row.y + row.h,
      );
      if (shopRow) {
        handlers.onBuy(shopRow.id);
        return;
      }
    }
    if (input.holding) return;
    input.holding = true;
    input.pressedAt = performance.now();
    handlers.onPress();
  }

  function release() {
    if (!input.holding) return;
    input.holding = false;
    handlers.onRelease();
  }

  canvas.addEventListener('pointerdown', (event) => { event.preventDefault(); press(event); });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    unlockAudio();
    handlers.onAnyInput();
    if (event.code === 'Space') { event.preventDefault(); press(null); }
    else if (event.key === '1') handlers.onBuy('bait');
    else if (event.key === '2') handlers.onBuy('rod');
    else if (event.key === '3') handlers.onBuy('line');
    else if (event.key === 'p' || event.key === 'P') handlers.onPause();
    else if (event.key === 'r' || event.key === 'R') handlers.onRestart();
    else if (event.key === 'm' || event.key === 'M') handlers.onMute();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') release();
  });

  return input;
}
