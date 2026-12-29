# Daudheim · Three.js engine kit

The game is a single-player static site. Serve the existing `dist/` directory over HTTP. It contains the original game source, assets and generated optional modules. Never delete it as a build step. The public build requires no package installation, server logic or editor. Saves and settings remain in the browser, scoped to the origin.

For a local copy, run the following from the project directory and open http://127.0.0.1:8080/ in a WebGL2 browser.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

## During play

| Control | Purpose |
| --- | --- |
| Settings → General → Lighting → Standard | Half-resolution contact occlusion and light shafts, quarter-resolution ember glow and fixed ash-and-iron grading. |
| Half-res N8AO | Replaces contact occlusion with N8AO with half-resolution sampling on the world depth buffer. |
| Fine N8AO + shafts | Increases occlusion quality and denoising. Both enhanced modes share the field’s light shafts and skip ember glow. |
| Settings → General → Shorelines | Scene depth samples solid objects as well as the riverbed. Terrain only skips the depth copy. |
| C | Crouch on land or dip below the surface in deep water. Press again to rise. |
| `river.html` | Save-free comparison. Drag to look, tap water for ripples, or switch to The Tor at night. Play here opens the corresponding unsaved weather session. |
| `?weather=clear&bank=1` | Start a playable field study at the riverbank. |
| F3 | Loads three-perf on first use. Press again to hide. Measurements include the cost of the overlay. |
| `?tools=1` then F4 | Opens Tweakpane for movement, recoil, fog, sunlight, water and grading. Reset tuning restores unit multipliers. Closing keeps changes in memory until reload. No multiplier is written into the save. |
| Inspect next frame in Spector.js | Opens an in-page WebGL2 command capture. The first capture imports Spector.js. No browser extension is required. Capture is expensive, so use a test session. |
| `?physics=1` | Activates Rapier and three-mesh-bvh upon field entry. The Eighth Horn sign swings when a projectile intersects its mesh. Up to 24 spent cases use continuous collision detection on a local patch of terrain and walls. |
| `?weather=clear&tools=1&physics=1` | Opens the existing no-save weather study to try both optional systems in the field. Settings still persist. |

The options can be combined. Outside the weather study, normal autosaves still apply. F3 and F4 require keyboard input during play. Unsupported float targets or a detected software renderer retain Standard lighting. The F4 readout shows the actual render path. First-person hands stay on their own layer. The custom character, projectile damage, cover and movement solvers remain authoritative. Do not use cosmetic rigid bodies to decide a hit or change saved world state.

## First-person framing

**EFP stance** is the default first-person pose for every two-handed firearm. Register long guns in the `val` slot in `dist/arsenal.js` regardless of calibre. The primary and secondary inventory slots share the same pose. Sidearms use `pm`. The bow, knife and tools keep their own handling. The game, cover probe and Model Viewer read the presets from `dist/viewmodel.js`.

Author in centimetres with +X right, +Y up and −Z forward. Rotations use YXZ Euler order in radians. Each table gives components in X, Y, Z order.

| Stance | Hip position | Hip rotation | Vertical HUD FOV | Eye to rear iron |
| --- | --- | --- | ---: | ---: |
| EFP | (13.4, −14, −30.5) | (0, 0.155, −0.024) | 64° | 22.5 cm |
| Sidearm | (11.5, −11.25, −36) | (0, 0.16, −0.055) | 62° | 31.5 cm |

To align a new gun, measure the sight height H and rear notch or aperture Z in receiver space. Use `ironDepth` for the aimed root Z. At full ADS the root is at (0, −H, −eyeRelief − rearZ) with zero rotation. Keep the rear and front sights on the centre ray. Glass attachments supply their own eye relief. Neither FOV changes when aiming. The player controls world FOV (75° default). Powered optics sample the scene inside the lens. Binoculars are a separate full-screen tool.

| Rig | H | Rear Z | Aimed root Z |
| --- | ---: | ---: | ---: |
| KBP-9 | 1.67 | 1.30 | −32.80 |
| SP-Talon | 4.29 | 0.77 | −23.27 |
| StK-47 | 5.79 | −12.68 | −9.82 |

The rig blends into ACTION (12.5, −10, −41.5) and (0.015, 0.16, −0.055) during authored reloads and the opening inspection. Keep grip and contact keys in receiver space.

The KBP-9 magazine exchange starts from ACTION plus (−6, −1.15, 1). The overhand pull maintains Y = −11.15. Use `node --test tests/weapon-framing.test.mjs` to verify camera projection, all hip sockets, sight axes and reload clearance.

### Weapon inertia · first person

**Balanced** is the default. Read `cfg.inertia` through `inertiaMode` in `dist/inertia-presets.js` to handle absent and invalid saved values. Light shortens recovery and limits the camera. Heavy retains the original 100% preview setting. EFP supplies the two-handed rest pose. Preserve the other weapon classes’ distinct sockets.

- **Starts and stops.** Drive forward and lateral lag from actual player travel. Follow each signed axis at two rates and damp the difference. The weapon trails acceleration, recentres at constant speed and carries through a stop. Reverse through the same state so opposing impulses cannot stack.
- **Turns and contact.** Let the hands follow the eye around a shared pivot. Blend out the old turn sway as Heavy takes over. Keep the camera response smaller than the weapon response. Time it to foot contacts, takeoff, landing, crouch and lean. A blocked step produces no footfall pulse.
- **Weight.** Use the equipped mass in kilograms, with the fitted weapon’s reach as a fallback for long guns. The response factor is `preset.response × (0.60 + 0.40 × √(kg / 3.8))`. Apply the hand and camera multipliers separately. These are shared multipliers. New weapons need no individual inertia clips.
- **Aim and contact points.** Fade free carry and camera offsets by `1 − smoothstep(0.02, 0.92, ADS)`. At full aim, limit iron-sight motion to translation along the centre ray and rotation around that ray. Restore nominal relief at rest. Bypass this response for glass optics. Preserve grip sockets, reload and inspection contacts, bow draw, knife strikes, recoil, aim input, shot direction and cover clearance.

**Equipment changes.** Give the outgoing rig 90 ms of the 230 ms weapon switch. Carry excess frame time into the 140 ms draw. Lower the whole assembly before replacing the model or projection. Identify duplicate models by inventory key. Reverse partial progress on cancellation. Transfer ownership of the hands to tools after the holster clears. The opening check and skinning keep their authored timing. Draw the FM-500 with 1 before attacking.

**Walking on iron sights.** Sample the 28-frame Aim Walk Alt 3 cycle at 30 Hz, weighting standing and crouching by 0.70 and 0.50 respectively. Reduce the crouched rate to 75%. Project the six channels onto axial travel and roll. Smooth those channels with a 55 ms time constant and limit the strafe contribution to 0.020 radians. Check a receiver point behind the notch at 432 lines as well as the centre ray. At full aim the point should travel less than 0.7 pixels vertically on a steady walk and 2.25 pixels across the test reversal. Use resolved ground displacement and fade with gait. Keep the glass optic and cover exclusions.

**First-person firing.** Feed each discharge once into `dist/shot-motion.js`. Advance each impulse by elapsed time independently of the gameplay kick timer. Keep four overlapping impulses for the 85 ms action and a maximum 330 ms recovery. Capture mass, preset response and the brace at discharge. Increasing aim may damp an existing response. Lowering aim must never enlarge it. Apply the combined receiver transform before wrist IK, rotating both sights together about the eye. Reset on equipment changes and inspection. Leave camera recoil, ballistics, cover checks, bolt travel and ejection on their existing clocks.

**Action contacts.** Read magazine travel and receiver cant after the weapon pose has been solved. Apply the filtered response to the shared parent. Blend into a stride-driven sway through the reload and reverse that blend on return. Smooth the receiver before arm IK and use continuous magazine travel response across 18 cm. Keep the extra action offsets at zero at both ends. During the opening check, compensate for the change from 62° to 64° at the authored 51.5 cm handle depth. Check the held pose with `tests/homecoming.test.mjs`.

**Implementation.** Attach the complete first-person rig to the shared pivot in `dist/weapon-inertia.js`. Drive `dist/weapon-contacts.js` from the same contact events as the footsteps. Apply the small camera offset only while drawing the world and restore the gameplay camera before the next simulation step. Within the existing 65 mm muzzle clearance margin, yield to the cover pose. Keep blocked fire and ammunition rules independent of visual motion.

**Acceptance.** Run `node --test tests/{equipment-transfer,weapon-inertia,weapon-framing,weapon-recoil,shot-motion,cover-tilt}.test.mjs`. Compare starts, braking, strafe reversals, fast turns into aim, jump landings, lean returns and sprint stops against the reference. Check the StK-47, SP-Talon, KBP-9, compound bow and FM-500. Verify stable sight alignment during aimed tracking, no wrist separation, no clipping at cover and no residual movement after settling. Run live combat and frame-pacing checks separately from visual review.

## Valley renderer

