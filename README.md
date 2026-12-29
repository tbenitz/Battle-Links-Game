# Battle Links

[Play the exhibition on GitHub Pages](https://tbenitz.github.io/Battle-Links-Game/)

Take a drive, chase the ball in a golf cart and finish on the green while rival golfers play their own shots. The default match puts you against three rivals at Championship Resort. Score comes from strokes and penalties. Tags break ties in Battle Golf.

## Throw off a swing

Press **G** at the first tee to draw the blaster and start the clock. Turn right toward Riley. Aim for the golfer during the amber **SWING!** countdown. Allow for projectile travel. For the biggest effect, land the hit just before contact. The stroke still counts, even on a tag.

- Hit a **leg** to buckle that knee. The golfer shifts weight onto the other foot and loses up to 35% power.
- Hit an **arm or hand** to knock the club off plane. A late hit can change the start line by about 13° and add sidespin.
- A **body hit** makes the golfer turn and brace, costing up to 24% power and 8.5° of accuracy.

The same rules apply to you. A nearby rival can line up a blaster when you start charging. The amber warning shows who is aiming and when they will fire. A quick swing can beat the projectile. A shield blocks the hit. After a hit, look for the direction and power loss on screen.

Teammates, protected greens and recovery immunity prevent swing interference. To contest putts, turn off **Protected greens** in Match Setup. Putts take a smaller penalty and have no added sidespin. After contact, hitting the golfer no longer changes the shot. The separate **Ball interference** setting governs direct ball deflections. Classic Golf and combat set to Off disable blasters.

## AI pace

Choose **Match setup → Exhibition → AI pace**. Slow is the default. The setting affects setup, swing, running, cart speed and combat cooldowns. Your controls and ball flight stay at normal speed. The Royale ring and finish timeout scale with AI pace. Remaining golfers fast-forward once you finish.

| Pace | First rival strikes | Full swing | Putt |
| --- | --- | --- | --- |
| Standard | 7–8 s | 2.2 s | 1.7 s |
| Slow | 12–14 s | 4.0 s | 3.2 s |
| Extra slow | 18–20 s | 5.6 s | 4.5 s |

## First round

1. Select **Tee off**. You start in third person. Press **V** to cycle cameras. Drawing a blaster switches to first person and returning to golf restores your previous camera. The clock waits for your first shot or movement. Open **Match setup** to share a seed or choose different conditions.
2. Hold right mouse to fine-tune the aim. Hold left mouse to charge, then release at the target mark. The power meter stops at full. In Precision or Simulation click once more when the contact marker reaches center.
3. After landing, **E** enters your nearby cart. Drive with **WASD**, or press **F** to track your ball and step out automatically. **F** also runs to the ball on foot. Stop beside the ball with a club equipped.
4. **Tab** opens the bag. Select a blaster or club, or cycle with the wheel. **G** swaps between golf and combat. **Q** uses a pickup and **X** switches inventory slots.
5. Putts need the right line and speed. Water and out of bounds each cost an extra stroke and return the ball to its last legal lie. The next tee opens after the scorecard. Remaining AI shots run at accelerated speed when you finish first.

| Controls | Action |
| --- | --- |
| H, right mouse, arrow keys | Recenter, zoom, aim |
| J / L, I / K | Draw or fade, backspin or topspin |
| Shift, Space, C | Sprint, jump or brake, crouch or slide |
| R | Recharge a blaster |
| M, B | Tactical map, standings |
| V, T | Cycle camera, replay the last shot in slow motion |
| P | Freeze for photography. Fly with WASD, Space and C. Shift speeds up flight. |
| Esc, F1 | Pause, guide |

Settings supports remapping, volume, sensitivity, renderer selection, five quality presets and the minimap. Standard gamepads can control on-course movement and actions. Menus work best with a keyboard and mouse.

## Match formats

- **Battle Golf** uses stroke play with optional combat and protected balls by default.
- **Speed Golf** adds 10 seconds per stroke to time spent on the course.
- **Team Battle** compares the two teams' average scores to par. Friendly fire is off and a projected shield can protect nearby allies.
- **Golf Royale** has a shrinking play area and cuts between holes. Time separates equal stroke totals.
- **Classic Golf** removes battle equipment and pickups. Turn off shot assistance to play for unassisted records.
- **Chaos Mode** gives shots extra speed, enables ball interference and adds cart jumps and turbo.
- **Free Roam** is solo practice. Reposition the ball on dry ground from the pause menu. Practice rounds are excluded from records.

## Implementation

The site loads directly from this repository. There is no build step, hosted game server, login or external runtime dependency. The `main` and `gh-pages` branches point at the same release. Publish updates by fast-forwarding both branches to the tested commit.

- `src/physics.js` integrates ball flight, spin, cup contacts, ground friction, impacts and cart dynamics. Both player and AI use the same fixed 120 Hz simulation.
- `src/match.js` and `src/battle.js` handle the golfers, vehicles, decisions, scoring, 12 tools and 34 pickups.
- `src/impact.js` checks the path of each bolt against the animated golfer’s joint positions. Procedural balance, shoulder and wrist reactions blend into the captured swing and follow-through.
- `src/world.js` and `src/land-*.js` generate the seeded terrain, landscaping, lighting, weather and landmarks. `src/map.js` uses a worker to draw the course from those terrain queries.
- `src/models.js` and the model modules combine a textured, skinned golfer with procedural accessories. `src/tour.js` decodes the shared mesh and motion clips. Shoulder and hip rotations, stride, ankle lift and wrist paths come from captured movement. Inverse kinematics keeps the hands on the club. Putting uses a shorter procedural pendulum. The cart uses seven body panels authored with [BOB](https://github.com/Bndrwe/bob) in `assets/model-cart.pipe` and converted into the indexed mesh data in `assets/model-shell.js`.
- `src/view.js` uses local Three.js modules. Auto prefers an available hardware WebGPU adapter and falls back to WebGL 2. Balanced and Low reduce GPU workload. Software rendering can be slow.
- `src/save.js` stores complete round records in IndexedDB and backs up preferences in OPFS when available. Data is local to the browser profile. Private browsing and clearing site data can remove records.
- `src/sound.js` synthesizes ambience, movement and equipment audio with Web Audio.

For development, serve the repository over HTTP (for example, `python3 -m http.server 8000`) and open localhost. Run `npm test` with Node.js 22 or newer. The tests exercise real shots across all ten themes, vehicle controls, ability rules, scorekeeping and a complete three-hole exhibition. No package install is needed.

## Scope and credits

This is a playable browser exhibition. The golfers share a fitted MakeHuman mesh, with individual outfits, skin tones and accessories. The full swing, walk and jog use adapted CMU motion capture. Distant golfers simplify to reduce GPU work. The courses combine photographed turf and skies, reduced tree and rock meshes, layered foliage, and procedural terrain, buildings and landmarks. Themes change the environment and conditions. Some landmarks are scenery only. The rendering budget prioritizes integrated graphics. The result still has visible stylization, especially in the architecture, palms, cacti, carts, first-person hands and distant scenery. Volumetric lighting and velocity-buffer motion blur are outside this build. Physical Chromebook performance still needs a device test.

Three.js r180 is distributed under its [MIT license](vendor/LICENSE). Barlow and Barlow Condensed use the [SIL Open Font License](assets/OFL.txt). See [landscape credits](assets/land-credits.md) for the CC0 sky and lighting sources. The title screen is original generated key art. Gameplay renders in real time.
