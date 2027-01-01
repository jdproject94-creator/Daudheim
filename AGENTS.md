# Daudheim locomotion

For every new walkable stair, curb, raised threshold, stepped platform, or similar obstacle, register the physical treads with the world's shared footStairs registry when building the geometry. Reuse the same profile for rendering and foot contacts. Keep swing clearance at 0.11 m above the higher step on ascent and descent for all walking rigs, including the player. A planted foot rests on its actual support. Preserve flat-ground gaits, jumps and ledge falls.

See ENGINE.md for the authoring API. Test both directions, approach, landings, stops and reversals against the rendered treads. Keep the workshop and preview helpers outside the title bundle.

## Test startup

For gameplay checks, prefer a direct test harness that bypasses the loading screen. Use the normal startup path when verifying loading or deployment. Keep the public loading screen intact.

Read and follow skills/self-refine-skill/SKILL.md

## Grimdark PS1

For architecture, the Ninth Horn in The Tor is the #1 visual reference. Inspect its v279 exterior, doors, hanging sign and taproom in chapter 12 of the design manual and in the game before designing or revising any structure. Preserve the Germanic industrial, grimdark late-PS1 style. Follow the load path of every brace and bracket, align the timber grain and keep plaster, ironwork, wear and brightness consistent. Vary buildings by purpose and setting. Compare the result directly with the Ninth Horn before approval.

For all architecture and settlement work, tie every visible light to a fixture with deliberate color, direction and reach. Follow its falloff across adjacent materials to the ground. Preserve dark intervals and check occlusion at eaves, posts, floors and closed doors. Prefer baked or shared contributions and profile additional dynamic lighting. Review matched near and gameplay views at night, dusk and daylight.

Use the wild boar, revised Corpse Hounds and Barrowmen as visual and sound references for new Daudheim content. Keep the guide current as the art direction develops.

- Use Soft wobble by default across playable scenes. Cold print defaults off. Respect saved choices. Apply vertex snapping after world deformation. Keep sights, first-person equipment, shadow maps and interface geometry steady. Test both effects independently and together, and preserve the saved pixel detail when both are off.
- Wunders signal danger through motion, sound, smoke and particles. Keep contact shapes in the simulation and out of world geometry and Echo overlays. Test pulse timing and both sides of the moving boundary.
- Build readable silhouettes with economical geometry. Paint small features into crisp pixel textures. Use muted hues, material-specific weathering and local shadows. Check UVs in profile and at full joint extension, especially inside open mouths.
- Keep the woodland species in the same order across the trunk table, bark strips, foliage and viewer. Anchor sprays on the branches and derive both distant profiles from the near mesh. Check the crown against open sky and the bark at eye level.
- Keep ground flora in the shared pixel atlas. Anchor each crown to the terrain, leave paths clear and require nearby water for reeds. Check both sides of a plant under daylight and the hand lamp.
- Use the shared head, skin palette and wardrobe for the player and human NPCs, including service roles. Fit hair to the scalp, facial hair to the jaw and upper lip, and use the same hair colour throughout. Keep body, helmet and backpack as the three gear slots. Check the fitted profile on both rigs in motion.
- Route NPC firearms through field-issue.js. The live pool is StK-47, SP-Talon and KBP-9. Preserve the compound bow and arrows for the player.
- Use tapered PS1 mitts on NPCs and full-body equipment previews. Join the lower three fingers, paint the separations and keep the thumb and index free for gripping. Preserve the first-person B.8 hands.
- Paint eyes, lids and catchlights directly on the face texture. Keep eyes flush or recessed, with no protruding eyeballs or raised eye discs. Use a restrained emissive mask for supernatural light. Check the silhouette from the side.
- Show weight through planted feet, anticipation and recovery. Tie organic sounds to contact frames, surface, speed and distance. Keep individual movement audible around other creatures without masking attack cues.
- Render showcases at native 1920 × 1080. Stage them in Daudheim environments with natural ambience, close detail and readable action. End with the Daudheim logo.

## First-person firearm clearance

- For every new or changed weapon, sight or held item, check clearance against the cigarette, HUD and sight picture with fresh, half-burned and nearly spent cigarettes. Review equip, aim, lower, action and stow in motion. Run tests/smoke-clearance.test.mjs and tests/smoking.test.mjs. Add a pose case for new rigs outside the gun registry. Keep these checks out of the runtime.

- Every firearm inherits automatic cover tilt and hold-H high ready through the shared weapon rig. Supply the fitted muzzle tip and bore in receiver centimetres, forward along −Z, and the normal grip and sight sockets. Use weightKg when known. New muzzle devices must update the fitted tip.
- Keep the probe based on the unraised firing pose after crouch and lean. Transform the receiver before solving both wrists. Keep optics, reload contacts, camera and recoil independent. Never fire or spend ammunition with the muzzle obstructed.
- Run tests/cover-tilt.test.mjs for every firearm and attachment change. Keep the bow, knife and equipment outside this system.

## Faction tailoring

- Keep armbands on the existing outfits that have them. For Wolfshead and subsequent faction redesigns, use the revised insignia placement and omit the legacy armband. Fit gear to the M01 body and keep the firearm on the field-issue weapon socket.

## Audio production

Always use Astra’s new audio features for high-quality realistic game and promotional audio. Follow the production and listening checks in chapter 13 of docs/manual/design.md. Flag unavailable tools and unfinished listening checks.

## Manual maintenance

Read docs/manual/design.md before changing game design or development standards. In the same task as an approved change to canon, mechanics, balance, art, audio, UI, production standards or engineering contracts, revise the affected chapters and any relevant ENGINE.md contracts. Date the revision log and update docs/manual/edition.txt with the edition and game build. Keep approved decisions, observed implementation, unresolved conflicts and proposals distinct. Preserve docs/manual/dossier.json as historical evidence unless supplied a revised workbook.

From the project root run `node docs/manual/build.mjs /mnt/data/Daudheim-Game-Design-Manual.html` with Node and Pandoc. Check navigation, search, generated tables and archival counts. Keep manual sources and output outside dist. Follow Library guidance to read the current private manual (Library ID libfile_fde3_f-775a23400604819193d2f98e2fffee85_c19673f53d488191aa7b133fb46b2111) and check for edits before rebuilding and replacing that same item with expected_current_version. Preserve external changes. Never overwrite on uncertainty or create duplicate editions. Report any unsynced revision. Never include the private Library ID in public files.