- Draw the western Vanaheim skyline in the existing sky pass before the near highlands. In `dist/vanaheim.js` keep the 1881 × 836 plate at a single focal length for both axes. The main hall at source x = 1080 faces −X. Keep the afternoon eclipse on the shared solar path. Anchor the seven animated water highlights to the painted ledges. When replacing the plate, check the source coordinates and the lower stair view at 15:36, then check the weather veil under Niflmist.
- The eastern giant uses a transparent 1536 × 512 WebP in the existing sky pass. Keep the notch facing east, the base behind the nearer spurs and the rock silhouette fixed as clouds move. Use the snow already in the plate to guide the stepped lighting in `dist/jotunheim.js`.
- Use the world-space bearing in `dist/ash-wind.js` for the southern volcano (+Z), its reflection and its delayed sound. Ash travels down and north (−Z). Integrate cloud motion across weather transitions. Check both horizon resolutions and the opposite Niflmist flow with `node --test tests/muspelheim.test.mjs tests/horizon.test.mjs tests/niflmist-flow.test.mjs`.
- The near mesh packs 16 m terrain cells by visibility. The ground and water share vertex positions and have separate draw ranges. The distant wedges reuse the same water material, with world XZ as the texture and wave coordinates. The 32 m tree sectors and 12 m town cells use camera and fog bounds. The draw index may change each frame. Rain cover, sight and shadow proxies use the immutable geometry instead.
- The directional key covers 55 m and snaps in light space. Four lamps crossfade by distance with hysteresis. One of these lamps contributes to a pooled downlight shadow, independent of the flashlight. A separate flash light covers short firing events. Distant fixtures keep their emissive art and a depth-tested halo. Keep terrain, sky and water out of the caster list.
- The first transparent water draw copies opaque depth into the idle viewmodel depth attachment. The viewmodel clears its own target after the water has finished. No color surface samples its own framebuffer. Underwater skips the copy, atmospheric post and glow. The camera test uses the mean water plane. The volumetric pass marches six samples in software mode and twelve on hardware.
- The F4 Water and light folder edits shader parameters for this session. Changing the water level updates rendered shoreline masks, ripples and immersion. It leaves the terrain waterline used by swimming and navigation unchanged. Reset the folder before testing gameplay contacts.
- Field combat owns the projectile and case pools. Observer callbacks in field-contact.js only see the unobstructed segment. Keep damage, penetration and faction decisions independent of the water surface. Submit live impact fragments in one instanced draw.

## The Ouroboros · v191

The comparison build is v190, commit `cf38af50`. Version 191 uses the recovered map with a corrected north approach and revised crossings. Source checks and visual acceptance are separate. Keep the title startup independent of the survey.

### Terrain and planting

- Use metres, +X east and −Z north. In `hydrology.js` the centreline expands once, by 1.24 on X and 1.21 on Z. Its rounded control polygon encloses 856,649.5 m². Use `trace` for the curved channel. Reserve water, bridge landings and intake space before placing camps or levelling foundations.
- Preserve the dry bank profile around Wayside Bell before grading. The v190 grid in `tests/tor-fringe.test.mjs` covers X −88…88 and Z −160…87 inclusive at one-metre intervals. It compares bed, walking surface, meadow and mineral masks after site registration. Inspect the north stair, both gates, the burnt pickup, forest transforms and approach lanes separately. The 184 m gate radius in `wayprint.js` keeps the old road paint and Muninn streets through this rectangle.
- Sample `biome` for continuous weights. The woodland transition runs from roughly 611 to 955 m with local variation. Use the same distribution for terrain, vegetation, air and habitat. Locality names can change abruptly. Materials, wind and sound must blend across diagonal divides. Keep the forecast, costs and hazard clock under simulation control.
- On the walkable Frozen Host, `frozen-host.js` packs 60 poses into a single nearest-sampled texture with 465 shallow and 292 deeper placements. Inspect both layers through the ice under moving powder. Keep the figures out of the actor and collision lists. Across the south, aim root plates back at the vent and fallen trunks outwards from (0, 1950). Check stone collision along oblique faces and downhill edges even after the instances leave the view.

### Bridges, freight and old saves

- Use `bed` for the underlying terrain and `ground` for supported travel. In `river-works.js` both banks climb to the shared crown. Use the same `crown` profile for the planks and the two opposing `footStairs` registrations. Swing clearance stays at 0.11 m. Wood takes precedence over the river below. Extend road paint and the planting setback 9 m beyond each landing. End timber support at the last board.
- Keep seven ring crossings and thirteen tributary crossings open to walkers. Check both directions at the centre and on both sides, with reversing and planted feet at the crown. Include Moormill. At Brunnenwerk, sample the submerged bed beside and beneath the wooden walk and the dry approach to a suggested refuge.
- After changing water, obstacles or a link, run `node tools/reach-roads.mjs` and then `node tools/camp-routes.mjs`. Inspect the generated changes. Run `node tools/road-clearance.mjs` against the planted world. It samples 71 links and 198 exits outside The Tor at intervals up to 0.10 m using a 0.34 m radius. Test the gates separately. Follow a convoy, compare the Muninn trace with the painted track and check access to the receiving counter.
- Preserve stop IDs, discovery keys and the v190 lengths in `watershed-miles.js`. On an unmarked checkpoint `vault.js` clones the input before migration. `migrateRoads` rescales travelled metres and scheduled breaks, keeps terminal waits and rebuilds occupied camp exits. Drop obsolete excursions and ambush paths. Retain the roster, cargo, casualties and random seed. New snapshots carry `watershed=1` to prevent a second conversion.
- Check displaced pins, lockers, recorder cases and outstanding work against the moved sites. Keep quoted pay fixed. Recover stranded stashes and the traveller on clear, dry ground where needed. Keep Messel on its own floor. Test an untouched v190 checkpoint twice, then save and reload the converted session. Identify synthetic fixtures in reports.

### Field review and context recovery

Open `/survey.html` for overhead relief. Use `/river.html?reach=east` for Spur Camp. The live study also has Riverbank, Submerge and The Tor cameras. The original ten regional views are listed below. Use `field-views.js` for the current camera register.

| Area | Field views |
|---|---|
| River | `bridge` Brunnen Bridge |
| North | `north` Station Six · `lake` The Frozen Host |
| East | `east` Spur Camp · `fells` Grey Fells |
| South | `south` The Burn Scar · `ash` Unterbrand · `sulfur` Sulfur Fields |
| West | `west` The Orchard Weir · `grove` Western terraces |

The 16 stops added in v193 complete the set of 26 walking destinations. Use the key as the value of `reach`, as in `/river.html?reach=rim-7`. Check the matching `fieldEntry` on foot for clear ground, collision and the direction of view.

| Route | Additional views |
|---|---|
| North | `radio` Heimdall Relay · `rim-7` Mimir Polar Station · `rim-8` Schlehdorn · `ruin-47` Steinau Werke |
| East and approaches | `pump` Brunnenwerk · `quarry` Steinbruch · `rim-0` Wolfsgrund · `ruin-92` Kobalt Relais 92 |
| South | `camp-6` Farnberg · `rim-6` Sichelbogen · `rim-10` Mimir Thermal Station · `ruin-70` Hasel Rangierhof 70 |
| West | `green` Idunn’s Garden · `train` Dornental Yard · `rim-3` Erlenbruch · `ruin-80` Kobalt Rasthaus 80 |

The v194 survey has 34 named views. The eight under **Patrol shelters** support live WebGL inspection or a labelled field photograph. Leave **Play here** unavailable at these cameras. Keep them out of the walking entry list so a study cannot start inside an active patrol perimeter.

At one of the 26 walking destinations, use **Play here** to enter an unsaved weather study with the selected conditions. The weir camera looks over water, so the walking entry is on the dry south bank. Keep `reach` subordinate to a recognised weather study. A normal deployment must use its saved or opening position.

When the browser cannot create a WebGL2 context, `river-preview.js` labels the static view and selects the matching photograph from `survey/`. Check every registered still, the map link and **Retry 3D**. Refresh photographs at 512 × 288 without controls when changing a camera. The viewer cache key includes every plate. A photograph cannot verify simulation, controls or a restored frame.

For an existing context, `field-loop.js` owns one frame queue. Loss stops scheduling. The study warms up hardware in batches of 72 without asynchronous program polling, which can outlive a context in Three.js r172. On restoration, reattach the Three.js shadow manager to the existing proxies, resize the display and post targets, and draw with zero elapsed time. Ignore obsolete fence results after a loss, resize or visibility change. Clear the loading notice only after the current draw completes. On software renderers the study caps the buffer at 512 × 288 and waits on each frame. A failed draw or fence exposes a retry.

Use `tests/field-loop.test.mjs` to exercise scheduling. Separately induce loss during setup, during the first outstanding frame and after the first visible draw. Hide and show the tab, resize, switch regions repeatedly and turn the camera. Confirm fresh geometry, water and shadows, a responsive torch and a single continuing loop in the browser.

## Orchard Weir and Unterbrand · v192

Keep the new house geometry in `dist/ruined-houses.js`. Use the existing atlas and assembly helpers in `dist/expedition-kit.js`. Select the ruin variants only in the `weir` and `ashVillage` scenes in `dist/field-works.js`. Other worksites still use the shared shed and kiln. Preserve their meshes, atlas regions and materials.

