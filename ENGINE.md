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
| `?physics=1` | Activates Rapier and three-mesh-bvh upon field entry. The Ninth Horn sign swings when a projectile intersects its mesh. Up to 24 spent cases use continuous collision detection on a local patch of terrain and walls. |
| `?weather=clear&tools=1&physics=1` | Opens the existing no-save weather study to try both optional systems in the field. Settings still persist. |

The options can be combined. Outside the weather study, normal autosaves still apply. F3 and F4 require keyboard input during play. Unsupported float targets or a detected software renderer retain Standard lighting. The F4 readout shows the actual render path. First-person hands stay on their own layer. The custom character, projectile damage, cover and movement solvers remain authoritative. Do not use cosmetic rigid bodies to decide a hit or change saved world state.

## First-person framing

**EFP stance** is the default first-person pose for every two-handed firearm. Register long guns in the `val` slot in `dist/arsenal.js` regardless of calibre. The primary and secondary inventory slots share the same pose. Sidearms use `pm`. The bow, knife and tools keep their own handling. The game, cover probe and Model Viewer read the presets from `dist/viewmodel.js`.

Author in centimetres with +X right, +Y up and −Z forward. Rotations use YXZ Euler order in radians. Each table gives components in X, Y, Z order.

| Stance | Hip position | Hip rotation | Vertical HUD FOV | Eye to rear iron |
| --- | --- | --- | ---: | ---: |
| EFP | (5.6, −11.65, −30.5) | (0, 0.155, −0.024) | 64° | 22.5 cm |
| Sidearm | (6.8, −10.5, −36) | (0, 0.16, −0.055) | 62° | 31.5 cm |

The table gives the starting rotations. During the opening inspection, blend hip convergence back in with the return from the action pose (18.36–19.33 s). The StK handle must stay seated in the support hand during the pull and have identical world transforms on either side of the handoff at 19.45 s. In hip fire, converge the rendered bore at 10 metres on the reticle ray. Account for carry inertia before recoil and arm IK. Apply the same convergence to the unraised clearance probe. Test tracking with `tests/bore-alignment.test.mjs` and verify both centre and side contact in `tests/cover-tilt.test.mjs`.

To align a new gun, measure the sight height H and rear notch or aperture Z in receiver space. Use `ironDepth` for the aimed root Z. At full ADS the root is at (0, −H, −eyeRelief − rearZ) with zero rotation. Keep both sights on the selected aim ray. Glass attachments supply their own eye relief. Neither FOV changes when aiming. The player controls world FOV (75° default). Powered optics sample the scene inside the lens. Binoculars are a separate full-screen tool.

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

## Ninth Horn architecture · v279

Use the Ninth Horn in The Tor as the primary architectural reference. Chapter 12 shows the approved in-game views. In `village.js` inspect the structural members and their endpoints. In `horn-exterior.js` inspect the shared atlas, grain direction and contact shading. Compare `hall-doors.js` and `tavern.js` for the moving entrance, sign and taproom.

Keep exterior material sampling local to the structure. Preserve the village random sequence, collision and light registrations. Keep the shell in the scenery grid with the shared shadow path. Test with `ninth-horn-polish`, `hall-doors`, `eighth-horn-view`, `scenery` and `illumination`. Compare matched street and close views by day, at dusk and at night.

## Feast Hall exterior · v284

The Hall and the Ninth Horn share the surface painter in horn-exterior.js. Each has its own 1024 × 1024 sheet. The Hall uses the spare dormer region for the trade sign and the space behind the rear boards for the nameboard. Keep the door die and interior prints separate. Preserve the village random sequence, scenery culling, collision and light registrations. Run feast-hall, hall-doors and ninth-horn-polish after changes to the shared painter.

## Valley renderer

- Apply Soft wobble in `world-grid.js` after deformation and projection. Scale XY rounding by 0.36 through 10 m of camera depth and fade smoothly to zero at 44 m for all eligible world meshes. Keep depth, shadow cameras, transparent surfaces and the first-person pass unchanged. The 240-line grid stays independent of the render target.
- Use `field-style.js` for the Soft wobble target (360, 540 or 720 lines, default 540). Store `wobbleLines` separately from `lines`. Respect the frame budget and retain 240p for Cold print alone. Test field-style, display-units, field-render, cpu-pass and weapon-framing. Compare a fixed camera with and without patrols in clear weather and check that cover still occludes them.
- Always apply painterly tonal shaping to above-water scenes in the shared ash print, after the display curve and before sensor effects, quantization and HUD. Reconstruct pigment coordinates with the active inverse view-projection for both camera types. Exclude world grain from separately projected hands and bypass the effect underwater. Preserve the selected print height and avoid extra targets.

- Compute `landmarkRanges` once per frame from the rendered camera’s XZ position. Sky and water share the same `zoneRange` vector of inverse scales in north, east, south, west order. Keep the 150 m Tor framing, blend through 520 m and use 8.8 km only for apparent size. Preserve the individual parallax distances. Sample each plate and its attached effects in the same coordinates about the buried foot, including the west camera tilt. Use `ventPlane` for both the eruption and the reflected ray. Check cardinal walks, corner views and lens changes with `tests/horizon.test.mjs` and `tests/world-camera.test.mjs`.
- Bake the northern tongue and lateral moraines, eastern inclined rock and western terraces into the existing cylindrical relief in `highlands.js`. Work in signed bearings around each cardinal, returning to the common passes before 45°. Keep tree cover out of the icefall, heath below the high eastern faces and the western basin behind the banks. Surface colour follows the normal and depth in the same texture. Compare both resolution tiers, the north wrap, the western afternoon eclipse and corner views. The painted landmarks retain their own distance scales.
- Draw the western Vanaheim skyline in the existing sky pass before the near highlands. In `dist/vanaheim.js` keep the 1881 × 836 plate at a single focal length for both axes. The main hall at source x = 1080 faces −X. Keep the afternoon eclipse on the shared solar path. Anchor the seven animated water highlights to the painted ledges. When replacing the plate, check the source coordinates and the lower stair view at 15:36, then check the weather veil under Niflmist.
- The eastern giant uses a transparent 1536 × 512 WebP in the existing sky pass. Keep the notch facing east, the base behind the nearer spurs and the rock silhouette fixed as clouds move. Use the snow already in the plate to guide the stepped lighting in `dist/jotunheim.js`.
- Use the world-space bearing in `dist/ash-wind.js` for the southern volcano (+Z), its reflection and its delayed sound. The southern breach in the cylindrical relief descends from the cone into a snowless debris fan. Fade out both distant fir belts across the blast zone. Keep erosion in the cone’s projected coordinates and use the terrain relief for the lower basalt ribs. The eruption clock can change the light on these channels, never their outline. Ash travels down and north (−Z). Integrate cloud motion across weather transitions. Check both horizon resolutions and the opposite Niflmist flow with `node --test tests/muspelheim.test.mjs tests/horizon.test.mjs tests/niflmist-flow.test.mjs`.
- The near mesh packs 16 m terrain cells by visibility. The ground and water share vertex positions and have separate draw ranges. The distant wedges reuse the same water material, with world XZ as the texture and wave coordinates. The 32 m tree sectors and 12 m town cells use camera and fog bounds. The draw index may change each frame. Rain cover, sight and shadow proxies use the immutable geometry instead.
- Settlement fixtures need a visible source, direction, color, reach and occlusion. Bake static contributions where practical. Check matched night, dusk and day views from the street and at the wall. Compare submissions and frame times before increasing the light budget. Longhouse Logistics uses separate indoor and outdoor channels in `dist/dispatch-light.js`, with a ground slice from the same field. Its blocker tests approximate static shadows. Revisit the bounds if the footprint changes.
- The directional key covers 55 m and snaps in light space. Four lamps crossfade by distance with hysteresis. One of these lamps contributes to a pooled downlight shadow, independent of the flashlight. A separate flash light covers short firing events. Distant fixtures keep their emissive art and a depth-tested halo. Keep terrain, sky and water out of the caster list.
- The first transparent water draw copies opaque depth into the idle viewmodel depth attachment. The viewmodel clears its own target after the water has finished. No color surface samples its own framebuffer. Underwater skips the copy, atmospheric post and glow. The camera test uses the mean water plane. The volumetric pass marches six samples in software mode and twelve on hardware.
- The F4 Water and light folder edits shader parameters for this session. Changing the water level updates rendered shoreline masks, ripples and immersion. It leaves the terrain waterline used by swimming and navigation unchanged. Reset the folder before testing gameplay contacts.
- Field combat owns the projectile and case pools. Observer callbacks in field-contact.js only see the unobstructed segment. Keep damage, penetration and faction decisions independent of the water surface. Submit live impact fragments in one instanced draw.

## The Ouroboros · v191

The comparison build is v190, commit `cf38af50`. Version 191 uses the recovered map with a corrected north approach and revised crossings. Source checks and visual acceptance are separate. Keep the title startup independent of the survey.

### Terrain and planting

- Keep the 16 ground cutouts on the 256 × 256 sheet in `herbarium.js`. Shape regional stands by scaling the existing instances in `ground-cover.js` without consuming extra random draws. Anchor each crown to the sheared root plane. Build distant foliage from the near branch cuts in `boughs.js` and retain the six species in trunk-table order. Run the flora-art, ground-cover and woodland suites after changes.

