import { EventBus, GestureEvent } from './event-bus.js';
import { GC } from './gesture-config.js';

export function setupGestures({ getControls, canPoint, switchExhibit }) {
  const toggle = document.querySelector('#gesture-toggle');
  const preview = document.querySelector('#gesture-preview');
  const video = document.querySelector('#gesture-video');
  const canvas = document.querySelector('#gesture-canvas');
  const badge = document.querySelector('#gesture-badge');
  const status = document.querySelector('#gesture-status');
  const cursor = document.querySelector('#gesture-cursor');
  let camera = null;
  let hotspot = null;
  let cursorTimeout;
  let generation = 0;

  function showStatus(text) {
    status.textContent = text;
    status.hidden = !text;
  }

  function clearPointer() {
    clearTimeout(cursorTimeout);
    hotspot?.removeAttribute('data-gesture-hover');
    hotspot = null;
    cursor.hidden = true;
  }

  function turnOff(message = '') {
    generation += 1;
    camera?.stop();
    camera = null;
    clearPointer();
    preview.hidden = true;
    toggle.disabled = false;
    toggle.textContent = '开启手势';
    toggle.setAttribute('aria-pressed', 'false');
    showStatus(message);
  }

  toggle.addEventListener('click', async () => {
    if (camera) {
      turnOff();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      turnOff('当前浏览器无法使用摄像头，可继续用鼠标或触控。');
      return;
    }
    const request = ++generation;
    toggle.disabled = true;
    toggle.textContent = '正在开启…';
    showStatus('请允许本网页使用摄像头。');
    try {
      const { startCameraSource } = await import('./camera-source.js');
      if (request !== generation) return;
      const source = await startCameraSource({
        video, canvas, badge, status,
        onError: () => turnOff('手势识别已中断，可重新开启或继续用鼠标操作。'),
      });
      if (request !== generation) {
        source?.stop();
        return;
      }
      if (!source) {
        turnOff('摄像头权限未开启或设备不可用，可继续用鼠标或触控。');
        return;
      }
      camera = source;
      preview.hidden = false;
      toggle.disabled = false;
      toggle.textContent = '关闭手势';
      toggle.setAttribute('aria-pressed', 'true');
      showStatus('');
    } catch {
      if (request === generation) turnOff('手势模型加载失败，可重新开启或继续用鼠标操作。');
    }
  });

  const listen = (type, handler) => EventBus.on(type, ({ source, payload }) => {
    if (camera && source === 'camera') handler(payload);
  });

  listen(GestureEvent.HAND_MOVE, ({ dx, dy }) => {
    const limit = (value) => Math.max(-GC.maxDeltaPerFrame, Math.min(GC.maxDeltaPerFrame, value));
    getControls()?.rotate(limit(dx * GC.yawSensitivity), limit(dy * GC.pitchSensitivity));
  });
  listen(GestureEvent.TWO_HAND_ROTATE, ({ delta }) => getControls()?.rotate(delta, 0));
  listen(GestureEvent.ZOOM, ({ delta }) => getControls()?.zoom(delta));
  listen(GestureEvent.GAME_GESTURE, ({ gestureId }) => {
    if (gestureId === 'two_fingers') getControls()?.reset();
  });
  listen(GestureEvent.ROTATE_FRONT, () => {
    clearPointer();
    switchExhibit(1);
  });
  listen(GestureEvent.ROTATE_BACK, () => {
    clearPointer();
    switchExhibit(-1);
  });

  listen(GestureEvent.CURSOR_MOVE, ({ ndcX, ndcY }) => {
    clearPointer();
    if (!canPoint()) return;
    const x = (ndcX + 1) / 2 * innerWidth;
    const y = (1 - ndcY) / 2 * innerHeight;
    cursor.style.left = `${x}px`;
    cursor.style.top = `${y}px`;
    cursor.hidden = false;
    hotspot = document.elementFromPoint(x, y)?.closest('#script-hotspots button');
    hotspot?.setAttribute('data-gesture-hover', '');
    cursorTimeout = setTimeout(clearPointer, 680);
  });
  listen(GestureEvent.CONFIRM, () => {
    if (canPoint()) hotspot?.click();
    clearPointer();
  });
  window.addEventListener('pagehide', () => turnOff());
}