- **Orchard Weir** (−1160, 475). Keep the scene origin at `waterline` and retain the aqueduct at its existing transform. Set the five houses at different depths through their geometry and placement. Check the roof ridges from above and near the surface with both shoreline settings. Water must cut through the roofs naturally as the camera moves. Keep the basin and water level fixed.
- **Unterbrand** (−361, 1055). Use the existing ground and clearing. Replace the house and kiln silhouettes with broken walls, fallen roofs, charred rafters and a shattered low chimney. Embed the debris in the ash. Keep the drill rig, cargo, camp gear and access to the field record in place.
- **Checks.** Inspect `/river.html?reach=west` and `/river.html?reach=ash` against v191 with matching light and camera. Use **Play here** to check the approaches at eye level. Test the collision bounds of surviving walls and the gaps beside them. Retain the story IDs and check the field notes and salvage on a resumed visit. Run `node --test tests/field-works.test.mjs` and `node tools/road-clearance.mjs`. Refresh the two survey photographs after the final geometry pass.

## Field sites · v193

Use `district(site)` in `field-works.js` for placement. It returns `mid` inside 640 m. Three named worksites in that band receive new fittings. Keep the remaining central sites, The Tor, the Orchard Weir and Unterbrand intact. Counts below come from the settlement, ruin and post registers. The two story scenes at Station Six and Spur Camp are separate.

| District | Small traders | Working yards | Regional ruins | Capturable posts | Shrines |
|---|---:|---:|---:|---:|---:|
| Woodland approaches | 2 | 1 | 0 | 0 | 0 |
| North | 4 | 1 | 18 | 17 | 7 |
| East | 5 | 1 | 16 | 19 | 2 |
| South | 4 | 0 | 22 | 21 | 4 |
| West | 5 | 2 | 15 | 17 | 2 |
| **Updated sites** | **20** | **5** | **71** | **74** | **15** |

- **Traders.** Keep `camp-1` through `camp-3` unchanged. `trade-layout.js` places equipment at `camp-4` through `camp-12` and `rim-0` through `rim-10`. Eisenwall and Moosgrund are the two approach camps. Install `trade-detail.js` fittings through the expedition atlas at the camp origin. The staffed labs remain at `rim-7` and `rim-10`. Retain the south doors, shelter bounds, desk and supply points, station notes, fire, locker and trail pack.
- **Yards.** `market-industry.js` adds equipment to Brunnenwerk, Idunn’s Garden, Heimdall Relay, Dornental Yard and Steinbruch. Brunnenwerk is the approach yard. Run the builder inside the existing isolated village pass. Keep seeded surfaces elsewhere stable. Check the pump intake below water and the line above the timber walk. Keep a dry route to each counter, record, fire and work area.
- **Story scenes.** `survey-wrecks.js` supplies the snow gauge and damaged equipment at Station Six and the hoist at Spur Camp. The `stationSix` lab uses the bunker shell without the live lab lighting. Keep the interior registered in `expedition.js`. Test the door and the gap between the gauge and drill. Keep the two story IDs and note positions stable.
- **Ruins.** `ruin-works.js` adds one assembly per regional clearing to the existing expedition group. Preserve the first 30 entries and the order of the full register. The second word of each regional name selects Funkstelle, Werke, Lager, Rangierhof, Rasthaus, Relais or Heilstätte. Changing a name can remove its geometry. `ruin-fabric.js` shares one 256 × 128 atlas and applies the same turn and reflection to walls and faces. Convert wall heights from the site origin to local ground once. Check survey camps and the freight bend at Aschenau before moving a span.
- **Posts.** `watch-works.js` keys the fixed fittings by district, original team and saved post index. Keep the living banner and current ownership separate. Leave room for seated crews, alarm wires, supplies and both exits at each capturable camp. Test the disc and uprights separately at shrines. The global network still has 99 capturable camps.

Run the field tests below. Check route clearance separately from interior access. Walk around an arch, crouch against the uprights and jump beside closed equipment. Verify that changing ownership, returning after a save and crossing a visibility boundary preserve the expected occupants, salvage and collision.

```sh
node --test --test-concurrency=3 tests/{field-works,trader-works,market-industry,ruin-works}.test.mjs
node tools/road-clearance.mjs
```

## Patrol shelters · v194

Use the original index `i` from `hideouts.entries()` in `expedition.js`. Filtering out shrines before assigning indices changes the placement and equipment at later posts. Skip the 16 Sun Choir shrines, including the one in the woodland.

| District | Desk | Charger | Supplies | Duty tents | Second shelters |
|---|---:|---:|---:|---:|---:|
| Central woodland | 9 | 7 | 9 | 25 | 5 |
| North | 4 | 8 | 5 | 17 | 5 |
| East | 6 | 6 | 7 | 19 | 6 |
| South | 9 | 6 | 6 | 21 | 3 |
| West | 5 | 7 | 5 | 17 | 4 |
| **Total** | **33** | **34** | **32** | **99** | **23** |

- **Selection.** `patrolKind(site, i, reserve)` in `field-works.js` combines district, original team, post index, role and exposure. Round four times the strongest regional biome weight to obtain the exposure band. In the north, bands 0–2 retain the woven edge and bands 3–4 carry the snow bank. The index modulo three gives freight (charger), stores (supplies) or ledger (desk) in that order. The second shelter takes the rest role. The table counts duty tents by role. Use the original team on the site for fixed material choices. The original survey gives 33 posts each to the Rogues, Black Toll and Wolfshead. Keep current control in the existing camp state. Changing the banner must leave geometry and collision stable.
- **Fittings.** Of the 33 original Black Toll posts, 17 have ledger tents with lever presses and 16 have stores tents with receipt racks. The latter use a folding scale arm on the roof. The wall-mounted spring balance in `patrol-fittings.js` requires a Black Toll freight tent. The current survey has none. All 33 Wolfshead posts and one Rogues post have chargers. Keep these fittings independent of current ownership.
- **Placement.** Use `patrolPitches(i)` from `camp-sites.js` in both the expedition and ground cover passes. The duty tent stands at local Z −4.63 m, with X +2.52 m for odd indices and −2.46 m for even indices. Where `i % 4 === 3`, retain the sleeping shelter at (+2.51, +4.90) facing north. Exclude ground cover at both footprints before room registration. Keep the hearth, seats, gear, alarm wires and both route exits clear.
- **Interior.** `patrol-shelter.js` builds the outer form. `patrol-fittings.js` hangs equipment clear of the aisle. `expedition-kit.js` supplies the same atlas, floor, two bedrolls, wall boxes and amber lamp as the open tent. Preserve the 2.31 × 3.11 m room with a dirt floor. Check the door centre against the rotated room, the side walls against the canvas and the lamp against the interior. Register each room and lamp once. Keep the shared open and zipped expedition tents available to other sites.
- **Airborne camera.** In `expedition.js`, register each patrol shell with `patrolCover()` from `patrol-shelter.js`. Use the mesh bounds, including projecting hoods, and reverse the offset for the sleeping shelter. Outside Messel, when `p.y > 0`, `game.js` applies `limitPatrolEye(cam.position)` before `frameAim`. Cap the eye at 1.77 m above the site through the first 0.09 m beyond the bounds. Raise the limit by the additional distance until the eye is 0.84 m clear. Change only the camera height. Preserve the player’s movement, jump trajectory, collision boxes and registered room.
- **Checks.** Run `node --test tests/{patrol-shelters,camp-control,camp-flags,regional-visits}.test.mjs` and `node tools/road-clearance.mjs`. Walk in and out of both orientations. Check standing and crouched clearance, headroom at the apex of a jump and weather cover at the door. Confirm the banner and saved owner after a capture, a reload and a return from outside drawing range.

## Build and tests

Use Node 24 and npm from the project directory.

```sh
npm ci
npm run build
npm test
node tools/title-size.mjs
```

Three.js is pinned to r172 to match the field renderer and its shaders. The build checks both shipped Three files byte for byte. It bundles each optional module separately, shares the local Three entry, copies decoder files and emits notices. `npm run build` removes the local-only Studio bundle. The built-in test runner covers the existing game and new loaders, shader pass setup, physics, camera, effects and lazy module boundaries.

The size report follows static imports from main.js, with gzip level 9 applied to each file independently. On Node 24 the v48 title used 86 scripts, 521,723 gzip bytes. The revised title uses 59 scripts, 206,456 gzip bytes. JavaScript now loads later for character creation, model viewing and world entry. These numbers exclude media, CSS, HTML, request overhead and dynamic imports. They measure neither time to play nor frame rate.

## Authoring