- Build the shared 512² terrain relief once per valley in `terrain-print.js`. The RGBA channels carry gravel, plant litter, stone and drift edges. Sample in world space at 38 texels per metre before weather and lighting. Keep the pigment separate from the height raster, planting, track masks and water data. Use the same material for streamed cells and distant tiles.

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
- **Posts.** `watch-works.js` keys the fixed fittings by district, original team and saved post index. Keep the living banner and current ownership separate. Leave room for seated crews, alarm wires, supplies and both exits at each capturable camp. Test the disc and uprights separately at shrines. The global network still has 99 capturable camps. Capturable post loot footlockers and local patrol caches are retired; the communal supply ledger and personal Muninn cache are separate. The Muninn field log uses live capture/relief timers and real communal stock. A player capture rolls its counterattack once after the relief party physically occupies the camp; any scheduled response uses the previous owner’s available squad, with persisted state and reports.

Run the field tests below. Check route clearance separately from interior access. Walk around an arch, crouch against the uprights and jump beside closed equipment. Verify that changing ownership, returning after a save and crossing a visibility boundary preserve the expected occupants, salvage and collision.

```sh
node --test --test-concurrency=3 tests/{field-works,trader-works,market-industry,ruin-works}.test.mjs
node tools/road-clearance.mjs
```

## Forster’s Camp · v223

The first field site sits at (34, −136), with local +Z facing southwest (yaw −π/4). Use hunt-layout.js as the shared footprint, path and transform. Keep the same room object in the room index, features and ruins. Its camp flag selects `hunting-camp.js`. Use the original clearing centre (39, −140) for the dry patch and shared terrain grading passes in terrain.js. Both use the same list of foundation positions. Keep the lodge, yard, door, footpath and actor transforms at their v223 positions. Preserve the earlier 10 × 8 m clearing for the forest seed stream and filter the new yard and footpath after the previous draws. Preserve the former building’s 1,875 random samples. New construction uses the isolated village stream. The interior is 7.4 × 6 m with a flush timber floor. Neither the floor nor the sill requires a stair profile.

Keep the moving door outside the world-space scenery grid. Its eight short collision sections reserve the sweep in the static broad phase. The hinge and static lodge fixtures use oriented rectangles in the collision narrow phase, retaining enclosing AABBs for the broad phase. The existing gate binding accepts optional X and width for the hinge. Refresh route cells along both axes for moving sections. Use the same pose for visible timber, collision and shot traces. Pause for occupants and start open when restoring in the closed leaf. The two sliding halls still own their own visibility cells.

In `hunt-round.js` the fixtures define local frames both for placing the assets and for reaching them. Work positions face back into those frames. Check each leg at the body radius, including the turn behind the fresh meat. Advance footsteps from actual travel over the 1.10 m stride. The character uses one private M01 fit and face, with the same head for conversation prints. In `hunt-shelter.js` take rain from the local climate and use the established Night phase. A wet morning changes sleep to seated shelter. The indoor and yard routes share the movement solver. Use the same door goal, collision sweep and passage tests for the hunter and visitor. The game advances the hinge in simulation ticks and the field survey advances it only when there is no player.

Use the bed anchor for furnishing and motion. Keep the head on the pillow, the lower sleeve against the wool and the higher shin resting on the lower leg. Swap only the private face material for closed eyes. Suppress recognition while he lies down. A visitor in the bedside aisle delays standing. Short absences freeze motion. On first arrival or after 30 seconds out of sight, reconcile shelter with weather and daylight. No chore phase, sleep pose or door angle is serialized.

The old display name occurs in discovery keys and copied job text. Migrate those records before resolving known features without changing the checkpoint, character identity, search index, loot, progress or reward. Keep the case outside the entrance’s right-hand wall, away from the covered wood store. Run `tests/hunt-lodge.test.mjs`, `tests/hunt-round.test.mjs` and the road audit after moving a frame. The field view `river.html?reach=hunt` leads to an unsaved visit.

For the sleep transition, interpolate between fixed hand orientations in chest space. Lead with the lower arm and keep both wrists in front of the torso so the bend direction remains stable. Sample elbows and wrists at 60 Hz during the roll and the reverse motion.

## European hare · v246

- Keep hare homes in dry Dornwald and Eichenmarke meadows. The separate eastern stream uses the live forest grid in Birch Rise only. Require at least three non-bare trees within 18 m. Keep the heath and the northern and southern approaches free of homes. Check the projected landing against terrain, collision and district limits.
- Five pooled animals share one mesh geometry and one coat. Both viewer and gameplay read the eight W-07 poses. Follow the posed head, ribs and haunches for shooting. Preserve the impact pose for the small-body fall. Keep coordinate keys in wildlife and both items in the stack registry. Exclude passive prey from hostile kill and skin objectives.
- Run `node art/hare-coat.mjs` after changing the pelt. The 256 × 256 atlas uses 64 colours and separate areas for the torso, limbs, head and ears. Live and fallen hares share the material. Filter distant texels with mipmaps. The shoulder mesh continues into two rings attached to the skull. Check the full grazing arc, whisker clearance and the moving neck hit volume.
- Run tests/hare.test.mjs and tests/camp-watch.test.mjs after changing the range, rig, trading or cooking.

## Red deer · v233

- Use the same districtAt boundaries for deer homes and Muninn locality names. Replay the v230 site sequence before filtering so retained deer keep their coordinate keys. Keep the meadow outside The Tor. Space central homes at least 165 m apart and retain the 123 m minimum elsewhere. Add up to 14 western meadow sites subject to the existing terrain and obstruction checks.
- Apply habitat checks to homes and calm browsing. An alarm permits escape across any district line. Keep physical obstacles, water and safe areas in the steering checks. After the alarm, steer displaced deer back toward home without resetting the position or losing a saved wound. Retired keys remain inert. Run tests/red-deer.test.mjs and compare both distributions against the same planted world.

## Patrol shelters · v231

Keep the original index in `hideouts.entries()` including the 16 shrine slots. The 99 working camps keep their saved keys and centres. `camp-profile.js` selects the duty from biome, road proximity and site index. Keep the banner and living crew separate from fixed geometry.

| District | Hunt | Checkpoint | Depot | Lookout | Research | Aid | Outpost | Salvage |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Central woodland | 3 | 4 | 4 | 1 | 2 | 5 | 3 | 3 |
| North | 0 | 2 | 3 | 3 | 4 | 3 | 2 | 0 |
| East | 0 | 1 | 1 | 4 | 4 | 0 | 2 | 7 |
| South | 0 | 5 | 0 | 3 | 2 | 3 | 3 | 5 |
| West | 2 | 6 | 2 | 0 | 0 | 5 | 0 | 2 |

- `patrolPitches(i)` controls vegetation and placement. Primary tents open south. The 23 second tents face north. The first checkpoint leaves space for the through road. Preserve the approach to the fire, both relief files and the cached locker.
- `canvasSpec` supplies room dimensions, cloth and the door opening. Use the registered world normal on rotated props. The 1.64 m opening has a flush sill. `tent-doors.js` registers the swept space with the collision grid before play. The leaves update visible width, traces and pathfinding together. Persist only closed goals by door coordinate in `cacheState.closedFlaps`. Camera limits apply to the hood and the sleeping shelter as well as the main room.
- `camp-interior.js` builds furnishings in local coordinates. `camp-yard.js` keeps the work area and supply stack separate from crew ownership. Add labels, maps and wear to the shared atlas. Match solid equipment to physical bounds. Test walking and crouching from both ends of each aisle.
- `camp-sleep.js` advances the live ledger up to the requested time or first incident. Sweep living faction members against the same bounded strands as live movement. Keep the time step short near a wire, preserve combat and existing orders, and resume from the contact positions. A player concealed behind closed canvas contributes no capture weight. Sound the contact once after the menu restores play audio. Keep the night cut for uninterrupted sleep.
- `advanceRest` reverses the weight transfer on a threat. Keep the AI station in front of the log and move the pelvis back onto the bark. Use the same offset in the ring and the leg solver. Check knee separation, planted heels, reversals and yaw on both watches. Set the root height before posing a figure on terrain. Solve the support wrist against the weapon while the trigger hand blends towards the belt and then the mouth. Release the prop and wisps on death, search or reuse. Test sitting, standing, interruption and both sides of a reload.
- Check `tests/{camp-sleep,camp-gestures,can-alarms,patrol-shelters,npc-aim}.test.mjs`. Run `node tools/road-clearance.mjs` for open and shut doors, unique flap save keys, all roads, camp exits, roadblock routes and lab approaches. Run `node tools/camp-nights.mjs` to inspect sixteen independent watches against the full collision map. The number of incidents is an observation, never a target.

## Camp routes and rendering · v231

