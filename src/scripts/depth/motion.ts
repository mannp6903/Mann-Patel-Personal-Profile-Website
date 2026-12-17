/**
 * Round 20 "Depth": GSAP and the plugins the scenes use, registered once. GSAP and every plugin are free since
 * Webflow's purchase (GSAP standard no-charge licence, THIRD-PARTY-NOTICES.md). Loaded only with a scene.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin, CustomEase);

/** The site's own curves (tokens.css), as GSAP eases. */
export const EASE = {
  out: CustomEase.create('site-out', '0.16, 1, 0.3, 1'),
  inOut: CustomEase.create('site-in-out', '0.65, 0, 0.35, 1'),
  in: CustomEase.create('site-in', '0.7, 0, 0.84, 0'),
  spring: CustomEase.create('site-spring', '0.34, 1.56, 0.64, 1'),
};

export { gsap, ScrollTrigger, Draggable, InertiaPlugin };