- `dist/main.js` manages screens, input, settings and transitions. `dist/game.js` owns field updates. Small `dist/field-*.js` adapters control when optional systems load. `dist/figure-loader.js` handles cancelled portrait previews.
- `engine/` contains editable integration code. `tools/build.mjs` generates the optional entries in `dist/lib/`. Change the source and rebuild. Avoid manually editing the minified outputs.
- `engine/atmosphere.js` runs pmndrs passes directly over existing world buffers. Its CustomShaderMaterial uses the glslify sources under `engine/shaders/` for weathered stone. Use it only for compatible Lambert or standard materials without conflicting shader hooks.
- `engine/dynamics.js` runs at a bounded 60 Hz fixed step, with pooled case meshes and a revolute joint for the sign. The ordinary game runs without that WASM module.
- `engine/gpu.js` provides a separate WebGPURenderer factory and a TSL wet stone material for future scenes. For a dedicated canvas, import `./lib/gpu.js`, await `createNodeRenderer(canvas)` and assign `dampStone().material`. Use `{forceWebGL:true}` as the second argument to check fallback. Existing field GLSL and postprocessing remain on WebGL2. A scene migration will need equivalent node materials and passes.
- The profiler uses a local WOFF copy of the existing IBM Plex Mono font. Third-party license notices are in `dist/lib/`. No additional physics or panel libraries are required.

### Camera animation

Run `npm run studio`, serve the same folder on loopback, and open http://127.0.0.1:8080/?studio=1. Enter a new character's opening. Homecoming pauses for editing. Scrub the camera offsets in Theatre Studio, then choose **Export JSON** or **Resume game**. Scrubbing is silent. The neutral keyframes preserve the original opening. Each frame applies offsets after the authored camera pose. Reload to start a fresh editor session. Studio can retain local edits in browser storage.

The exported file is project state for `createTimeline(camera,state)`. It does not automatically change published scenes. Review an edited sequence in a local build before adopting it. The standalone Theatre Core adapter remains available in `dist/lib/timeline.js`. Studio uses one shared copy of Core and Dataverse in a separate local-only bundle. Run `npm run build` before publishing and serve only `dist/`.

### Imported models

```sh
npm run pack-models -- source/prop.gltf dist/models/prop.glb meshopt
npm run pack-models -- source/prop.glb dist/models/prop-draco.glb draco
```

Choose one codec for each output. Meshopt uses gltfpack with the r172-compatible EXT extension. Draco uses glTF Transform. Both commands decode and validate staged geometry before replacing the destination. Always keep the source and visually review named attachment points, skinning and animations after quantization. No existing game assets were re-encoded.

```js
const {modelLibrary}=await import('./lib/assets.js')
const models=modelLibrary()
try {
  const gltf=await models.load('./models/prop.glb')
  scene.add(gltf.scene)
} finally {
  models.dispose()
}
```

### Sprite sheets and WAV cues

Use a local OpenVFX registry and an existing preset you have rights to use. Substitute the actual grid, frame count and playback rate.

```sh
npm run import-vfx -- ./registry impact ./dist/effects 4 4 16 24 ./impact.wav
```

The WAV argument is optional. The importer verifies the registry files and refuses to overwrite a preset directory. Load its clip.json, atlas.png and optional cue.wav locally. Pass a Three texture, the clip metadata, an attached AudioListener and WAV ArrayBuffer into `await createImpactPool({scene,texture,clip,listener,wav})` from `./lib/impacts.js`. Call `pool.play(position)`, `pool.update(seconds)` each frame and `pool.dispose()` at teardown. The caller owns the original texture and listener. No additional effects or audio play in the default game.

## Character and crowd update · v50

The private character workshop has its own project, dependency lock, static distribution and hosting. It takes a one-way snapshot of the display rigs and authored models. No workshop bundle, capture model, Blender file or dev editor is requested by the game. Existing F3 and opt-in F4 instruments are still lazy.

- The movement solver indexes actors in 2 m spatial cells. It resolves horizontal disc contacts with vertical separation before committing movement, including local patrols, faction and road squads, eligible land creatures, stationary contacts and the Tor crossing. Actors try a tangent or back out of an obstructed lane. A blocked spawn retries placement. This local strategy does not schedule global routes or guarantee throughput in a packed passage. Player input stays authoritative.
- Patrol stride and gait use actual movement. At close range the model solves two feet against local terrain, locks stance contacts, and updates private garment positions. Distant actors use shared geometry. A constrained shoulder-to-hand solve moves the rifle into reach. Use the fitted muzzle socket for the flash and sample the shot origin before recoil. In dist/discharge.js, project the first-person tip through both cameras and let the swept round guide subsequent tracer samples. Clip NPC streaks at the firing ray’s first obstruction. Clear flashes on rig reuse. In dist/patrol-motion.js, commit the burst length on the first shot, recheck clearance on every shot and give an empty magazine the full weapon reload interval. Repeated flinches must preserve the pending reload. Fixed arm links and prop-relative wrist sockets are shared by conventional first-person rigs. Bespoke finger shape libraries, the authored VAL, the tape handoff and the clerk's hand retain their own local contact logic.
- The first six fixed simulation ticks blend between captured live transforms and the impact solver. Save data remains compatible. Casings use a single extraction event for ordinary and optional world physics rendering.
- Run `npm test` and `node tests/crowd-bench.mjs`. The latter measures solver overhead on open terrain in Node. It does not benchmark rendering or AI in a browser.

## Field Operative · v52

Keep the undyed cloth and shared uniform panels in private CPU buffers. Copy their pixels into each new atlas before applying faction dyes and insignia. Test independent textures in `tests/uniforms.test.mjs`.

The SPEC-2047 Field Operative uses M01 body cuts. The operative modules share a 256 px atlas with a 64 px cloth repeat. field-cut.js supplies separate packed and loose fits for the folded hood, straps, chest shield and six pouches on one 128 px sheet. Print sleeve shields into the arm atlas. Keep the Patrol visor and Respirator liner distinct. Keep the hood on the torso, sleeve patches on the upper arms and the mask and headset on the head. Keep both thigh cuts independent of other uniforms when swapping kit. Both thighs use the same mirrored utility pouch and webbing pattern. Reuse the arm, forearm and hand bind meshes. The radio pack has plain webbing. The separate pelvis follows the hips. Legacy fallen patrols derive that transform from the stored torso when restored.

Open /?model=npc-field-operatives to review the live patrol rig and its detail views. Add &view=Trousers for the rear tailoring view, or use the exact name of any available pose. The separate Field-Operative.png and Field-Operative-Helmet.png plates show the model in neutral lighting. None of those assets is fetched by the title screen.

To regenerate the standalone GLB, run node tools/operative-model.mjs /absolute/path/Field-Operative.glb. This authoring step bakes the patrol skeleton and nine animation clips into a modular GLB and compares its sampled vertices to the in-game geometry. The portable materials approximate the runtime shader. The workshop keeps this portable variant separate from the live procedural rig. The GLB and its exporter are not runtime dependencies.

## Character grips and arm constraints · v53

The patrol, resident and post carriers use the same receiver sockets and tapered gloves. Each glove combines a palm and five continuous finger surfaces into one draw. Seam and pad shading live on the vertices. The Field Operative's boot laces are painted into the existing textile atlas. For a live detail view, use `/?model=npc-field-operatives&view=Hands` or `&view=Boots`.

- Bind an imported model with `const rig = bindArmRig(root)` once. Read the rest data from inverse binds before retargeting. Apply `rig.limitTarget(endBone, worldTarget)` before the IK iterations, then `rig.apply(true, false, endBone)` after mixing and solving. For mixer-only updates use `rig.apply()`. The report and its entries are reused. The Workshop applies these steps and can display corrected poses under Inspect. Its retargeter and diagnostic renderer remain separate from the game.
- The live carriers use an analytic two-link solve in torso coordinates. ArmConstraintSolver keeps the shoulder fixed, places the elbow toward an outside pole, and caps reach at 98% of the summed lengths. Elbow flexion stops at 140°. Requested roll is capped at ±90° and distributed 65/35 between the forearm and wrist. The cuff pivot follows wrist swing while the palm stays on the receiver. FingerPoseSanitizer uses local neutral frames and a separate thumb saddle. The register clerk has a dedicated local-axis adapter. Static hands on props remain rigid.
- Inside 22 m the off hand can release, search, reload or handle tape. Beyond this cutoff held poses use shared geometry. The three poses are RIFLE_GRIP, PISTOL_GRIP and RELAXED. Current patrols use long guns. The exported 49-joint rig carries 30 finger joints. Aim and Reload forearm rotations use 96 Hz keys to preserve the hinge between 24 Hz source frames.
- The player’s M01 rig supplies the equipped shadow. Only the illumination pass may reveal the rig in the field. Keep the inventory figure and Model Viewer independent.
- `node tools/title-size.mjs` reports 59 static modules and 206,513 gzip bytes, unchanged from v52. Test the body, pose cache, signed hinge and painted atlas with `npm test`. The optional export and Workshop have their own validation.

## Field Operative · v55

The patrol model, rifle, gloves and single-lens F–42 total 3,274 triangles in 14 visible meshes. Firing adds two short-lived flash meshes (122 triangles). The portable GLB preserves the same 3,274 triangles in 22 editable objects with one 49-joint skeleton. Its nine clips are Idle, Walk, Aim, Reload, Crouch, Crouched aim, Crouch walk, Stairs up and Stairs down. The backpack has a contoured shell, upper and lower compartments, side pockets and radio. Zippers, webbing, laces and the recorder display are painted. Regenerate with the command above.