- Preserve surveyed post keys. Run `node tools/roadblock-routes.mjs --trees` after regenerating roads, camp exits or vegetation. This offline pass uses the full collision index and writes `dist/blockade-routes.js`. Score route choices against current traffic. Copy each path before stepping it. Never shift the shared data. A patrol on a blockade has left the camp and cannot be counted as a defender.
- `camp-approach.js` checks the approach of both patrol members against visibility, collision and protected ground. Retry blocked dispatches. A saved relief has a path to the fire, a return path and an owner. Observe on arrival before enabling seated poses. A cancelled walk must finish its physical return before rejoining the road.
- `camp-watch.js` samples stores, shifts and reports every three seconds. Persist records on the life ledger. `camp-radio.js` reads snapshots and `camp-orders.js` validates commands against live ownership, range and stock. Never use an archived report as permission to spend goods.
- `camp-art.js` paints a set of 128 × 64 tiles in the 512 × 1024 expedition atlas. Reuse each pitch mesh by district, duty and cut. The fire ring and seating share a 256 × 128 texture and two geometry variants. The fire shader keeps one pass with independently shaded charcoal, flame, ash and sparks. Check actor death before the next pose tick, cloth reuse and the fall snapshot.
- Run `node --test tests/{camp-sleep,camp-gestures,camp-watch,camp-control,camp-flags,camp-hud,patrol-shelters,convoy-risk,convoy-supply,holdup,newswire,field-jobs,life-native}.test.mjs` for changes in this area.

## Build and tests

Use Node 24 and npm from the project directory.

```sh
npm ci
npm run build
npm test
node tools/title-size.mjs
```

Three.js is pinned to r172 to match the field renderer and its shaders. The build checks both shipped Three files byte for byte. It bundles each optional module separately, shares the local Three entry, copies decoder files and emits notices. `npm run build` removes the local-only Studio bundle. The built-in test runner covers the existing game and new loaders, shader pass setup, physics, camera, effects and lazy module boundaries.

Keep title settings on free-aim-presets.js. Only gameplay should import the free-aim.js rig. On Node 24 the estimated static title payload fell from 536,807 gzip bytes in v226 to 358,301 in v227.

The size report follows static imports from main.js, with gzip level 9 applied to each file independently. On Node 24 the v48 title used 86 scripts, 521,723 gzip bytes. The revised title uses 59 scripts, 206,456 gzip bytes. JavaScript now loads later for character creation, model viewing and world entry. These numbers exclude media, CSS, HTML, request overhead and dynamic imports. They measure neither time to play nor frame rate.

## Authoring

- `dist/main.js` wires the main-* controllers and owns settings and the frame loop. Keep gameplay imports deferred until deployment. `dist/game.js` constructs one field session and calls the game-* systems in simulation order. The controllers share app state per tab and the field systems share runtime state per game. Read the current player at call time because reset can replace it. Small `dist/field-*.js` adapters control when optional systems load. `dist/figure-loader.js` handles cancelled portrait previews.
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

M01 uses 832 body quads followed by 312 head quads. Preserve the neck patch at [136,172) and the original vertex IDs. Chest vertices 1138–1145 use chest weights. The garment and B.8 sleeve measurements in `m01-fit-reference.js` retain the v263 fit. Compare both builds and run the motion, clearance and ear audits before changing either surface.

The SPEC-2047 Field Operative uses M01 body cuts. The operative modules share a 256 px atlas with a 64 px cloth repeat. field-cut.js supplies separate packed and loose fits for the folded hood, straps, chest raven and six pouches on one 128 px sheet. Print sleeve ravens into the arm atlas. Use raven-mark.js for the approved 08C stencil at team index 3 (Merc). Keep the eye transparent with even-odd fill and sample cloth at pixel centers. Use ravenIcon at small contact sizes. Keep the shield geometry flag as a legacy sleeve-fit identifier. Keep the Patrol visor and Respirator liner distinct. Keep the hood on the torso, sleeve patches on the upper arms and the mask and headset on the head. Keep both thigh cuts independent of other uniforms when swapping kit. Both thighs use the same mirrored utility pouch and webbing pattern. Reuse the arm, forearm and hand bind meshes. The radio pack has plain webbing. The separate pelvis follows the hips. Legacy fallen patrols derive that transform from the stored torso when restored.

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

## Trossmen · Waystar

Use **Trossman** for an individual and **Trossmen** for the faction. Team 4 and the internal key `Seeker` are unchanged. Saves keep their reputation, routes, ownership and identities. Legacy model links resolve to `?model=npc-trossmen`.

The patrol shares eight bind geometries with the Field Operative, plus the same hand targets, gait, boot contacts and stair clearance. Per-wearer deformation stays local. Use trossStyle(profile(row)) for the name-stable choice of Longhouse, Freight Porter or Night Relay. Each cut shares one nearest-filtered 256 × 256 atlas across wearers. Include the style in wardrobe, head, pack and fall caches. Keep the freight socket free when grain or crates are present. The Waystar stencil in dist/waystar.js drives all scales of the same mark. Residents wear the coat and pack over their own working poses. Their named portraits and tools stay in place.

Use `?model=npc-trossmen&view=Front` in the game viewer for the fixed turnaround. Left, Back, Right, Helmet and Pack are also available. Export all nine motion clips and the modular rig with the command below.

```sh
node tools/operative-model.mjs /absolute/path/Trossman.glb --trossman
```

## Field audio

- Pass the player and actual HP lost to `sound.hurt(player, loss, kind)`. Use `shot` for gunfire, `exposure` for Wunders and emissions, `strain` for survival attrition and the default for other physical hits. The player voice follows the current identity. Keep the 85 ms gunshot delay, original playback rate and shared voice cooldown. The impact gate is independent.
- Keep `dist/player-hurt.wav` and the millisecond ranges in `dist/player-hurt.js` together. Rebuild cache keys with `node tools/stamp-assets.mjs` after changing either. Run `tests/player-hurt.test.mjs` and `tests/field-mix.test.mjs` for routing, repeated hits, decoding, mute and pause.

- Rebuild `dist/wunders.wav` with `art/wunder-mix.py`. Follow the registry order in `wunder-names.js`. Each mono row holds a 6 s loop, a 1.625 s discharge and a 625 ms hit. Keep loop splices continuous and one-shot edges silent. Run `node tools/stamp-assets.mjs` to refresh the bank through the module URL.
- In `sound.js`, except for decoded Blitz audio, use a field gain of 0.112 before pulse and distance. Use 0.162 for irregular discharges and 0.222 on the rising pulse for Nadel and Rekrut. Apply 0.794 once to both local and spatial hits. Preserve the two closest sources, 60 m fade, cover filter and detector attenuation. Check `tests/field-mix.test.mjs` and `tests/undr.test.mjs`.
- Blitz uses the saved play clock in `blitz.js`. Resolve each contact inside the rotating boundary against terrain or water in `advance`. Share that result with the cloud, the forked channel, the existing practical light and the sound emitter. A return stroke reuses its channel and report. Keep the continuous contact damage independent of flash timing. Check both detail levels against the pooled vertex limit.
- Decode `blitz.wav` on approach. Use 0.19 for the six-second electrical bed and 0.54 times strike power for each of four 0.8-second reports before distance and scan attenuation. Keep the original Wunder bank as fallback. Delay each report by range / 343 minus elapsed strike age, clamped at zero. Skip reports older than 190 ms. Leave each tail at its impact location and fade it on departure. Run `tests/blitz.test.mjs` alongside the field and geometry checks.

