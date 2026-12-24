// camera-follow.js — the camera: follows the messenger, looks ahead.
// Design intent: the camera never sits dead on the player. It leans toward
// where you are heading, so distant landmarks enter the frame early and
// pull you forward — criterion three in the brief, in one small file.

export class Camera {
  constructor(w, h) {
    this.x = 1500; this.y = 4300; this.w = w; this.h = h; this.zoom = 1;
  }
  resize(w, h) { this.w = w; this.h = h; }
  viewRect() {
    return { x: this.x - this.w / 2 / this.zoom, y: this.y - this.h / 2 / this.zoom, w: this.w / this.zoom, h: this.h / this.zoom };
  }
  toScreen(wx, wy) {
    return { x: (wx - this.x) * this.zoom + this.w / 2, y: (wy - this.y) * this.zoom + this.h / 2 };
  }
  follow(target, vx, vy, dt) {
    const lookX = target.x + vx * 0.85;
    const lookY = target.y + vy * 0.85;
    const k = Math.min(1, dt * 4.5);
    this.x += (lookX - this.x) * k;
    this.y += (lookY - this.y) * k;
  }
}

export function clampCameraToWorld(cam) {
  // Keep the frame mostly over the island while still showing sea edges.
  const halfW = cam.w / 2 / cam.zoom;
  const halfH = cam.h / 2 / cam.zoom;
  cam.x = Math.max(halfW - 500, Math.min(7680 - halfW + 500, cam.x));
  cam.y = Math.max(halfH - 500, Math.min(5760 - halfH + 500, cam.y));
}