- The 256×256 cloth atlas includes the 64-pixel camouflage repeat, dark boot laces, equipment surfaces, cutout mantle hem and a 32-pixel recorder face. The F–42 on other actors, the archive, the tape exchange and the recorder study use the same single-lens painting. The study at `/?model=world-camera` includes a separate removable cartridge. The canvas uses nearest sampling, no mipmaps and a 0.5 alpha cutout. The headless exporter reads the same RGBA buffer.
- Open `/?model=npc-field-operatives&view=Walk`, then select Crouch, Crouched aim or Crouch walk. The walk places boot centres about 168 mm apart. Stopping in cover lowers the right knee. Moving low uses a separate two-foot gait. The clip sampler poses the live rig directly so the timeline can seek in either direction. The in-world solver also uses travel direction, planted contacts and terrain heights. Distant figures retain the rigid approximation on flat ground. Stair contacts remain active at distance independently of finger detail.
- Run `npm test` to check rig dimensions, primitive use, atlas settings, the single lens, firearm contacts, floor contact and crouch clearance. The separate Workshop tests validate the exported loops and intermediate joint rotations.

## NPC combat stance, reloads and steps · v182

At a halt, blend the two step contacts into a staggered stance and retain the foot targets through recoil and reload. Use the delayed load from npc-aim.js for the hips. Keep ankle articulation active in that stance beyond the 22 m finger cutoff. For stair travel, use the registered treads and shared transfer phase in patrol-steps.js for both directions. Retain 0.11 m of swing clearance. Check guest and resident gait as well as patrols.

Sample npc-reload.js using the existing normalized exchange progress. Keep the reload clock under combat control, including during flinch. Fit receiver and magazine before the wrist solve. Verify the StK rocking motion, Talon lock and release, and KBP slide clearance with both rigs. Partial exchanges omit the action stroke.

In v184 the character’s index finger moves through a lowered pose before curling. Fit the pad to each trigger in receiver space. Keep the root ring fixed, preserve segment lengths and rotate the distal sections about the middle joint during the press. Retrace the same path to clear the guard on release.

After the muzzle trace succeeds, call pressTrigger on nearby patrols on the flash frame. Only the free index and the carried trigger need to move on that frame. Sample their return from the same shot time as the receiver. Keep private position buffers isolated from other actors, return to the shared grip at distance and clear the guard for reload. Check tests/discharge.test.mjs and tests/npc-handling.test.mjs on issue changes.

## NPC aim and recoil · v174

Record accepted shots once in factions.js after the obstruction check. Sample the last three shot times in npc-aim.js using the simulation clock. Check actor serial and weapon before reusing history. Apply shoulder and head motion in patrol.js, then position the receiver in carry.js before the paired wrist solve. Leave the player, mounted operators and scripted poses on their own tracks. Run tests/npc-aim.test.mjs for burst continuity, actor reuse and grip contacts.

In v176, check the rear face of each rifle stock against the firing shoulder. The SP-Talon pad sits 7 mm higher on its receiver than the StK-47 pad. Compensate before solving both wrists, then check the buttplate centers and bore direction on both rigs with tests/npc-aim.test.mjs.

For an armed fall, ease the forearm and glove rotation over the first 150 ms from the captured pose before seating the wrist. Evaluate the blend by fixed tick and keep the physical particles independent. Test the first frame and compare 30 Hz and 120 Hz playback with tests/impact-transfer.test.mjs.

## Standing NPC idle · v172

Sample npc-idle.js from elapsed time and the actor's stable phase. Reuse the per-rig sample object so time spent outside the camera view needs no catch-up. Shift the pelvis before solving the planted legs. Apply equipment motion before solving both wrists. The patrol leg solver already starts with flexed knees. Allow at most 3 mm of extra dip on transfer, and keep the simplified rig at the same standing height. Run tests/operative.test.mjs through both supports. Exclude the player and scripted poses. Use tests/npc-idle.test.mjs to check timing, foot contact, wrist reach and distance transitions.

## NPC cover movement · v169

Keep the reversible 0.65 s cover clock in posture.js. In patrol-steps.js, release the rear knee as travel builds and derive the low stride from resolved distance and lateral motion. Use one stride correction for a crouched strafe. Keep the support boot fixed through mid-stance. Stair contacts take precedence over the flat-ground cycle.

Match the rigid leg tracks in patrol.js to the detailed hip height and boot contacts. Apply the rifle tuck before the wrist solve in carry.js and fade it out for aim and reload. Preserve the pistol grip, player pose and combat probes. Check both rigs with npc-crouch, posture and tactical-gait tests.

## Authoring steps and raised thresholds

The 0.11 m swing clearance in `dist/stair-profile.js` applies in either direction. Keep the actor's collision and camera path continuous. Feed the same footStairs function and current ground sampler to the gait, with the actor's actual position and orientation. A planted foot uses the height of the drawn tread. The short-legged Heinzelmann bounds one course at a time.

Each world owns one registry created in landscape(). The Tor uses the surveyed south and north profiles. Hunting stands register their timber profiles during construction. For any new staircase, platform, threshold or curb, register it once during construction, then build the steps using the returned descriptor. Give a single step count 1. Geometry imported without a tread profile needs registration too.

```js
const f = land.footStairs.register({
  x, edge: z, yaw, dir: 1, width: 1.25,
  count: 5, run: .4, rise: .18, base: ground(x, z)
})
for (let i = 0; i < f.count; i++) {
  const topCenter = f.worldAt(i)
  drawTread(topCenter, 2 * f.width, f.run, f.yaw)
}
```

Measurements are in metres. Width and deckWidth are half-widths. The lower edge is the centre of the first riser in plan. Yaw rotates local +Z about Y in radians, dir is the uphill sign along that axis. For irregular heights, supply top(i) in world metres and an explicit deck height in place of rise. Register walkable support or collision separately so navigation can reach it. The registry solves feet on reachable surfaces and rejects an elevated flight when passing beneath it.

Run `npm test` for both directions, angled flights, single curbs, landing transitions, stop and resume, kneeling, different boot and paw shapes, and rig restoration. Inspect `/?model=npc-field-operatives&view=Stairs%20up` and `&view=Stairs%20down` for the moving reference. Stationary residents and seated customers keep their jobs and original interactions. Their gait clips activate in the model reviewer and workshop.

## Trossmen · v57

Use **Trossman** for an individual and **Trossmen** for the faction. Team 4 and the internal key `Seeker` are unchanged. Saves keep their reputation, routes, ownership and identities. Legacy model links resolve to `?model=npc-trossmen`.

The patrol shares eight bind geometries with the Field Operative, plus the same hand targets, gait, boot contacts and stair clearance. Per-wearer deformation stays local. One nearest-filtered 256 × 256 atlas covers the new helmet, respirator, olive field coat, webbing, travel pack, boots and wood-furnished rifle. Residents wear the coat and pack over their own working poses. Their named portraits and tools stay in place.

Use `?model=npc-trossmen&view=Front` in the game viewer for the fixed turnaround. Left, Back, Right, Helmet and Pack are also available. Export all nine motion clips and the modular rig with the command below.

```sh
node tools/operative-model.mjs /absolute/path/Trossman.glb --trossman
```

## Field audio

- Pass the player and actual HP lost to `sound.hurt(player, loss, kind)`. Use `shot` for gunfire, `exposure` for Wunders and emissions, `strain` for survival attrition and the default for other physical hits. The player voice follows the current identity. Keep the 85 ms gunshot delay, original playback rate and shared voice cooldown. The impact gate is independent.
- Keep `dist/player-hurt.wav` and the millisecond ranges in `dist/player-hurt.js` together. Rebuild cache keys with `node tools/stamp-assets.mjs` after changing either. Run `tests/player-hurt.test.mjs` and `tests/field-mix.test.mjs` for routing, repeated hits, decoding, mute and pause.

- Rebuild `dist/wunders.wav` with `art/wunder-mix.py`. Follow the registry order in `wunder-names.js`. Each mono row holds a 6 s loop, a 1.625 s discharge and a 625 ms hit. Keep loop splices continuous and one-shot edges silent. Run `node tools/stamp-assets.mjs` to refresh the bank through the module URL.
- In `sound.js`, use a field gain of 0.112 before pulse and distance. Use 0.162 for irregular discharges and 0.222 on the rising pulse for Nadel and Rekrut. Apply 0.794 once to both local and spatial hits. Preserve the two closest sources, 60 m fade, cover filter and detector attenuation. Check `tests/field-mix.test.mjs` and `tests/undr.test.mjs`.