- `music.js` lists eight tracks in `dist/music` for the game and Sound archive. Six participate in the general shuffle. The title and The Tor share one continuing performance. Keep music gain independent of field effects.
- **Niflheim Vale · v201.** Reserve *Beneath the Drift* for the Vale during automatic playback. In `sound.js`, exclude `inMessel` and use `inNiflheim(x,z)` from `biomes.js`. It reads `localityAt` in the northern sector beyond a radius of 1,330 m from the world origin. At (0, −1330) expect Glacial Moraine and at (0, −1331) expect Niflheim Vale. Keep weather, light level and the current landmark label out of that decision.
- **Muspelheim · v203.** Use `inMuspelheim(x,z)` for the Volcanic Foothills and the entire rift. Match the map’s strict radius check. In the Sulfur Fields, (135, 1297) is inside the northern lip of the rift and (135, 1296) is outside. Continue the same performance when moving between the rift and foothills. Exclude Messel and keep weather independent of score selection.
- Require half a second on the new side of either regional boundary before scheduling a seven-second crossfade on the audio clock. Apply this in both directions. Loop `music/drift.mp3` in Niflheim Vale and `music/skardaz.mp3` in Muspelheim at the source during automatic playback. Keep both out of the general shuffle. A manual choice takes priority for one piece. Resume from the current location even if the player crossed the boundary during the selection.
- Run `node --test tests/music.test.mjs tests/field-mix.test.mjs tests/field-sound.test.mjs`. Check entry, exit, a short reversal, a full repeat, a manual selection and a return to automatic playback. Compare audible warnings with music enabled and muted.
- `field-bank.js` loads on entry. The contact strip has five adjacent 600 ms mono takes per group. Keep `groups` in the order of the peak table in `art/field_mix.py`. The same bank supplies the player, local human patrols and both kinds of crow call. Wildlife owns AI alerts. Calling the audio interface alone cannot raise an alarm.
- Clear daytime woodland uses the existing habitat clock and tree sampler. When the weather reads Clear, light exceeds 0.8, rain and ashfall are zero and Niflmist strength stays below 0.1, replace the scheduled single call with one positional exchange. Preserve the calm, canopy and sanctuary checks in `habitat.js`. Fade an active exchange on shots, alarm, shelter, night, weather change, travel, mute or pause. Never call wildlife logic from an audio source.
- Keep the numeric crow release parameter in `take.fadeSeconds`. Animal and weapon banks store the stop callback in `take.fade`. Passing that function to Web Audio as a duration produces an invalid stop time.
- Rebuild `dist/field/chatter.mp3` with `python3 art/crow_chatter.py path/to/freesound_community-crow-chatter-77612.mp3`. Keep the nine lengths in `field-bank.js` aligned to the cuts in milliseconds. The optional mono file decodes separately from the six stereo loops. Fall back to a single call while it is missing. Run `node --test tests/habitat.test.mjs tests/field-sound.test.mjs tests/field-mix.test.mjs` and check quiet exchanges against flock alarms.
- New indoor volumes and stair profiles can supply a `surface` name. Confirm the ground type at contact with `stepSurface` and add coverage in `tests/step-surface.test.mjs`. Elevated planks take precedence over water beneath them. The field and the sound archive share the same playback functions. The archive uses higher ambience gain for isolated listening.
- Rebuild the wind and forest layers together with `python3 art/wind_mix.py path/to/traian1984-ambience-wind-blowing-through-trees-01-186986.mp3`. Use the stereo passages before 34.65 s and from 54 s onward to exclude the bump and engine-like sweep. Remove low hum and soften the strongest surges offline with matched gain across both channels. After the splice, wind repeats every 28.79 s and forest every 29.84 s. `habitat.js` controls exposure and foliage gains. The wind filter follows room changes without restarting the source. Switch off procedural air and leaf gusts independently as their recordings become available. Keep the rain and Pale Gale paths. Check the canopy, weather, doorway transitions and call clarity using the field mixer.
- The six decoded stereo buffers loop through equal-power splices after trimming encoder padding. Habitat sampling runs about three times per second. The world mixer owns fade and release. Avoid restarting sources as the listener crosses a cell boundary.
- To audition the shipped tracks and samples, open `soundcheck.html` from the static site. Rebuild the remaining field masters with the effects command in `art/field_mix.py` and the matching dry takes. The older procedural scoring tools in `art/retired` write to a separate directory.

## Deployment and frame pacing

- The main heading uses the preloaded messel-blade-menu.webp with the full game title as its accessible name. Keep buttons and save state out of the illustration. All interface sizes share mark.svg. Refresh its cache key in HTML and interface templates together when replacing the emblem.
- The title imports gameplay on deployment. Await createGame once, then await reset and ready for every deployment. The game clock remains stopped until the actual spawn frame has been submitted. Percentages measure weighted stages and batch counts. They do not predict elapsed time.
- Scene builders yield between work units. Synchronous authoring tools drain the same generators with finishSteps. Keep registration order stable for seeded layouts, collision and saved references. Bind shelter coverage after the final static roofs are present.
- asset-stage.js collects distinct geometry and material variants including hidden equipment. It uploads available textures, compiles using the matching scene lights, then submits tiny offscreen draws using the real buffers. It restores ranges, visibility, instance counts, render target and shadow flags even on errors. The final spawn frame runs the real shadows and post passes. A bounded, nonblocking WebGL fence poll precedes the transition to play.
- Messel Obelisk. Preserve the surveyed foot, apron and 51 m height in `monument.js`. In `obelisk.js` each broad face carries eight sealed doorways and a recessed arch. Keep the jambs clear of the last two treads. Use the same `gate-walk.js` profile for both meshes, the two foot registries, the first-person camera and NPC gait. Round the shoulders outside the walking lane. Check the tread centres and rear joints against both the frame and the stone.
- Mirror the side bevel triangles across both axes. Keep the original taper and suppress horizontal grid snapping in profile. The three haze cues use the effects bus. Check both gates across the Messel clock wrap and after a time jump.
- Field arrivals. Stage one smoke mesh with the incoming rig. The cloud and sound stay at the original landing coordinates. Transfer the same walker to ecology after 3.6 seconds. Count eligible field seconds only (69.6–156 initially, 174–328.8 subsequently). Preserve the eight-second retry and one occupied slot. Run field-arrival and crowd after changes.
- Gate travel. Only an inward grounded step at the north or south opening starts a crossing. Keep the player on the safe side during the 1.94 s walk, prepare the destination and transfer once under cover of smoke. Fade back over 0.72 s. Let an occupied lane clear before entering. At Messel, deployments enter north and returnees emerge south. Keep the two smoke responses independent. Run gate-walk, obelisk, stair-steps, tor-relays, tor-return and messel-rim after changes.
- Messel rim. Keep both gates, car, player and scheduled cohorts on the same 88-second pit clock. Restore the ride from the saved start time before checking ground collision. Use the upper collision map only on the rim. Bridge, lookout and coach apron are flush with the 280 m landing. Keep the expedition and crossing counters frozen on both levels. Run the Messel rim, crowd and watershed save tests after timetable edits.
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
- Resolve keyboard events through `hotkeys.js` and display the current labels through `key-hints.js`. Check both press and release after a change, including a held movement key. Keep the desktop tutorial buttons off the field HUD. Preserve contextual prompts, status text and access to touch actions. Use V as the remappable Switch field view action and middle mouse as the remappable overhead-only free orbit action. Reserve primary mouse use and retain legacy custom keys. Ignore retired action IDs in older layouts and retain user bindings for current actions.
- Keep the crossing banner element distinct from the `hint()` binding formatter. HUD updates run before world and hand submission. Test first-person rendering through the first supply notice, interaction, healing, skill points, an empty magazine and an empty hand with remapped controls.
- Prime every held mesh listed by the hotbar, including meals that share animation durations. On portrait screens adjust the knife carry and raised rifle before wrist placement. Preserve field of view, sight alignment and the clearance probe.
- Run `node --test tests/hotkey-*.test.mjs tests/camera-input.test.mjs`. Verify the current layout after a reload, then check that a reset and its undo leave General settings intact.

## Mouse look and camera diagnostics

- Request unadjusted movement from the original user gesture. Unsupported options fall back to standard pointer lock. A denied request leaves drag controls available. Escape, blur, actual pointer lock loss and modal changes clear pending movement. Deliberate field projection changes leave existing pointer capture intact.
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

## Routine commitment · v226

- The native and fallback scorers receive neutral previous-task flags. After a routine expires, a rival needs a 0.12 advantage. Fresh threats bypass that margin. Keep squad timetables and expedition progress independent.
- Inspect `decisionStats` in `dist/decision-watch.js` for retry and incident counts and the last incident. Four switches in six seconds within 45 cm trigger recovery. For a personal movement goal, 1.6 seconds without 24 cm of net improvement triggers each of two side probes, then another stall triggers recovery. The ordinary collision planner validates movement. No teleport or squad reset.
- The monitor runs on personal decision ticks, outside saves. Actor reuse, clock reversal and long gaps discard history. The contact tag filters routine activity separately. Run `node --test tests/decision-commitment.test.mjs tests/individuals.test.mjs tests/life-native.test.mjs tests/field-identification.test.mjs`.

## A-Life persistence and Mule Drops · v212

- Bind the collision grid and actor lists to a simulation session in field-history.js. Keep runtime objects outside serialized data. Hydrate guard records before catch-up and stream survivors afterwards. A new mind belongs to a replacement after death.
- Distant fire checks ground at intervals of at most one metre and tests world obstruction. Hold ammunition until a clear shot is possible. The same injury and inventory records feed physical remains. Incident IDs are one-based offsets in the append-only save history. Do not sort or truncate the stored array when reading the journal.
- Migration uses independent seeded goals, staggered four-second updates and saved animal records. Keep the original den and slot indices for saves. Bind patrol anchors to den slots without changing the terrain registry. A rendered animal owns its own movement and attacks.
- Mule travel uses validated branches and reverse traces. Live actors steer and fight locally. Distant runners advance by distance on the field clock. Transfer the remaining manifest once to the saved individual. The spent crate owns no second copy. Keep the scripted night assault separate from ordinary road contact.
- The save API still accepts JSON snapshots. The storage adapter keeps small saves in JSON and compresses larger ones with the bundled zlib codec above 65,535 characters. Decode both generations before validating. Preserve the previous backup when the current slot cannot be read.
- Run node --test tests/field-life.test.mjs and replay tools/combat-bench.mjs on both builds. Record roster, shots, death frames, poses and any differences in off-duty movement before comparing timings.

## Mimir expedition gear and identity · v313

Use `mimir-mark.js` for Deep Pool stencils, field signs and faction UI. Keep the legacy SVG filenames for existing references. Match the helmet and sleeve bake in `mimir/expedition.png` to the stencil. The coat and removable pack share the 256 × 256 nearest-filtered sheet in `mimir-panels.js`. Preserve the sleeve triangle bindings and keep the webbing attached to the jacket. Use `packStamp` for the 11 × 15 label on the lid. Run the Mimir identity, panel, expedition and body-fit tests on changes.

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

## Exposure and field HUD · v219

