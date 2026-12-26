// Жизнь дачи: приключения FUN, поездки, приветствия HOWDY, силы WOOD_AURA. Правила и помощники те же, что у Анталии (js/antalya-life.js).
import { play } from './core/sound.js';
import { DACHA, snowy } from './dacha.js';
export const FUN = [], WOOD_BITS = [], WOOD_AURA = {}, HOWDY = {};
export function dachaMake(W) { W.woods = { here: false }; }
export function dachaStep(W, dt, t, here) { const D = W.woods, Y = W.Y; if (here !== D.here) { if (here) play('woods'); else if (D.here && !Y.title) play('yard'); D.here = here; } DACHA.now = here && snowy(Y.pos.z) > .5 ? DACHA.frost : null; }