- `music.js` lists eight tracks in `dist/music` for the game and Sound archive. Six participate in the general shuffle. The title and The Tor share one continuing performance. Keep music gain independent of field effects.
- **Niflheim Vale · v201.** Reserve *Beneath the Drift* for the Vale during automatic playback. In `sound.js`, exclude `inMessel` and use `inNiflheim(x,z)` from `biomes.js`. It reads `localityAt` in the northern sector beyond a radius of 1,330 m from the world origin. At (0, −1330) expect Glacial Moraine and at (0, −1331) expect Niflheim Vale. Keep weather, light level and the current landmark label out of that decision.
- **Muspelheim · v203.** Use `inMuspelheim(x,z)` for the Volcanic Foothills and the entire rift. Match the map’s strict radius check. In the Sulfur Fields, (135, 1297) is inside the northern lip of the rift and (135, 1296) is outside. Continue the same performance when moving between the rift and foothills. Exclude Messel and keep weather independent of score selection.
- Require half a second on the new side of either regional boundary before scheduling a seven-second crossfade on the audio clock. Apply this in both directions. Loop `music/drift.mp3` in Niflheim Vale and `music/skardaz.mp3` in Muspelheim at the source during automatic playback. Keep both out of the general shuffle. A manual choice takes priority for one piece. Resume from the current location even if the player crossed the boundary during the selection.
- Run `node --test tests/music.test.mjs tests/field-mix.test.mjs tests/field-sound.test.mjs`. Check entry, exit, a short reversal, a full repeat, a manual selection and a return to automatic playback. Compare audible warnings with music enabled and muted.
- `field-bank.js` loads on entry. The contact strip has five adjacent 600 ms mono takes per group. Keep `groups` in the order of the peak table in `art/field_mix.py`. The same bank supplies the player, local human patrols and both kinds of crow call. Wildlife owns AI alerts. Calling the audio interface alone cannot raise an alarm.
- New indoor volumes and stair profiles can supply a `surface` name. Confirm the ground type at contact with `stepSurface` and add coverage in `tests/step-surface.test.mjs`. Elevated planks take precedence over water beneath them. The field and the sound archive share the same playback functions. The archive uses higher ambience gain for isolated listening.
- The six decoded stereo buffers loop through equal-power splices after trimming encoder padding. Habitat sampling runs about three times per second. The world mixer owns fade and release. Avoid restarting sources as the listener crosses a cell boundary.
- To audition the shipped tracks and samples, open `soundcheck.html` from the static site. Rebuild the masters with the command in `art/field_mix.py` and the matching dry takes. The older procedural scoring tools in `art/retired` write to a separate directory.

## Deployment and frame pacing

- The title imports gameplay on deployment. Await createGame once, then await reset and ready for every deployment. The game clock remains stopped until the actual spawn frame has been submitted. Percentages measure weighted stages and batch counts. They do not predict elapsed time.
- Scene builders yield between work units. Synchronous authoring tools drain the same generators with finishSteps. Keep registration order stable for seeded layouts, collision and saved references. Bind shelter coverage after the final static roofs are present.
- asset-stage.js collects distinct geometry and material variants including hidden equipment. It uploads available textures, compiles using the matching scene lights, then submits tiny offscreen draws using the real buffers. It restores ranges, visibility, instance counts, render target and shadow flags even on errors. The final spawn frame runs the real shadows and post passes. A bounded, nonblocking WebGL fence poll precedes the transition to play.
- Messel Pit, crew and tape exchange warm separately on first travel or pit save restore. They remain resident across subsequent crossings. Individual face variants, newly acquired aftermarket models and extended zoom terrain may still load on demand.
- The field scene skips hidden branches on normal draws. Explicit full updates, skeletons and the hidden first-person shadow rig retain full matrix evaluation. Keep colliders and gameplay queries independent of the last visible pose.
- frame-budget.js caps accumulated simulation debt at three 26 ms steps. Extended low frame rates can slow simulation. Resolution changes require sustained pressure and a four-second cooldown. Primary sun and lamp map dimensions remain unchanged. The secondary ground shade mask uses 192² texels on hardware and 128² on software.
- Compare the same saved route in clear weather and rain, plus a rapid flashlight turn and a first camp encounter. F3 enables profiling on demand. CPU-only timings exclude rasterization, driver stalls and the HUD. Run npm test, node tools/stamp-assets.mjs and node tools/title-size.mjs before publication.

- For a local comparison, open the game with `?benchmark=1` and press F8 in the field. Hold the camera steady. The test alternates the original and optimized town trees, reeds and lamp materials in four passes (before, after, after, before). Each pass settles for 750 ms and samples presentation intervals for 2.5 seconds. Resolution scaling pauses for the test. Pause, switch tabs, resize or press F8 again to cancel. The world keeps running, so use a quiet location, repeat runs and consider the refresh-rate cap when comparing results.

## Field camera · v202

- Field play is first person. Resolve movement, weapon clearance, firing, interaction and sound at the gameplay eye. Copy its pose, projection and optic zoom into the render camera before applying visual inertia. Update visibility, weather, water, the HUD and the tracer from the appropriate projection. Draw the hands with the equipment lens.
- Keep `playerBody.update` for the equipped shadow, including equipment changes, stairs and stance. The model stays hidden during the colour pass. Character creation, inventory and Model Viewer have their own poses and cameras.
- Register ordinary solids in `walls`. Add projecting fixtures that block the player to `walls.playerFixtures` with a footprint extending to the floor. Use `phys.player` for movement, leaning and recovery of an old save. Keep NPC paths and bullet traces on `phys`.

## Hotkeys and field HUD · v202

- In `hotkeys.js`, the original `KeyboardEvent.code` strings identify actions. Map each action to one physical key in `cfg.hotkeys`. Normalize old or incomplete preferences on load. Keep the layout in `localStorage.rogueSettings` independently of character slots. If a key is taken, identify the conflict and require an explicit swap.
- `hotkey-page.js` handles key capture on the shared Settings overlay from the main menu and pause. Consume the captured key before it reaches gameplay. Escape cancels a pending assignment and otherwise leaves Settings. Keep Enter, Escape, menu navigation, mouse and touch behaviour available. Reset and undo affect only the hotkeys.
- Resolve keyboard events through `hotkeys.js` and display the current labels through `key-hints.js`. Check both press and release after a change, including a held movement key. Keep the desktop tutorial buttons off the field HUD. Preserve contextual prompts, status text and access to touch actions. Leave V available for reassignment. Ignore retired action IDs in older layouts and retain user bindings for current actions.
- Keep the crossing banner element distinct from the `hint()` binding formatter. HUD updates run before world and hand submission. Test first-person rendering through the first supply notice, interaction, healing, skill points, an empty magazine and an empty hand with remapped controls.
- Prime every held mesh listed by the hotbar, including meals that share animation durations. On portrait screens adjust the knife carry and raised rifle before wrist placement. Preserve field of view, sight alignment and the clearance probe.
- Run `node --test tests/hotkey-*.test.mjs tests/camera-input.test.mjs`. Verify the current layout after a reload, then check that a reset and its undo leave General settings intact.

## Mouse look and camera diagnostics

- Request unadjusted movement from the original user gesture. Unsupported options fall back to standard pointer lock. A denied request leaves drag controls available. Escape, blur, camera ownership changes and lock changes clear pending movement.
- Use `mousemove` for locked input. If it provides no usable motion, use finite `pointermove` reports. Never add both totals. Use finer coalesced reports only when the totals agree on both axes. Apply the current frame's total once before movement and firing, independent of simulation substeps. Preserve ADS and zoom sensitivity and the pitch limit. Never hold input for the next frame to classify a turn.
- A single large report can be a flick. The conservative heuristic in `look-input.js` rejects one isolated report of at least 512 counts flanked by reports of at most six counts, at most two milliseconds apart on both sides. All other reports that frame must also be quiet. Missing or ambiguous evidence preserves the turn. This cannot distinguish every device glitch from a real flick.
- Add `?cameraDebug=1` to see the capture mode, peak horizontal turn, filtered count and unexplained aim or view changes of at least 0.05°. Use `?weather=clear&cameraDebug=1` for an unsaved field session. The optional module retains the last 240 active frames in memory. Inspect them with `console.table(window.daudheimCameraTrace())`. No telemetry is sent. The audit accounts for shot recoil and excludes scripted camera motion.
- Run `node --test tests/look-input.test.mjs tests/play-pointer.test.mjs` for direct input, control transitions and diagnostic checks without starting the renderer.

## A-Life and NPC navigation · C++ / WebAssembly

- `engine/life.cpp` owns individual resolve and intent scores, ordered camp and squad proximity scans, the local obstacle search and the weighted field detour search. `dist/life-native.js` binds the module once. No workers, shared memory, new save fields or separate fetches are required.
- Rebuild with Zig 0.14.1 on PATH using `node tools/build-life.mjs` (or set ZIG to the executable). This uses Clang C++17 and wasm-ld. Keep the generated `dist/life-binary.js` in source control and refresh the import maps with `node tools/stamp-assets.mjs`. Ordinary static deployments use the checked-in binary.
- Keep the original JS paths in sync. The loader falls back when WebAssembly is unavailable. Queries exceeding 256 squads or sites and field searches exhausting the 16,384-node store retry in JS. Local and field path outputs are copied immediately. Spatial matches are scratch views consumed before another scan. Never retain them in state.
- JS owns the simulation clock, random sequence, personal memory, guard duties, affiliations, combat outcomes and inventory. Apply changes in roster order. Keep the two local cell probes in order, the midpoint retry rule, float32 heap ranks, the field search's lowest-slot tie break, and the exact JS distance and clearance callbacks. No fast math.
- Run `node --test tests/life-native.test.mjs` for the compiled module and disabled-WASM fallback. Run `node tests/life-compare.mjs /absolute/path/to/reference/dist 15` to compare decisions, steering, detours and hourly world state with save/restore. It times main-thread CPU work when supported, otherwise elapsed time. Use `node tests/life-bench.mjs` on each distribution in alternating fresh processes for Tor, contact and sleep. These are simulation benchmarks and exclude display FPS.