Advance the signed thermal value on the simulation clock in dist/thermal.js. Keep baseHP separate from the cold cap and the HP actually displaced. Restore only displaced HP and preserve subsequent damage. Persist wetness, exposure and condition timers in the character snapshot. A missing thermal entry defaults to neutral. Recompute local shelter, shade and travel direction after loading.

Use resolved horizontal travel for wind exposure. In heat, sample the world-space solar direction from torso height against fixed roof tiles, terrain and nearby tree cells. Cache the 32 m test for up to one sixth of a second during ordinary travel. Keep the result independent of camera orientation, rain texture uploads and shadow settings.

Regenerate the universal 37-frame plate and its fill bounds together with node tools/vital-plates.mjs, then bake the three aligned 47-pixel Watch Marks palettes with node tools/watch-plate.mjs. The field HUD reads the interpolated crouch state and one health pool. Preserve the same percentage through a stance reversal. Stamina uses ten marks scaled to maxSt. Use foodRate, waterRate and sleepRate from thermal.js directly. Change a need’s arrow after 700 ms in the same tier (1.25× orange, 1.75× double red), clear immediately at zero and reset on player replacement. Include settled tiers in the redraw check even when rounded percentages are unchanged. Keep the accessible description and inventory values. Use the input clock for the compact desktop hotbar, including wheel selections and rapid taps between rendered frames. Touch targets remain available while aiming.

### Contact identification · v221

Use the existing recognition pass for people, drones and Wunders. Leave monsters and wildlife unidentified. Test against terrain and opaque scenery. Read current AI state without advancing the planner or saving view data. Keep status, contact and Watch Marks on the same left inset. Give the faction crest, name, range and action priority. Preserve case numbers.

Build a 72 × 72 still from the actor’s head and collar in likeness.js. For distant silhouettes, use the member’s assigned cast profile and kit. Keep print colours and ordered dithering in portrait-ink.js. Cache by fitting, invalidate on a wardrobe change and leave the live pose and full-body renderer untouched. The creator sheet has four columns and four rows in saved face order, eight presets per gender. Use tests/field-identification.test.mjs, tests/portrait-ink.test.mjs and tests/title-load.test.mjs.

## Muninn field log · v205

Keep the tape tally and field log at the same upper-left anchor. Keep entries in one compact group. See v208 for the persistent heading and location. Prioritize emissions and contact with Wunders above timed messages. Keep the emission vignette in the world HUD. Preserve the loot feed during an inventory transfer and clear field-only notices in Messel. The eight-day registration notice and opened records retain their close action. Keep dialogue, identification, tool controls and aiming cues independent.

Pass the tape counter and clip entry separately to camMeter. Write message text as plain text and let orum.js stamp the currency. The HUD consumes existing events without awarding money or recording a second clip. Keep the old thought timers out of both the simulation and the checkpoint key list. Ignore those keys when loading an older character.

## A7 field injector · v206

- `hands9.js` uses the same 1.48 s `kit` action from the ready pose and quick first aid. Keep a held injector in place at phase zero. When the action first crosses 64%, `fieldkit.js` calls `use` once to spend a kit and restore up to 45 HP within the current cap. Preserve the existing checkpoint and redraw rules.
- Solve the left cuff first. Cache the contact point and normal per sleeve geometry. Seat the pressure face on that moving surface before fitting the right wrist. Limit `thumbWebRows` to one on the injector hand and two on the bracing hand. Keep the thumb pad on the button throughout its stroke.
- Drive `stim-injector.js` from the action phase. The needle extends before contact and retracts by 75.9%. Compress the guard independently of the piston and fluid level. Keep the dose spent through release at 82.4%. Carry the wrist velocity into the throw without creating world loot.
- `field-audio.js` sets the pop, stim and cloth cues at 32.3%, 55.8% and 81% respectively. Fire each once on crossing. Run `node --test tests/stim-injector.test.mjs tests/hotbar.test.mjs tests/thermal.test.mjs` and check both sleeve profiles during forward and reverse playback.

## Field tablet and convoy contracts · v207 and v230

- Use the normal game update and render loop for Muninn. Continue simulation, weather, threats, reloads and autosaves with neutral player input. Refresh the clock and conditions in place. Keep radio reception exclusive to the radio tab. Pause on loss of focus. A lethal hit must dismiss the terminal before the fall.
- The equipment and the terminal own separate B.8 grips. Use the signed travel time in tablet.js to select exactly one near scene per frame. On the equipment side only the render camera moves. On the terminal side project the HTML at the glass plane and solve both grips. Never reset the held slot, freeze the world buffers or start a second render loop. Preserve the Model Viewer training broadcast.
- Refit the glass at the current pose on resize. At rest remove its transform for exact chart picking. Keep the terminal inert in transit. Request pointer capture in the close gesture, restore play input after the hands return and allow the remapped Muninn key to reverse the motion. Preserve Escape, touch and reduced motion.
- holdup.js uses the saved intercept order and the two participants’ identities. Both streamed and distant decisions feed the same handover. Only a completed spoilFreight transfer in provisions.js can post a robbery. Ordinary robberies reserve a single salvage slot and retain the stolen share through rest and unloading. Desperate Wulfshead exchanges in v270 can take a complete needed provision lot; record the actual quantities in one bounty incident and debit the convoy’s Orum. Persist the stolen manifest on its living carrier, consume from it only once and deposit the remainder at an owned camp. The convoy must physically travel to a stocked supplier, debit its actual ledger and carry the replacement to its original destination. Reset the shipment flag on fresh loading. A completed body search is a separate offence.
- Record an attributable lethal hit at the combat source. Use roadTeam for a survey escort. Keep the case serial on the saved person. Neither a reused render actor nor a repeated callsign grants identity. Snapshot the location at the time of the offence and bound each case to three reports and the closed history to five. Pay via finances on a lethal player hit after retiring the case. Other deaths and replacements close the case without payment. Older saves have empty optional fields until a qualifying event.
- npc-needs.js stores bounded meters per provisioned mind. Camp stock and shortage history persist independently of replacement crews. Use existing road links for the re-supply trip; only plan at a stop, keep ordinary combat interruption and avoid adding convoys. patrol.js eases raised wrists through the shared fixed-length solver, hides only receiver branches, and restores both local glove transforms before the next grip solve. patrol-dress.js attaches the existing freight bundle to its recorded carrier until delivery or death.
- Run node --test tests/{freight-robbery-return,farm-freight,npc-needs,wulfshead-desperation,wulfshead-provisions}.test.mjs and node tests/freight-stress.mjs 4 72.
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

## Falkenrot cigarette action · v245

- Verify new weapons and items against active smoking at several burn lengths. Run `node --test tests/smoke-clearance.test.mjs` to check the projected edges of the weapon and cigarette through aim and return. Check optic fittings, free aim and bow draw. Review hands, sleeves, UI, stowing and any item outside the registry separately. Keep geometry scans in tests.

- Metzger and general supply counters sell cigarettes in packs of 20 and lighters individually. Keep these goods separate from squad provisions. Only the lighting action spends a unit, at phase 0.78 after checking the ignition source again. Store the expiry on the player clock. The active burn leaves both hands free and survives weapon changes and saved games.
- Blend the low left carry into the extraction pose by phase 0.16. Keep the palm low and seat both thumb pad rings under the F and A. Share grain maps across the filter, paper, ash and coal instances. Modulate emission with the coal map so the crust stays dark. Begin lifting the filter after 30 seconds so the tip stays in view at the standard field of view. Keep the final ash length through handoff. Keep the lettering off the lid and fold. The dark steel lighter has a vented chimney, a sprung cap and four flame layers. After the burn, wait for free hands. Seat the pinch before removing the filter and release at phase 0.68 of the 1.66 second discard.
- Keep the right pinch attached through phase 0.55, then release and withdraw before the lighter enters. The ember uses one noise-driven transparent plane. Sample in plume-local pixel cells. Delay the first wisp by 0.45 seconds and grow it through 2.1 seconds. Swing left while aiming and reduce smoke opacity with the turn. The equipment rig owns the pack, loose cigarette and lighter. The eye owns a separate burning cigarette after ignition. The HUD uses the fourth rest indicator state for recovery. Test with `node --test tests/smoking.test.mjs tests/hotbar.test.mjs tests/field-vitals.test.mjs`.

## Tinned coffee · v214

- Keep `coffee` on the 2.75 s clock. Use the same phase for the B.8 grips, ring pull and seal in both play and the Model Viewer. Rewind all three on a new draw. Keep the rim seated through both swallows. Only the field kit applies the benefit and spends the tin at 78%.
- At audio unlock, load `field/coffee.wav` via `coffee-audio.js`. Split the mono 48 kHz strip at cumulative millisecond boundaries. Key alternation by bank and contact so the canteen and coffee never advance one another's takes. Re-stamp the module when the strip changes.
- Run `node --test tests/{coffee-tin,field-mix,armory-geometry,sleeve-motion}.test.mjs`. Check the grip in portrait and landscape, both elbow guides, interrupted drinking and the last tin.

## Field meals · v210

