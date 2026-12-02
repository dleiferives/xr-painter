# Moonlit Studio: a mini Tilt Brush

**Student(s):** Dylan Leifer-Ives <!-- TODO: add partner name if working in a pair -->

**Live app:** TODO: https://&lt;username&gt;.github.io/&lt;repo&gt;/

A small VR painting studio in the spirit of Google's Tilt Brush, built with Three.js and WebXR. You paint in 3D space with three brushes: a smooth tube, a spray of small cubes, and a paint-ball launcher whose balls fly in an arc and stick to the walls, floor, easel and furniture as flat splats. Pick a colour from the paint pots on the palette table, pick a brush from its icon, change the brush size, and undo or clear your work.

## Controls

| Action | Quest 3 (immersive VR) | Desktop browser |
|---|---|---|
| Paint | Hold the trigger | Drag on the easel canvas |
| Look around | Move your head | Drag anywhere off the easel (scroll to zoom) |
| Pick a colour / brush / UNDO / CLEAR | Point at it on the table and pull the trigger | Click it |
| Brush size | Thumbstick up/down, or hold the grip and move your hand up/down | `[` and `]` |
| Switch brush | Point at an icon on the table | `1` tube, `2` spray, `3` launcher |
| Undo / clear | UNDO / CLEAR buttons on the table | `Z` / `C` |

Press **Enter VR** at the bottom of the page to start the immersive session. Instructions are also on the board inside the scene.

## Setup

No build step. It is a static site: `index.html` loads three.js r187 from the jsDelivr CDN through an import map. To run locally, serve the folder over HTTP (for example `python3 -m http.server`) and open `http://localhost:8000`. WebXR on the headset needs HTTPS, so test on the GitHub Pages URL.

## Starting example and changes

Starting example: three.js [`webxr_xr_paint.html`](https://threejs.org/examples/#webxr_xr_paint), with its `TubePainter.js`. The session setup, controller events, brush tip and grip-to-resize logic are reused from it.

1. **Themed scene in place of the empty grid.** A moonlit art studio with walls, an easel with a blank canvas, a palette table with six paint pots, brush icons and UNDO/CLEAR buttons, a lamp, a sculpture on a pedestal, a title and an in-VR instruction board.
2. **Brush system in place of the time-based rainbow tube.** The colour now comes from the paint pot you pick. Two new brushes were added (spray and paint-ball launcher with simple gravity and splats that stick to surfaces), plus a shared brush size, undo and clear (a `rewind()` function was added to a local copy of `TubePainter.js`) and mouse painting on desktop.

Other small changes: `VRButton` instead of `XRButton` (on Quest 3, `XRButton` starts a passthrough AR session), and resetting input and the desktop camera when you leave VR so the app keeps working when you re-enter.

## Files

- `index.html`: scene, controllers, picking, desktop input (adapted from the example)
- `js/brushes.js`: the tube, spray and launcher brushes
- `js/TubePainter.js`: three.js r187 `TubePainter`, with `rewind()` added

## Quest testing and known issues

TODO: add notes from testing on the lab Quest 3.

- Each brush has a fixed capacity per hand (tube about 11k segments, spray 20k cubes, launcher 3k balls). When one is full it stops adding paint; CLEAR resets everything.
- Paint-balls only stick to the room and furniture, not to other strokes.
- The Quest browser caches heavily. After a new deploy, reload or add `?v=2` to the URL.

## Credits

- three.js (MIT), including the `webxr_xr_paint` example and `TubePainter.js` by the three.js authors.
- Inspired by Google's Tilt Brush.