## A-Life persistence and Mule Drops · v212

- Bind the collision grid and actor lists to a simulation session in field-history.js. Keep runtime objects outside serialized data. Hydrate guard records before catch-up and stream survivors afterwards. A new mind belongs to a replacement after death.
- Distant fire checks ground at intervals of at most one metre and tests world obstruction. Hold ammunition until a clear shot is possible. The same injury and inventory records feed physical remains. Incident IDs are one-based offsets in the append-only save history. Do not sort or truncate the stored array when reading the journal.
- Migration uses independent seeded goals, staggered four-second updates and saved animal records. Keep the original den and slot indices for saves. Bind patrol anchors to den slots without changing the terrain registry. A rendered animal owns its own movement and attacks.
- Mule travel uses validated branches and reverse traces. Live actors steer and fight locally. Distant runners advance by distance on the field clock. Transfer the remaining manifest once to the saved individual. The spent crate owns no second copy. Keep the scripted night assault separate from ordinary road contact.
- The save API still accepts JSON snapshots. The storage adapter keeps small saves in JSON and compresses larger ones with the bundled zlib codec above 65,535 characters. Decode both generations before validating. Preserve the previous backup when the current slot cannot be read.
- Run node --test tests/field-life.test.mjs and replay tools/combat-bench.mjs on both builds. Record roster, shots, death frames, poses and any differences in off-duty movement before comparing timings.

## Mimir expeditions and recovery · v198

- Regenerate `dist/mimir-routes.js` with `node tools/mimir-routes.mjs` after changing approach terrain, obstacles, hazards or objectives. Check the ten approaches and the standing positions at each of the three labs. Keep the two Nadel site IDs distinct. Use the generated points in both directions and for the search.
- `roadlife.js` and `mimir-duty.js` append one survey and one search squad per lab to an existing v2 A-Life roster. Preserve earlier squad IDs and resume existing duties on reload. Exclude these squads from the pool of reusable camp detachments. Replace losses at home after a day, out of sight. Keep surviving members and their equipment.
- `s.mimir` holds the trip ID, route position, activity, work progress and deadline. Calculate the deadline from both legs at survey speed, three readings and one in-game hour of grace. Match a search to that departure ID, even on a repeat visit to the same site. Allow one dispatch per late trip.
- Member slots 0 and 1 belong to Field Operatives. The remaining one or two slots on a survey belong to researchers. Preserve slot numbers after casualties. Resolve appearance and equipment through `roadTeam` and `roadIssue` in `field-issue.js` for both local and distant encounters. A four-person survey has no freight carriers.
- `ecology.js` and `optics.js` read the same mission clock through `mimir-work.js`. A change of viewing distance, a pooled actor or a crouch animation must never produce a reading or advance a rescue. Leave ordinary scavenging and permanent camp assignments outside these missions.
- In `survey-cartridge.js`, `study.id` identifies the recording across transfers. The pack serial identifies the current inventory item. Preserve `mods[id].study` through the standard bag and locker paths. On a drop, put `{study}` in the fourth slot of the item row. Keep research out of recorder, tape and job state.
- Use `addRemains` in `scavenging.js` for local and distant casualties. Remains holding a cartridge have a two-day recovery window. Ordinary scavengers skip it. The normal body limit may evict the remains once the cartridge changes hands.
- `survey-intake.js` accepts handoffs at the exchanges at `spire`, `rim-7` and `rim-10`, or through a live, friendly Mimir searcher on duty and out of combat. Recheck range, receiver, item and quote at confirmation. Credit 40 Orum per usable reading once. The paid flag travels with the cartridge, including after the last searcher falls. Only delivery to a lab updates `life.studies[site]`.
- Run `node --test tests/mimir-*.test.mjs tests/survey-*.test.mjs`. Check an existing save, a second reload, a missed return during sleep and a handoff followed by loss of the search pair.

## Combat pacing checks

- Gate assaults can share a destination. Prepare up to eight navigation rows per tick, keeping these drafts separate from live fields until a blocked approach needs one. A panel movement invalidates affected drafts and in-flight predictions. An early arrival finishes the exact search synchronously. Preserve the original order of decisions and shots.
- Ragdoll supports retain their joint and vertex order. Reject a block only when its lowest possible transformed point clears the terrain ceiling. Keep the weapon's lift separate from the body.
- Run `COMBAT_WEATHER=storm node tools/combat-compare.mjs /path/to/reference/dist dist 5` on an idle host after tests finish. For a separate diagnostic pass, use `COMBAT_WEATHER=storm COMBAT_TRACE=/tmp/combat.json node tools/combat-bench.mjs dist`. Match collection timestamps against frame intervals. Heap changes alone cannot establish the cause of a hitch.
- The headless replay measures game updates, poses and scene transforms. Check browser rendering, sound and display pacing separately.

## First contact and casualties

- Prepare the encounter queries during loading with an isolated observer. Keep live rosters, memory, alerts, random draws, shots and timers outside this step. The angular and radial checks and the order in which targets compete remain authoritative.
- The idle skeleton cap limits concurrent reserves. It must never prevent preparation of another distinct outfit or a head with its neck attached. The first live impact owns the final template. Validate the joint order, material slots and topology, then patch the pose-dependent streams and their support points. Changed layouts take the ordinary construction path.
- Run `node --test tests/combat-cache.test.mjs` to compare the prepared and cold paths. In the combat replay, inspect both arrivals and the first casualty separately from percentiles. A single expensive event can disappear below P99. Keep raw timings when checking host scheduling delays and use the same encounter seed and weather for both builds.

## Hotbar and northern climate · v199

Store ten inventory IDs in the character save. Keep bindings in browser settings. Resolve both draw and inventory assignment through hotkeys.js, including available keypad aliases. Register new actions in the shared control list and test collisions before adding another shortcut. Preserve weapon serials when moving between gear and the pack. Test held provisions through depletion and restock, including release after the last use.

Sample the northern biome at the player and blend each dry forecast endpoint toward Niflmist before interpolating the weather front. Preserve rain and storm timing and calculate wind cost from travel direction. See tests/hotbar.test.mjs, tests/camera-input.test.mjs and tests/niflmist-pace.test.mjs.

## Exposure and field HUD · v204

Advance the signed thermal value on the simulation clock in dist/thermal.js. Keep baseHP separate from the cold cap and the HP actually displaced. Restore only displaced HP and preserve subsequent damage. Persist wetness, exposure and condition timers in the character snapshot. A missing thermal entry defaults to neutral. Recompute local shelter, shade and travel direction after loading.

Use resolved horizontal travel for wind exposure. In heat, sample the world-space solar direction from torso height against fixed roof tiles, terrain and nearby tree cells. Cache the 32 m test for up to one sixth of a second during ordinary travel. Keep the result independent of camera orientation, rain texture uploads and shadow settings.

Regenerate the universal 37-frame plate and its fill bounds together with node tools/vital-plates.mjs. The field HUD reads the interpolated crouch state and one health pool. Preserve the same percentage through a stance reversal. Stamina appears only on the arc. Keep the accessible description and inventory values. Use the input clock for the compact desktop hotbar, including wheel selections and rapid taps between rendered frames. Touch targets remain available while aiming.

## Muninn field log · v205

Keep the tape tally and field log at the same upper-left anchor. Keep entries in one compact group. See v208 for the persistent heading and location. Prioritize emissions and contact with Wunders above timed messages. Keep the emission vignette in the world HUD. Preserve the loot feed during an inventory transfer and clear field-only notices in Messel. The eight-day registration notice and opened records retain their close action. Keep dialogue, identification, tool controls and aiming cues independent.

Pass the tape counter and clip entry separately to camMeter. Write message text as plain text and let orum.js stamp the currency. The HUD consumes existing events without awarding money or recording a second clip. Keep the old thought timers out of both the simulation and the checkpoint key list. Ignore those keys when loading an older character.

## A7 field injector · v206

- `hands9.js` uses the same 1.48 s `kit` action from the ready pose and quick first aid. Keep a held injector in place at phase zero. When the action first crosses 64%, `fieldkit.js` calls `use` once to spend a kit and restore up to 45 HP within the current cap. Preserve the existing checkpoint and redraw rules.
- Solve the left cuff first. Cache the contact point and normal per sleeve geometry. Seat the pressure face on that moving surface before fitting the right wrist. Limit `thumbWebRows` to one on the injector hand and two on the bracing hand. Keep the thumb pad on the button throughout its stroke.
- Drive `stim-injector.js` from the action phase. The needle extends before contact and retracts by 75.9%. Compress the guard independently of the piston and fluid level. Keep the dose spent through release at 82.4%. Carry the wrist velocity into the throw without creating world loot.
- `field-audio.js` sets the pop, stim and cloth cues at 32.3%, 55.8% and 81% respectively. Fire each once on crossing. Run `node --test tests/stim-injector.test.mjs tests/hotbar.test.mjs tests/thermal.test.mjs` and check both sleeve profiles during forward and reverse playback.

