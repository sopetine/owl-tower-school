import { open } from './lab.mjs';
export async function play(g, topic, step = 1, [w, h] = [360, 760], kid = 0) { const p = await open(); await p.size(w, h, 2); await p.goto(`http://127.0.0.1:8123/tools/dev.html?g=${g}&t=${topic}&n=${step}&kid=${kid}`); await p.until('window.m && m.task && m.t > .3', 20000); return p; }
