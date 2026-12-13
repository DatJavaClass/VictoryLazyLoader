/*
File Name: stairs.js
Creator: Victor S. (DatJavaClass)
Associated Files: vll.js, tree.js
Exposed Vars: none
Exposed Funcs: drift, sweep
Desc: Player side Stairways repair, no world writes. When a scene's stairway list drifts from its flags, the list is rebuilt from the flags on this client and the viewed scene redraws. Runs on load, on create and on flag changes. Console handle on the module as stairs (sweep, drift).
*/
import { MODULE_ID } from './tree.js';

const SW = 'stairways'; /* Stairways module id */
const FIELDS = ['_id', 'name', 'scene', 'x', 'y', 'disabled', 'hidden']; /* compared per stairway */

const live = () => !game.user.isGM && !!game.modules.get(SW)?.active; /* players only, Stairways on */

const note = (m) => console.log(`VLL | stairways: ${m}`); /* debug line, F12 console */

const flagged = (s) => s.flags?.[SW]?.data ?? [];

const key = (rows) => rows.map((w) => FIELDS.map((f) => w[f] ?? '').join('|')).sort().join(','); /* order free fingerprint */

export const drift = (s) => !!s.stairways && key(flagged(s)) !== key(s.stairways.map((w) => w._source)); /* list differs from flags */

function heal(s, why) {
  if (!live() || !drift(s)) return false; /* in: scene, out: skip if matching */

  try {
    s.updateSource({ stairways: foundry.utils.duplicate(flagged(s)) });
  } catch (e) {
    note(`rebuild failed on ${s.name} (${s.id}): ${e.message}`);
    return false;
  }

  note(`${why}: rebuilt ${s.stairways.size} on ${s.name}`);
  if (canvas.ready && canvas.scene?.id === s.id) canvas.draw(); /* in: viewed scene, out: redraw it */

  return true;
}

export const sweep = (why = 'sweep') => game.scenes.filter((s) => heal(s, why)).length; /* count of scenes rebuilt */

Hooks.once('ready', () => { if (live()) note(`ready sweep rebuilt ${sweep('ready')} scene(s)`); }); /* in: player load, out: heal startup misses */

Hooks.on('createScene', (s) => heal(s, 'create'));

Hooks.on('updateScene', (s, change) => { if (foundry.utils.hasProperty(change, `flags.${SW}`)) heal(s, 'update'); }); /* in: flag change, out: recheck */

Hooks.once('init', () => { game.modules.get(MODULE_ID).stairs = { sweep, drift }; }); /* console: game.modules.get('victory-lazy-loader').stairs.sweep() */