- Keep the actual item in `consume.item` for the mesh, sound and inventory. Use `consume.id` for duration. Smoked boar shares the 3.5 s ration clock and porridge shares the 4.1 s stew clock. Apply the portion and checkpoint once when crossing 78%.
- Prime all four models. In `field-meal.js`, pose the packet or tin before fitting the B.8 gloves. Keep the tear strip hinged and the spoon level on the lift. Derive the bite edge, spoon load and food surface from the current phase so the Model Viewer can seek backwards. Check both elbow guides through the return.
- Load `field/meals.wav` once at audio unlock. Split the 48 kHz mono master at cumulative millisecond boundaries at the device rate. Alternate the two takes for each contact independently. Keep fallback cues available during decoding. Stamp the master with `meal-audio.js` when either changes.
- Run `node --test tests/{field-meal,field-packet,mess-tin,meal-audio,armory-geometry,sleeve-motion,field-mix,canteen-audio}.test.mjs`. Check inventory and hotbar starts, cancellation and the last serving.

## Mimir Muninn FT-12 · v211

- Use Muninn for the player-facing name. Retain the internal `pda` action and saved bindings. Keep the maker’s plate on the case in both the viewer and play.
- In drone-chart.js sample the terrain on a two-metre grid with north along negative Z. Base the shaded relief on bed elevations. Interpolate contour crossings on the same two triangles as bed(). Ground observations alone expose freight roads, bridge decks and discovered sites. Keep the survey in the same metre coordinates as map picking. Run tests/atlas-watershed.test.mjs after changes.
- Keep chart-lettering.js in CSS pixels after the metre transform. Reserve the player and controls before resolving labels, with the tracked target first. Use the FT-12’s IBM Plex Mono face in capitals and load it with the terrain sheet. Give ordinary names a thin halo and reserve the filled tag for the tracked destination. Sample regional names from the visible map window. Use known sites, charted tiles and the same room visibility checks for the local index and symbols. Select existing objects for routing and prefer recorded entrances. Run tests/chart-lettering.test.mjs and check The Tor at building scale.
- Budget 300 ms for equipment travel and 530 ms for the case. Use tabletFit for both the housing and HTML. Scale the original width to 94% on desktop and 97% on portrait or narrow displays.
- Prepare the static terrain chart in slices during equipment loading. Surveyed routes, markers and case locations remain live overlays. Stage the tablet meshes and texture alongside the other first-person assets.
- Lower the paused equipment over 185 ms with a separate camera using the same projection. Leave the gameplay eye, wrist constraints, reload and ammunition alone. Skip this step when there is no held rig in Messel. Lift and settle the reader over 530 ms. Apply one pose to the case, grips and HTML projection. Limit the time step after a stall to 40 ms. Reduced motion and resize go directly to the reading pose.

## Muninn radio · v211 and v231

- Treat Radio as a receiver over the play mix. Fade only the score to zero for the entire tab, including gaps. Preserve current effects, ambience, weather, player reactions, NPC contacts and alarm cues. Continue tracking the region and danger under the mute. When leaving, apply the latest music setting and threat trim. Hidden pages and master mute still silence the receiver.

- Load `muninn-radio.mp3` once on demand. The cache key follows `muninn-receiver.js` and includes the recording’s digest. In `muninn-calls.js` each row gives one burst’s start time and duration in seconds, followed by its operator ID. Include the static in the burst and leave silence on both sides. The wire’s written reports stay independent of playback.
- Route one source through the limiter and master. Schedule the next burst on the audio clock when the previous source ends. Keep German speech at the recorded speed and pitch. Vary gain between 0.215 and 0.28. Request single calls, pairs and triples with 52%, 38% and 10% probability. Alternate operators between turns. If no reply is available, end the group and preserve the shuffle. Keep the gaps between groups longer than the gaps between replies.
- Shuffle once through the pool before recycling any burst. Exclude the latest third, rounded up, across the boundary and retain this queue between visits. Only count bursts that started. Cancel pending replies and ignore late decode or completion callbacks after exit.
- Run `node --test tests/{muninn,muninn-receiver,field-tablet,atlas-watershed,field-mix,hotkey-page}.test.mjs`. Check the first draw, an interrupted draw, the returned weapon and silence outside Radio in a browser.

## Paired field replay

Run `node tools/combat-bench.mjs /path/to/baseline/dist 3412 combat dist` and repeat with `tor` in place of `combat`. Use separate directories. The harness alternates ten-frame blocks, records the same seeded battle or northbound Tor walk, and checks roster samples, poses, route, fire and drops before reporting results. The main-thread measurements exclude browser UI, GPU work and audio output.

## NPC arrival and gameplay timing · v215

- Keep forecast buffers separate from live cast materials. Queue at most eight candidates, transfer one map at a time and retain at most eight ready buffers. Match the complete head key. A late or failed worker must never delay a spawn. Preserve the v214 texture pixels on both paths.
- With `?profile=1`, Shift+F7 restarts the active minute and F7 exports the window. Use nearest-rank P99 over browser intervals, including stalls. Treat missing GPU queries as unavailable. Compare the same route with fixed display settings and report peak intervals alongside the 16.67 ms target.
- Run the cast-ahead, play-metrics and combat-profile tests, then compare the paired Tor and combat replays when changing these paths.

## Woodland shadows and canopy transitions · v287

- Keep the 40 m local-light caster radius (32 m software) but extend the directional caster list using the shared 55 m orthographic light-space volume, conservative tree/cell bounds and cache margins. Do not use the eye cone or color LOD to discard sun casters. Keep local-light and color prefixes separate from the directional-only tail of each instance buffer; retain the existing depth-pass schedule and resolution. Full crown depth uses the same wind and alpha cutout, without eye-dependent LOD dithering. Software keeps the existing coat of broad canopy fill in place of leaf casters. Combine broad terrain shade and direct depth occlusion by the strongest contribution, rather than multiplying two copies of the shadow. Use complementary screen masks for the near and far foliage at 48–68 m, or 36–50 m on the software path. Update the camera and zoom uniforms every frame and keep 3 m of overlap beyond each end for cached color instance lists.
- Check the instance transforms in tests/woodland.test.mjs and compare the sun depth map while turning at W0172 S0154 with the clock and wind frozen.

## Frame preparation · v218

- Use fixedBranch only for closed groups of rigid children such as the town tree geometry and baked shadow cells. Moving parents and child membership invalidate the cached pass. Animated sockets, doors and articulated rigs stay live.
- The rigid patrol palette copies existing world matrices directly. Only identity inverse binds qualify. Preserve fallback draws on visibility, hierarchy or material changes. Keep the existing character batching option.
- Forecast only appearances. Reuse candidate storage, invalidate by member, assignment and name, and limit prediction to 18 m beyond live range. Do not wait for a portrait or modify the simulation from forecast code.
- Compare both replay orders with a yielding warmup. Report GC pauses separately from positive heap deltas. Keep the same seed, rendering settings, scripted inputs and full NPC roster.

## Free aim · v222 and v229

- Keep freeAim and ironAim independent, both defaulting to balanced. Store preferences with the other control settings. Keep angular offsets transient and reset on unequip and world reset.
- Split mouse motion once per frame. Project the resulting gameplay ray into the hand camera before wrist IK and cover tests. Use the same gameplay ray for projectile spread, laser and identification. Keep movement camera-relative.
- Free aim blur (aimBlur, on by default) belongs only to the hands in the final composite. Derive a centred exposure of up to 8 ms from the change in bounded hip offset. Cap each side at 0.45% of frame height. Keep the centre texel exact and clear the sweep on stops, handling, aiming, optical views and tablet draws. Never sample previous frames or change the gameplay ray, hand pose, world, HUD or input timing for blur.
- Check both sights at separate depths through firing and strafe. Rotate axial movement with the sight line. Run the free-aim, cover-tilt, field-identification, weapon and display-units tests when changing these paths.

## Ouroboros current (v225)

Use the shared metre grid in river-current.js for the main channel. Each RGBA8 texel stores X and Z velocity in units of 1/80 m/s biased by 128, wake intensity and coverage. Match bilinear CPU samples to texture centres. Use the bed under bridges for visible flow and the supporting ground for player depth. Apply drift after stroke drag and before collision, excluding passive travel from stride. Keep local debris in one batch and skip the flow lookup away from the river.

## Gjallarhorn · v232

Derive the field log, tablet, horn offset and sky rupture from the campaign emission clock. Weather studies may scrub the front independently. Use the 60-second lead and 16-second damage window in sector.js. Keep pulse deadlines across load and derive shelter from emission.js. Only the damage window permits open-sky injury. Test sightlines with sky-gaze and shelter heat with thermal. Keep the vignette separate from the alert and update the FT-12 header without replacing its active tab. Test with celestial, emission, camera-input, field-log and muninn.

## Ouroboros mist · v234

Reuse the ground mist batch and the current texture in the vertex shader. Keep the distance fog used for visibility culling independent of altitude. Use continuous weather weights from sector.js. Test with river-mist and river-current.

## Field simulation and materials · v242

Use living shooters and their actual targets for the remote hold decision. Preserve the two directional visibility tests, including the case where only one side can fire. After 90 seconds of sustained aim, allow 36 seconds of movement under fire on the assigned route. Measure stationary combat separately from laboratory rest and scheduled roadblocks. Debit kitchen meals once. Save the kitchen credit in the store record and the next full smoking benefit on the player clock. A repeat burn keeps normal fatigue and suppresses the recovery chevron.