## Field tablet and convoy contracts · v207

- The gameplay instance of fieldTablet in tablet.js mounts in its own scene. The wardrobe materials are shared. Key the reader’s B.8 grip by that scene, so the paused weapon and tool keep their wrist bindings. The Model Viewer still mounts the broadcast version under the equipment rig.
- Reuse the last world, light and weather buffers. ash-print.js redraws the near layer only during the raise and on a viewport change. Reproject scope magnification during stow and clear it when drawing the terminal. Keep the last world targets until the Muninn closes. A resize while paused refits the display immediately and defers any world buffer reallocation until play resumes.
- Project the accessible HTML terminal at the glass plane in centimetres. At rest remove its transform, keeping mouse, touch, wheel and map coordinates in CSS pixels. On close cancel scheduled frames. Preserve the remapped M action, Escape, pointer capture and reduced motion.
- holdup.js uses the saved intercept order and the two participants’ identities. Both streamed and distant decisions feed the same handover. Only a completed spoilFreight transfer in provisions.js can post a robbery. Reserve a single salvage slot, remove the actual freight and retain the stolen share through rest and unloading. Reset the shipment flag on fresh loading. A completed body search is a separate offence.
- Record an attributable lethal hit at the combat source. Use roadTeam for a survey escort. Keep the case serial on the saved person. Neither a reused render actor nor a repeated callsign grants identity. Snapshot the location at the time of the offence and bound each case to three reports and the closed history to five. Pay via finances on a lethal player hit after retiring the case. Other deaths and replacements close the case without payment. Older saves have empty optional fields until a qualifying event.
- Run node --test tests/{field-tablet,bounties,holdup,holdup-cargo,convoy-risk,convoy-supply,camera-input,weapon-framing}.test.mjs and check the chart and radio in landscape and portrait.

## Field readouts · v208

- Keep the bracketed field log, clock and current location visible in play. Reserve the line below for the tracked destination, range and bearing. Update room changes immediately. Outside, use the same locality lookup as the tablet. Reuse the last sample for up to 250 ms during normal movement. Refresh after a survey, long move, time jump, player change or crossing.
- Use ambient-temperature.js for the outdoor reading. Sample the continuous terrain, daylight and weather values. Messel has fixed rain and 9°C. Keep thermal.js responsible for the Operative’s exposure. A display preference must never change movement, injury, time or weather.
- Store clockFormat and temperatureUnit with browser settings. Format on display through display-units.js. Preserve HH:MM in the simulation, reports and saves. Preserve relative ages and system save dates. Verify noon, midnight, both units below zero, saved preferences and contract incident times.
- Timed messages, pickups and tape credits use field-log.js. Hold for 7,000 ms and fade for 450 ms unless reduced motion is active. Keep up to three ordinary messages and four pickups, newest first. Use fewer rows on short screens. Restart the tape row on a new credit. Clear queued loot when loading a character. Live warnings follow their condition. A nearby holdup result goes to the timed feed once and remains available to the contracts view during its reporting interval.
- Check both northern and southern fronts, a tracked route through a doorway, the Messel crossing and a burst of notices with the touch controls visible. Run the survival and field HUD tests in the manual’s regression index plus field-tablet and holdup.

## Field canteen · v209

- Keep `water` as the item and hotbar ID. Save the integer portion count in `p.water`, including zero and values above two. The canteen always exists. Allow empty selection, reassignment and cycling. The gauge shows the first two portions and the held readout shows any reserve separately. Preserve the previous weapon after a refill from the pack and restore a held canteen even after the last drink.
- Use `refillCanteen` in `gear.js` for sources and purchases. A source fills the available space. A vendor transfers one portion per purchase at the local quote, debiting stock and money once. At capacity reject both without charging. Keep ordinary loot and older locker withdrawals on the uncapped portion path. Block sale, discard, field stash and locker deposit, including bulk requests.
- Register the actual cart outlet or rain barrel rim through `waterSource`. Apply the same placement transform as the mesh, including height, for both batched yards and cloned post equipment. In `fieldkit.js`, keep other interactions ahead of refill. Check a facing outlet first. For natural water sample the wading depth at the feet and 0.45, 0.90 and 1.35 m forward. Require more than 5 cm of water and feet no higher than 0.68 m above the waterline. Exclude Messel, airborne players, depths over 1.28 m and conflicting actions.
- Require a clear trace to the source within 1.42 m horizontally and 1.28 m vertically. Keep the original world point and recheck reach until transfer. Leaving reach, losing clearance or becoming airborne before transfer cancels the fill. Both field actions last 3.15 s. On the first crossing of 78%, apply the refill or spend one portion with `use` and checkpoint once. Neither swallowing twice nor interrupting the return changes the amount again.
- Drive `hands9.js` from the starting amount and action phase. Keep the right grip on the shell, the left hand clear during the swing and the tether attached to the same cap. Seat the cap before the final twist. Roll the rim towards the mouth for a drink or down towards the source for a refill. Reset the water surface and spray on seek. `canteenView` adjusts the eye only. Preserve player position and aim.
- Decode `field/canteen.wav` once. Split the 48 kHz mono master at cumulative millisecond offsets using the decoded sample rate. Alternate two takes independently per gesture. Play the sip and gulp at 56% and 70% for drinking, the dip at 44.4% for refilling and the separate pour for a vendor purchase. The creator approved Sound for these effects. See manual chapter 13 for the outstanding physical listening checks.
- Run `node --test tests/{field-bottle,canteen-refill,canteen-stock,canteen-audio,hotbar,field-logistics,pricebook,thermal}.test.mjs`. Check a bank, cart tap and open barrel in play. Verify obstruction, interrupted use, both sleeve profiles, a final drink, a full canteen at the counter and an older save with spare portions.

## Field meals · v210

- Keep the actual item in `consume.item` for the mesh, sound and inventory. Use `consume.id` for duration. Smoked boar shares the 3.5 s ration clock and porridge shares the 4.1 s stew clock. Apply the portion and checkpoint once when crossing 78%.
- Prime all four models. In `field-meal.js`, pose the packet or tin before fitting the B.8 gloves. Keep the tear strip hinged and the spoon level on the lift. Derive the bite edge, spoon load and food surface from the current phase so the Model Viewer can seek backwards. Check both elbow guides through the return.
- Load `field/meals.wav` once at audio unlock. Split the 48 kHz mono master at cumulative millisecond boundaries at the device rate. Alternate the two takes for each contact independently. Keep fallback cues available during decoding. Stamp the master with `meal-audio.js` when either changes.
- Run `node --test tests/{field-meal,field-packet,mess-tin,meal-audio,armory-geometry,sleeve-motion,field-mix,canteen-audio}.test.mjs`. Check inventory and hotbar starts, cancellation and the last serving.

## Mimir Muninn FT-12 · v211

- Use Muninn for the player-facing name. Retain the internal `pda` action and saved bindings. Keep the maker’s plate on the case in both the viewer and play.
- Prepare the static terrain chart in slices during equipment loading. Surveyed routes, markers and case locations remain live overlays. Stage the tablet meshes and texture alongside the other first-person assets.
- Lower the paused equipment over 185 ms with a separate camera using the same projection. Leave the gameplay eye, wrist constraints, reload and ammunition alone. Skip this step when there is no held rig in Messel. Lift and settle the reader over 530 ms. Apply one pose to the case, grips and HTML projection. Limit the time step after a stall to 40 ms. Reduced motion and resize go directly to the reading pose.

## Muninn radio · v211

- Load `muninn-radio.mp3` once on demand. The cache key follows `muninn-receiver.js` and includes the recording’s digest. In `muninn-calls.js` each row gives one burst’s start time and duration in seconds, followed by its operator ID. Include the static in the burst and leave silence on both sides. The wire’s written reports stay independent of playback.
- Route one source through the limiter and master. Schedule the next burst on the audio clock when the previous source ends. Keep German speech at the recorded speed and pitch. Vary gain between 0.215 and 0.28. Request single calls, pairs and triples with 52%, 38% and 10% probability. Alternate operators between turns. If no reply is available, end the group and preserve the shuffle. Keep the gaps between groups longer than the gaps between replies.
- Shuffle once through the pool before recycling any burst. Exclude the latest third, rounded up, across the boundary and retain this queue between visits. Only count bursts that started. Cancel pending replies and ignore late decode or completion callbacks after exit.
- Run `node --test tests/{muninn,muninn-receiver,field-tablet,atlas-watershed,field-mix,hotkey-page}.test.mjs`. Check the first draw, an interrupted draw, the returned weapon and silence outside Radio in a browser.
