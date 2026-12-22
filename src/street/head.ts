/** An inner page's opening: its place on the street, live. It starts on exactly the still picture's frame, then breathes:
 *  the camera drifts and leans with the pointer, the snow falls, the customer strolls by, and scrolling lifts the view. */
import { Stage } from './stage';
import { between, shots, tallness, type Shot, type ShotName } from './shots';
import { clamp, lerp, lin, smooth } from './gl';

const host = document.querySelector<HTMLElement>('[data-place]');
if (host) {
  const shot: Shot = shots[host.dataset.place as ShotName];
  let born = -1, name = '', up = 0;
  try {
    name = sessionStorage.getItem('street:name') ?? '';
  } catch { /* no name kept */ }
  const stage = new Stage(host, {
    update(L, t, dt) {
      if (born < 0) born = t;
      const on = t - born, w = host.clientWidth, h = host.clientHeight;
      between(L, shot, shot, 0, tallness(w, h));
      const ease = smooth(clamp(on / 3)), sway = Math.sin(on * 0.16) * ease;
      const d = Math.hypot(L.eye[0] - L.aim[0], L.eye[1] - L.aim[1]);
      L.eye[0] += sway * d * 0.035;
      up += (clamp(scrollY / h) - up) * (1 - Math.exp(-dt * 6));
      L.eye[2] += up * d * 0.12;
      L.aim[2] += up * d * 0.05;
      // The customer walks past now and then, and comes back
      const loop = (on % 46) / 46, out = loop < 0.5;
      const go = smooth(clamp((out ? loop : loop - 0.5) * 2.6 - 0.35)), span = 5.5;
      const moving = go > 0.002 && go < 0.998;
      L.walkX = shot.walk + (out ? go : 1 - go) * span;
      if (moving) L.walkYaw = (out ? 1 : -1) * Math.PI / 2;
      // A streetcar every so often
      L.tramX = 58 - ((on + 30) % 48) * 9;
      L.thing = shot.thing ?? -1;
      // The visitor's own sign stays lit wherever they go
      const lit = name ? 1 : 0;
      L.neon = lin('#ff6a4d');
      L.neonOn = lit;
      L.power.yours = Math.max(L.power.yours, lit);
      L.lease = 1 - lit;
      L.flip = lit;
      L.tint = name ? [lerp(0.72, L.neon[0], 0.8), lerp(0.74, L.neon[1], 0.8), lerp(0.8, L.neon[2], 0.8)] : L.tint;
    },
  });
  const pause = document.querySelector<HTMLButtonElement>('[data-street-pause]');
  pause?.addEventListener('click', () => {
    const on = pause.getAttribute('aria-pressed') !== 'true';
    pause.setAttribute('aria-pressed', String(on));
    stage.pause(on);
  });
  void stage.start().then((ok) => ok && name && stage.world?.sign(name));
}