Measure checkpoint coverage against freight paths with real destinations at both ends. Retain the roadside yard footprint after changing a duty. Run the route clearance sweep after changing an installation or erratic. Keep distant terrain grain at a lower spatial frequency than the near pixel texture. Paint ground marks into the existing surface pass. Use the Muninn alphabet for compact controls and quantities.

## Calendar and independent event time

Use world-clock.js for hours (300 seconds), days, shifts and dated reports. Convert simulation timestamps with calendarAt(state, timestamp) before calculating calendar dates and ages. Persist clockStart on the player and propagate it to road life. Older saves switch pace at their saved elapsed time. Never multiply the raw simulation clock during migration. Keep emissions, weather front keys, Wunder pulses, movement, combat and animation on simulation seconds. Use localForecast for Radio predictions so the HUD and reports share the same regional weather calculation.

## Road patrols returning through the Tor

- Retire sentry slot 1002 on load. Preserve all other post IDs and keep the Ninth Horn schedule independent of field arrivals.
- Only regular Field Operative road patrols accrue duties. Count completed watches, field legs and successful freight or search stops. Decide at the stop before recovery reduces fatigue. A pair can finish after two to four duties, or sooner for exhaustion, injury or loss of a partner.
- Keep the decision on the squad and each operative’s progress on their saved record. Follow the baked roads through the Tor supply stop. Keep combat and crowd movement active. Do not redirect a returning pair to take a camp.
- Transfer one living operative at a time at the Obelisk. The crossing effect reads the actual position, name, outfit and weapon. A rendered operative must be within 0.46 m of the threshold. Sleep and distant travel use the same route and walking speed. Crossed members retain health but leave active strength, observation and targeting. Permit an unseen relief shift one game hour after the last crossing.
- Exercise the return, save boundary and courtyard separately with tor-return, individuals, crowd, horn-cycle and horn-table.

## Bullet contacts and ground stains · v256

- Supply a reusable {normal, kind} record as the optional third argument to collision.trace. The nearest blocking surface owns the record. A null kind at a terminal hit selects terrain. Distances, player-only obstacles, damage, plate transfer and line-of-sight rules retain their existing paths.
- Set impactKind on authored colliders. The render mesh and its visual detail level do not select the hit. Untagged hard cover defaults to stone, village joinery to timber and expedition equipment to metal. Use the same clipped segment for water entry. Keep the subsequent submerged bed quiet.
- Use the shared fragment and dust pools. The impact strip has 36 mono 48 kHz cuts, three per surface in strikeKinds order. Use strikeMs for the duration of each take. Hash the WAV with field-bank.js for cache invalidation. Route impacts directly to the world mix with positional filtering and a return delay of distance / 343 seconds. Skip unavailable material samples while the bank loads. Keep the gun report and creature reactions separate. Cluster only near-simultaneous contacts on the same material within 1.5 m.
- Use elapsed time minus born and the original bleed contact for the stain. Preserve the existing loot and fall state. Keep the grain field fixed as coverage advances, and cache each settled ground grid. Test with material-impact, field-render, field-mix, ballistics and stray-remains before release.

## Zweihänder · v257

- Use the item ID `zweihander` in the existing `knife` slot. The FM-500 alone permits skinning. Keep both weapons as single equipment items. Stock the sword only at permanent arms counters.
- Keep the 177 cm mesh in local centimetres with the guard at zero and the tip at +130 Y. Rebuild the portrait with `node tools/zweihander-icon.mjs` after a mesh change.
- Use the shared player rig and B.8 contact meshes. Solve the hilt before the elbows. Lock both palms through idle, guard and recovery. Keep the 185.6 ms commitment window independent of the 1.38 s cycle. Trigger the air cue 180 ms before the centre crossing at phase 0.61 in sword-timing.js. In zweihander.wav, the four 520 ms takes follow the descending, backhand, rising and thrust order. Sample the same paths in the viewer and in combat. One press can resolve at most one hit, including across long frames. A wall checks the weapon before a direct withdrawal.
- At commitment draw one independent uniform index into cutNames for a cut. Allow consecutive repeats. The overhead uses the negative X edge and the centred first sweep. Use swordKg for inertia while the sword is equipped. Blend carry into the filtered turn by commitment and restore carry in the last 13% of recovery. Fade out the turn for a thrust. Keep the camera under player control and leave firearm free aim independent.
- Drive cut traces and the rig from sword-path.js. Sample the blade 95 cm above the guard every 6.9 ms from phase 0.58 through 0.65. Apply the shared turn quaternion before converting from the weapon lens to the world lens. Interpolate the view and turn between simulation steps. Check the body line and stop at the first hit or obstruction. Start the reaction at hitPhase. Never extend the sweep into recovery or let walking sway steer a hit.
- Hold attack to thrust. Right mouse and touch Block raise the guard. Call intercept only at confirmed player melee contacts. Preserve rear attacks, firearms, hazards, delayed shock and the FM-500 controls.
- Key the four angles for each arm in the same pose as the blade. Measure wrist deviation and flexion from the glove’s heel to the middle knuckle. Roll about the forearm with the cuff and track the elbow plane through blocked contacts. Check the binding on both sides at intermediate frames. For the rising cut, sample velocity at the heel, middle and tip against the local +X bevel and Z face.
- Run zweihander, armory-geometry, sleeve-motion, knife-combo, issued-arsenal and equipment-transfer. Review the grip from both sides and at normal speed in the equipment viewer.

## Wardbore-12 · v278

Keep the 256 × 256 painted atlas on the shared rifle finish. Compare steel, grain and wear under the same light as the StK-47 and SP-Talon. The left stamp must never appear in reverse through the opposite flank.

Load the Wardbore banks at deployment or on demand in the viewer. Keep close and positional shot selection independent. Each unpitched stroke has 180 ms of travel before the impact. Use wardStroke in the game and inspection clips so both actions cross the same contacts. Drive the seat from the actual ammunition transfer. Use wardHandling for the guide and sleeve cues. If a recording bank is unavailable, keep the existing fallback sounds and gameplay clocks intact.

Keep the inventory key `wardbore`. Use the B.8 fore-end grip and its existing mitten mesh. `ward-grip.js` blends a wrist-relative carry pose on that mesh. Keep the index pad clear of the prop end and the thumb on the shell through the handoff. Release and return below the fore-end. Restore the original grip on interruption. Never tie the inventory transfer to the visual shell position.

Keep the prop in `wardbore.js` shared by the B.8 receiver, the M01 carrier and the inspection views. Use `ward-motion.js` for clip length, hand contacts and fore-end travel. The brace is attenuated at full aim. The pump still moves. Apply the shared cover and handling transforms before solving the wrists.

`ward-field.js` owns the shot cycle and the reload contact counter. Advance both on the simulation clock. Every crossed contact transfers one shell, capped by capacity and reserve. Skip the generic refill on completion. Use the actual inventory ID for mag and queued actions, and the base ID for dispatch. Only the existing magazine and reserve counts persist. Clear transient animation state on reset and cancel pending work on weapon change. Keep field issue independent of the M01 viewer entry.

Run `node --test tests/{wardbore,ward-audio,wardbore-framing,player-body,weapon-recoil,cover-tilt,smoke-clearance,smoking}.test.mjs` after changes to the handoff or timing.

## Boot audio · v283

Resolve boot surfaces at contact time with the final boots argument of stepSurface. Preserve single material IDs for animals and impacts. bootContact uses an equal-power pair for partial player coverage and one spatial voice per NPC. Keep the 24 kHz mono strip in field-bank.js order with five 400 ms cuts per boot material followed by five 600 ms crow calls. Master with art/boot_mix.py and stamp the asset keys after changes.

## Field view selection · v302

Use first person as the visual benchmark. Follow the dual-view acceptance checks in design manual chapters 12 and 15. Evaluate isometric controls, occlusion and frame pacing on the same route before sign-off.

Keep `viewMode` in browser settings. Default to first person and create the orthographic camera on demand. Keep one legitimate browser pointer-lock session across deliberate projection changes. Render a bounded normalized virtual cursor from relative mouse reports in overhead view; retain absolute pointer and touch fallback when uncaptured. Never reacquire or release pointer lock or change fullscreen from V. Preserve normal Escape, menu release, and browser-native initial notices. Preserve first-person lean and movement. Use the same simulation, collision, equipment, full-body patrol rig and NPC travel state. Drive stride and foot contacts from resolved displacement. Overhead travel integrates short, eased camera-relative motion before ordinary collision; grounded player travel may retain only the tangent component of a glancing step against a registered solid trunk, with bounded collision probes and complete collider checks. Head-on movement stops; do not bypass adjacent trunks, walls or fixtures, and preserve the first-person, NPC, stair, swimming and airborne paths; release brakes rapidly and movement-facing pivots ease into alignment. Actor changes and teleports reset transient velocity without save fields. During a deliberate field-view transition preserve held locomotion and aim stance, hand over travel pace and honor aim release immediately; other action edges remain suppressed and no input is replayed. Isometric forward walking uses 71% of the usual 3.68 m/s base rate. Left Alt selects 1.32 m/s. Sprint overrides the toggle. Left Alt toggles the same slow pace in either view; retain that choice through a deliberate view exchange. Restore pitch and clear pan and turn velocity on exit.

Use one bearing for the lens, movement axes, compass and directional hit indicators. The Lean bindings rotate the overhead camera. Hold the free-orbit binding (middle mouse by default) and drag horizontally, then ease to a stop. The remappable view switch fades the single active camera under a short animated pixel-static veil (12 discrete 288×162 noise frames, rolling RF band and body/aerial feed labels, no bright flashes or second scene render), triggers distinct quiet non-spatial disconnect and acquisition cues on request and first rendered frame, commits the real view once and reveals after the new draw; continue held travel and aim stance during the veil, suppress discrete action and orbit input, honor releases immediately, and clear orbit state on mode/blur/release. Smooth ordinary vertical span from 4.6 to 24 metres and clamp live outward zoom there, before the dormant scenic band. A slower inward 4.6–2.4 metre shoulder band lowers the orthographic lens to about 6 degrees on level ground and frames the operative toward the selected screen third (X by default, remappable in View) while retaining the same field projection and control basis; preserve room and foliage cutaways and ensure the operative remains visible. In the shoulder band, provide restrained, eased and bounded visual lead toward movement and the pointer, never steering camera bearing with the pointer. Keep the established pixel reticle in screen space and remove it when orbiting or outside the field. Preserve first-person and normal overhead cursor behavior. For the shoulder band, sample the actual cross-slope under the lower near plane and raise pitch only as much as necessary, easing downward as the slope clears. Prefer this to a large rear translation that misplaces near-field fog; use bounded optical-depth clearance and equal far-plane adjustment as fallback. Slow outward wheel input from 19 to 24 metres; repeated steps then open the scenic band to an effective 54-metre span and 8-degree pitch, with up to 188 metres of forward landscape reach. Use one physical world and sky pitch, actual bearing and operative-position parallax, never camera boom distance or pan. For the overhead sky only, use a fixed cylindrical azimuth projection with aspect-bounded horizontal angle: angular rotation moves each landmark at a uniform pixel rate and does not stretch its elevation at the edge. Use the actual camera bearing directly, with no separate scenic sky state, angular offset or catch-up. Apply a scenic-only orbit input multiplier from 1 to 0.55 as the zoom opens, identically for keyboard and drag. Keep first-person and ordinary overhead rotation unchanged. Feather distant foothills into terrain haze; apply a maximum 12% scenic-only static middle-distance fog relief while preserving near-field and far-plane fog and actual gameplay visibility. Clear rising ground by translating along the optical ray and extending the far plane by the same amount, preserving the image projection. Bound aim panning in screen space. Pick the cursor surface through the active orthographic projection. Recompute the direction from the character after movement, before firing. Use the shared collision trace and animated hit volumes. Draw the beam from the posed muzzle and clip it against cover. Only cursor picking may disregard the removed section of a wall.

Door locator text uses the actual registered portal and is projected from its world anchor each frame. Query only local nearby portal cells, refresh visibility at most every 120 ms unless the operative moves significantly, reuse three DOM labels, and hide behind unrelated physical foreground or route occlusion. Never modify door physics or reveal the marker in first person.

Do not hide actors based on character heading. Project contact bodies into actual orthographic screen space, allowing tolerant hover, acquisition/release hysteresis and independent nearby friendly interaction eligibility only when not aiming; retain the far inspection card, name the actual action recipient, preserve explicit close selection and object priority, and keep the ephemeral contact out of saves; verify the selected context against geometric occlusion from the physical player eye. The camera compass uses map bearing and separate operative orientation. New distant hostile player encounters require projected viewport readability, while existing or immediately nearby encounters and direct provocation remain valid through camera changes. Do not alter NPC-versus-NPC or first-person behavior. A pixelated awareness cue is driven by confirmed hostile sight events, uses eight camera-relative sectors, pulses on acquisition and fades after sight is lost; it does not follow an unseen contact. Keep monster visual confirmation bounded and reuse existing detection results when available. Keep geometric occlusion for context prompts without a per-actor visibility pass. The player-only color material lift, occlusion-only pixel marker and terrain/stair-support footing ring are presentation-only. Reduce the footing and locator dimensions and footing opacity progressively in the shoulder band. Render the marker behind existing opaque depth using one small draw, with no depth writes or additional scene pass; do not mark other actors. Cache supported ring positions and break strips across discontinuities. Keep shared actor and shadow materials unchanged. Movement controls heading except when the cursor owns it.

Register each enterable footprint with its actual portals, door or flap state and orientation. Mark sealed structures explicitly. Give actual occupation priority over adjacent door approaches. Limit the eased dithered section to one footprint and trim eaves against adjacent and sealed lots; use authored eaves for roof clearance and preserve rear wall context. Nearby loose outdoor props may feather, but unopened structural meshes and lamp glows do not. Reset its shader coverage after the colour pass. Apply canopy screening to intervening leaves, with a wider 4.45–6.2 metre radius, a broad relaxed world-heading opening up to 28 projected metres, and a stable focused cursor-plane tapered opening up to 38 projected metres. Blend the relative endpoints with aim weight and ease the result in world space; ordinary exploration follows resolved operative facing, not camera bearing alone. Smooth the target in world space; use independent stable 64-level ordered dither, rather than changing the cutaway with object selection. Grounded trunks remain opaque; upper intervening stems may feather in the colour pass only. In the shoulder band, blend local foreground relief toward a narrow operative-centered, depth-limited ellipse; retain established gaze and cursor corridors, open-room gating, and outdoor loose-prop restrictions. Foreground architecture cutaways affect the orthographic color pass only, and never floor fragments, collision or shadow depth. Mask precipitation in the active open room. The Feast Hall’s floor remains in the color and depth passes; only its broad decorative floor-shadow overlay is suppressed in orthographic play, preserving first-person shade and structural shadows. Reuse overlapping weather-height grid samples, keep conservative forest batch margins during rotation/pan, and avoid redundant sun-shadow refreshes for character yaw alone. Preserve collision, trunks and shadow casters. Anchor fog, ground illumination and water effects to the observer. Use the scenic camera’s true projection and an observer-centered terrain, woodland, scenery and water coverage envelope. Cache stable hinterland strip prefixes; never repack simply because the cursor changes direction. Keep existing outdoor powder/ash boot tracks at full strength for 60 seconds and fade over a total lifetime of 240 seconds, using one 20.48-metre, 768-square world-aligned texture, at most 1,024 impressions and at most five uploads per second. Retain washout and reset; skip stationary opaque repaint and renew overlapping recent marks. In orthographic field color only, ease static landscape haze with a weather-gated world-direction cone that follows ordinary facing and becomes more focused on aim; preserve dense weather, near-field shading, actors, collision, and detection. Feather the far plane into the atmosphere. In overhead play, positional audio uses the operative’s physical location and eye height with screen-relative camera bearing, never the aim heading or boom/pan/zoom; maintain source ranges, occlusion, ambience and first-person physical-eye orientation. Recreate the optional ambient-occlusion pass on projection changes because its shaders compile different depth reconstruction paths. Only actual sky fragments use panorama directional sampling; the existing biome vistas, weather and geometry stay world-aligned.

Run `node --test tests/{iso-view,isometric,iso-aim,field-awareness,field-style,woodland,water-surface}.test.mjs`. Check both camera switches at Standard, Balanced and High lighting. Include the courtyard fire barrel, dense canopy, sloped ground, an open doorway and adjacent occupied rooms. Compare the same route and renderer settings when reporting frame times.

## Camera feed rendering

Keep cameraFeed opt-in. Apply the sensor response in ash-print after the display curve and before pixel quantization, without resampling or filtering the DOM HUD. Select the treatment by projection. Both overhead zoom ranges use the OD-04. Blend over 150 ms during the existing view reveal and freeze temporal noise for reduced motion. Off must use the original print material. Read REC from recording(p) and leave all tape mutations to the recorder.

## M01 facial planes

The face cage in dist/m01-mesh.js supplies the shared rest positions and triangle splits. In dist/cast-face.js, facialPlanes uses the original cage indices to blend normals across duplicated paint corners during geometry construction. Keep the ears, jaw underside and collar separate. Run tests/face-planes.test.mjs on both covered and uncovered heads after changing the cage or preset offsets.

## Wardbore carrier and sleeve checks

Use gaitClips and gaitPose for the Wardbore carrier in the viewer. The live player retains distance-driven stride. Route the sling from the fitted upper-arm joint in torso space. Check both wrist sockets against the cuff pivots and posed sleeve bounds. Count Mimir patches separately from armbands and from the jacket they share.

### Field Operative appearance

Keep saved coat IDs 0 Midnight, 1 Slate (default) and 2 Spruce. Helmet 0 follows the body and overrides use coat ID plus one. Derive first-person sleeve tint from the same identity as the creator and patrol mesh. Cache the painted fabrics by dye. Fit the issued radio pack after body tailoring, preserving back contact. Changes to the issued pack topology require updating the panel ranges in field-pack.js. Check both builds with field-color, field-fitting, field-raven and player-packs.
