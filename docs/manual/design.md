# The expedition
A Field Operative has two days of footage in a chest camera, a bed at the Eighth Horn and a reason to walk north. At Messel the recording is worth 900 Orum. The trip back through the stone can put the Operative anywhere in Daudheim. That asymmetry makes even a routine payday a decision about supplies, daylight and the return route.

## What the game promises
Daudheim is a single-player, first-person survival sandbox. The player chooses a livelihood in an unsettled realm. Jobs, a recording economy, field research, hunting, trade and a changing balance of power give a journey purpose. There is no mandatory search for a missing scientist. A quiet return with useful intelligence can be a successful expedition.

| Decision | Information the player needs | What should persist |
|---|---|---|
| Leave The Tor | Weather, daylight, ammunition, food, water, tape and destination | Equipment, outstanding work and time inside |
| Follow a road or cut across | Patrols, hostile posts, shelter, sightlines and likely encounters | Crew losses, supply movements and discoveries |
| Stay to investigate | Sound, a physical tell, hazard timing and an escape route | Evidence, injury, expenditure and salvage |
| Recover Mimir research | Which readings survived, where to hand them in and the offered Orum | One survey cartridge, its current holder and one payment |
| Bank a tape or keep recording | Current value, legal status and the cost of returning from a random landing | One transaction, one replacement tape and the same elapsed-time ledger |

## Three scales of play
**Seconds.** Hear a can rattle, find cover, check muzzle clearance and decide whether to fight. The posture, sound and result must agree.

**An outing.** Pick a route with a fallback, spend supplies, bring something back and decide what to leave in storage. Make shelter, weight and local demand affect that choice.

**A residency.** Patrols change hands at camps, supply runs succeed or fail, and registration eventually expires. An established character must remain playable after the legal transition.

## Test a proposed feature
Ask what the player can perceive, which decision changes, what it costs, who remembers it and how the outcome survives a reload. For example, a Trossman losing a pack should affect a delivery. A second hunger gauge with no distinct decision adds another obligation. Keep alternate engines, multiplayer and speculative modes outside the current baseline.

> Edition 46 covers the v212 A-Life changes, field incidents and Mule Drops. Edition 45 covers the Muninn FT-12, its two-handed draw and German radio traffic in v211. Edition 44 covers the four field meals in v210. Edition 43 covers the refillable field canteen in v209. Edition 42 covers the field clock, live location and local air temperature in v208. Edition 41 covers the field tablet, outlaw contracts and convoy robberies in v207. Edition 40 covers the A7 field injector in v206. Edition 39 covers the compact PDA feed in v205. Edition 38 covers survival and the field HUD in v204. Edition 37 covers the Muspelheim score in v203. Edition 36 covers first-person play and controls in v202. Edition 35 covers the Niflheim Vale score in v201. Edition 34 covers field prompts, hand visibility and outfit loading in v200. Edition 33 covers the ten-slot hotbar, conflict warnings and northern weather in v199. Edition 32 covers Mimir fieldwork, recovery and keyboard settings in v198. Edition 31 records the former field camera in v197. Edition 30 updates the Niflmist headwind penalty in v196. Edition 29 covers the v195 field camera controls. Edition 28 documents the v194 patrol shelters. Edition 27 documents the v193 field sites. Edition 26 records the v192 ruins at the Orchard Weir and Unterbrand. Edition 25 documents the v191 map and settlement register. Edition 24 remains the reference for v190. “Open” marks an unsettled question. Historical source records retain their original date and status.

# Messel and the realm
**Approved setting · 2047.** Altland administers entry through the Messel Obelisk. The government funds investigation, controlled settlement and resource work. Private and company-sponsored applicants can purchase Entry Permits. The permit price, screening process and precise residency rights remain open.

## Sequence of discovery
1. Strange, otherworldly remains emerge during excavation at Messel Pit. In public-facing introductions, leave the individual specimens for players to discover in the field archive.
2. The drill passes through shale and volcanic material before striking an unbroken stone surface at 229 metres. Three weeks of work expose a 51-metre monument.
3. Dr. Karl Kessler is among the first geologists to cross. His return brings observations of dangerous fauna, unfamiliar physical effects and abnormal weather.
4. With Altland funding, Kessler establishes the Mimir Institute. Researchers inherit a measurement problem. They can report a repeatable effect without knowing why the realm exists.
5. The player enters the story as a newly hired Field Operative returning from two days outside The Tor. The first recording establishes prior work without forcing a two-day opening sequence.

## Passage and jurisdiction
Walk into the stone. Keep the approach, threshold and arrival legible from both sides. The Daudheim crossing north of The Tor leads to Messel Pit. Passage from Messel has a variable landing in Daudheim. Companions need not arrive together. Avoid promising that an outbound group stays intact.

| Place | Player purpose | Continuity rule |
|---|---|---|
| Messel Pit | Controlled access, archive and Field Cam Intake | Altland time pauses the player’s Daudheim clock. It does not clear accrued time. |
| The Tor | Resupply, social contact, lodging and routes outward | The Ward and defended perimeter have distinct functions. Keep the approach to the stone traversable. |
| Eighth Horn | Emil’s bar, returning crews, starting point and courtyard | Keep the test chest and gazebo schedule here. |
| Feast Hall | Metzger’s business, provisions and communal activity | Separate building with its own signs, doors and interior. |
| The field | Crossings, research, traffic, threats and salvage | Keep a plausible way back from each landing. |

## Eight full days
One hour lasts 120 real seconds at ordinary pace. One day takes 48 minutes. Eight days are 192 in-game hours or 6 hours 24 minutes without time skips. The opening tape’s two days of backstory do not set the runtime deadline. Count elapsed time inside, including bed rest. Exclude menus, loading and Messel. Midnight alone cannot trigger the change.

Warnings occur with 24, 6 and 1 hour remaining. At the deadline Altland declares the Operative legally dead, seizes Earth-side assets and ends registration. The player becomes Draugr. Passage remains possible. Intake pays 60% of eligible face value, rounded down with a minimum of one on a positive amount. A 100-Orum claim becomes 60. Preserve the change through sleep, travel and save restoration.

**Authority** · registry.js, sector.js, threshold.js, briefing.js and the 2047 dossier. The calendar and archive still require a continuity pass. See Decision register.

# Survival and progression
## Needs are route costs
Food, water and rest decline over time. Sprinting accelerates all three. Crossing below 20 gives a specific warning. Low water and sleep increase sprint costs. Low sleep and food reduce recovery. At zero hunger or thirst the player loses three health about every five seconds. Starvation and dehydration share the same attrition timer.

| Recovery | Conditions | Result |
|---|---|---|
| Fire | Injured, grounded and crouched beside heat, calm and nearly stationary | One HP every half second while eligible. Combat or an incompatible action interrupts it. |
| Trauma kit | Injured and carrying a kit | One kit restores up to 45 HP, subject to the current maximum. Cold can still limit recovery. |
| Bed | Choose 1, 4, 8 or 12 hours | Shorten to the last safe whole hour before hunger or thirst would hit zero. Recalculate the weather, stamina and legal timer. |
| Before sleep | Check the projected food and water cost | At base rates eight hours cost 13.6 food and 19.2 water, restoring up to 96 rest. |

**Worked example.** With 17 water and no Fieldcraft, an eight-hour request can safely grant seven hours. At 2.4 water per hour that leaves 0.2. Preview and settlement must use the same calculation. A sleep crossing the legal deadline still changes status.

## Heat and cold
One meter records exposure, with cold to the left and heat to the right. A player who leaves the snow for a hot area must first warm through neutral. The two penalties cannot accumulate independently.

| Exposure | As the meter fills | After 45 uninterrupted seconds at maximum |
|---|---|---|
| Heat | Water use rises to twice its usual rate. Movement slows by up to 25%. | Heat exhaustion doubles the rate at which rest drains. |
| Cold | Food use rises to twice its usual rate. Maximum health falls by up to 33%, rounded to whole HP. | Frostbite takes one HP every five seconds, starting five seconds after onset. |

Drinking filtered water removes up to 12 points of heat on the 100-point scale. A ration, stew, barley porridge or smoked boar removes up to 12 points of cold. Either can help at full thirst or hunger. A short dip below maximum resets the warning timer. Once frostbite or heat exhaustion sets in, bring exposure below 75% on that side to recover.

A fire warms a fully chilled player in 25 seconds and dries soaked clothes in 30 seconds if they stay out of water. The separate crouch and safety requirements still apply to healing. Full shelter brings either extreme back to neutral in 45 seconds. Warming releases only the health held back by the cold limit. Wounds and frostbite damage remain. A completed stay in a bed clears exposure and wetness.

## Skills
A level grants two points. A rank costs one point and each skill caps at 20. The first level threshold is 300 XP. Keep the displayed bonus, simulation and saved rank in agreement.

{{skills}}

## Carry and equipment
Body, head and backpack define the wearable silhouette. Two long-gun slots, a sidearm and a melee slot govern carried weapons. Keep a weapon’s serial, magazine, condition and attachments together through equip, storage, sale, death and recovery. Preserve explicit zero ammunition. An empty gun is different from an uninitialized save field.

Food, water, ammunition and parts are resources with consequences. Quote quantity, cost and outcome before commitment. A unique item cannot exist in the player’s hands and a locker at the same time. Preserve the distinction between loose rounds and loaded ammunition. Check both full and nearly full packs.

The ten hotbar slots are shortcuts to carried items. Any position can hold a gun, knife, field tool, injector, food or drink. Drawing a packed weapon equips its actual instance. Reassigning an item already on the bar swaps positions. A depleted stack keeps its position and becomes usable again on restock. Drawing a provision shows it in the first-person hands. Only using it spends a unit.

**A7 field injector.** Select the trauma kit on the hotbar to hold it ready. Left-click or press J to use it. Quick first aid (G by default) starts treatment directly from the pack. Both routes take 1.48 seconds. About 0.95 seconds into the action, the player spends one kit and recovers health. Using a held kit readies the next one if supplies remain.

## Field meals · v210

Draw a meal from the hotbar to hold it. Use the held meal or choose **Eat** in the pack. Each action spends one portion at 78% of the animation. An interruption before that point leaves the stack intact. After eating from the hotbar, the next serving comes to hand if one remains.

| Meal | Time | Food restored | Other benefits |
|---|---:|---:|---|
| Field ration | 3.5 s | 41 | — |
| Smoked boar | 3.5 s | 61 | 5 health |
| Hunter’s stew | 4.1 s | 54 | 18 hydration and 8 health |
| Barley porridge | 4.1 s | 36 | 12 hydration |

All four relieve up to 12 points of cold. These values and the time spent eating carry over from the previous build.

## Field canteen · v209
The 0.75 L Dornwald holds two drinks. It starts full in hotbar slot **6**. The empty canteen stays in the pack, keeps its shortcut and can still be drawn. If the player drinks the last portion while holding it, it returns to the ready position.

**Drink.** Use the held canteen or choose Drink in inventory. The two swallows together spend one portion, restore up to 48 hydration and remove up to 12 points of heat. A hot player can drink at full hydration. Drinking and refilling in the field each take 3.15 seconds. The amount changes once at 78% of the action, about 2.46 seconds in.

**Refill.** Face a reachable outlet or stand at the water’s edge and use **Interact** (F by default) when the prompt appears. The canteen can stay packed. With an empty canteen in hand, the usual drink control also starts a refill. Stay within reach until the transfer. Moving away, jumping or losing the clear path to the original point before then interrupts the fill. A half-full canteen takes one portion and an empty one takes two. Filling at a source is free and leaves hydration unchanged.

**Buy or recover water.** A trader offering **Canteen refill** charges for one drink at a time. The base price is 24 Orum before local pricing and barter. A full canteen takes no more from a trader or a source. Filtered water recovered from loot, relief supplies and older saves can exceed capacity. These extra portions replenish the canteen as the player drinks. Previously stored water can be collected. The player cannot sell, drop, stash or deposit the canteen or its water.

**Authority** · thermal.js, field-shade.js, movement.js, gear.js, hotbar.js, hotkeys.js, fieldkit.js, orders.js, game.js, vault.js, rig.js and field-issue.js.

# Work, Orum and recordings
Orum is the unit of account. Use the circular lightning mark and an unambiguous amount. An offer, the wallet and the ledger must agree after a transaction. Reputation, shortages and Barter can affect an offer. Keep a record of the reason for a payment.

## The recorder
The F–42 is part of the Field Operative’s chest rig. Present one lens, the indicator and a legible running total. A count on the HUD is pending value. Credit changes hands at intake.

1. Bring the personal opening tape to Marta Dietz at the Field Cam Intake trailer. Its base offer is 900 Orum.
2. A personal turn-in issues a fresh roll. Record eligible events only while active in Daudheim and outside blocked states. A sale of recovered footage alone leaves the equipped roll intact.
3. Recover separate damaged tapes from casualties. Resolve the contents once, carry the item between owners and retain its price. The damaged quote is 26% of catalogue value, rounded to the nearest Orum before the registration adjustment.
4. Re-read holdings at confirmation. Reject stale roll IDs, prevent duplicate redemption and show the resulting ledger entry. Check individual sales and a combined sale.

## Recorder schedule
These are base values in Orum. A dash means no additional cap or cooldown in the rate table. Eligibility, observation and event identity still apply. Ordinary location discovery has no row. Do not pay repeatedly for keeping one sighting in frame.

{{rates}}

A probe, an artifact recovery and a first Niflmist observation yield 9 + 24 + 15 = 48 Orum on an eligible roll. For Draugr, that single roll returns 28. Do the rounding at the payable item, not separately for each recorded event.

## Mimir survey cartridges

**Approved interaction.** Search a dead Mimir scientist for the expedition’s survey data. The player can return it to a staffed laboratory or hand it to a search party met on the road. Neither requires a prior job.

**Recovery in v198.** The researchers share one sealed solid-state cartridge per trip. A scientist killed before the first reading has no data to recover. Once the team has a reading, the first researcher to fall leaves the cartridge on their body. A search party can recover it before the player arrives.

Use **Interact** (F by default) to search the remains and look for the orange grip. The inventory shows the site, number of readings and reward. Store the cartridge in the footlocker or carry it to a contact.

At Mimir Station, Mimir Polar Station or Mimir Thermal Station, speak to the exchange staff. On the road, look for the **Mimir search party** role and wait for fighting to stop. Check the site, home lab and offer in conversation and choose **Hand over survey cartridge**. The cartridge stays off the ordinary sale list.

Both routes pay 40 Orum per useful reading, up to 120 for a set of three. The player keeps the full amount. A search party that takes the cartridge still has to get it home. If the pair dies and the player recovers the same cartridge, the offer reads **Reward paid**. The lab will still take it.

Keep the survey record separate from F–42 footage. A scientist’s readings have no place in Marta’s tape exchange. Handing them in must leave the Operative’s current roll, damaged tapes and numbered Field Tapes intact.

## Outlaw contracts · v207

Open **Contracts** on the Muninn. The board starts empty. A Rogue, Black Toll raider or member of Wolfshead earns a bounty by killing a Field Operative, a Trossman or a Mimir scientist, or by taking goods from a living Trossman convoy. Fixed shopkeepers do not take part in road combat. A threat or an empty search earns nothing.

Each case belongs to one person. Check their name, crew, faction insignia and case number. The most recent three reports identify victims and the places and times of the incidents. A robbery report lists the goods taken. **Track on map** sets a bearing to the last report. The outlaw may have moved. When you get close enough to identify someone, compare the number on the contact with the number on the contract.

Each bounty starts with 100 Orum. Each qualifying death adds 150. A completed robbery adds 75. An outlaw who also takes possessions from a fallen victim adds 75 for that search, regardless of how many items change hands. A first killing therefore pays 250 Orum and a first robbery pays 175. The board lists the highest offers first.

Kill the named outlaw to receive the current offer directly in the wallet. No advance acceptance is required. A hunt for Metzger or a trader’s job can continue at the same time. A target killed by someone else, lost with a patrol or replaced at a post carries no reward for the player. Keep the five latest closed cases for reference. A replacement never inherits the previous occupant’s bounty.

## Other work
Keep paid work local to a credible contact. State what is needed, where the player can reasonably look and what evidence counts. Sealed parcels, hunting and scavenging should compete for time and space. Keep an ordinary job cassette distinct from the numbered Field Tapes.

The evidence trails in recordings.js each accept four records in any order. A player can encounter the last physical site first. Reward completion once. Treat the records as testimony and material evidence, with gaps that can survive completion.

{{trails}}

**Economy exception.** The 50,000-Orum chest in the Eighth Horn is a testing aid. One opening grants one award. Exclude it from progression measurements. Its continued availability in a public build is a release decision.

# Factions and social rules
Treat a faction as an organization with supplies, obligations and internal disagreements. The practical question at a checkpoint is who can authorize passage, what the sentry knows and what happens if the sentry is wrong.

| Group | Material interest and conduct | Visual or narrative constraint |
|---|---|---|
| Field Operatives | Registered exploration, recordings, patrols and route security | Institutional kit, shared M01 fit and single-lens chest recorder on duty |
| Draugr | Housing, income and a future after legal death | A legal and social status. Residents can be allies. Never infer hostility from the name. |
| Mimir Institute | Repeatable observations, survey work and samples | Equipment should communicate the job. Give researchers specific limits to their knowledge. |
| Trossmen | Freight, resupply, road intelligence and trade | Masks, load-bearing kit and a readable distinction between guards and carriers |
| The Remnant | Independent homes, shared work and the ecology supporting settlement | A dispute about land, risk and resources. Give residents practical reasons to disagree. |
| Rogues | Raids on travellers, cargo and competitors | Split-coin insignia. Risk and likely return influence aggression. |
| Black Toll | Control of passage and contested freight | Collection and coercion distinguish them from ordinary scavengers. |
| Wolfshead | Outlaws who bought passage to escape Earth-side warrants | White wolf imagery and revised insignia placement. Avoid legacy armbands on new cuts. |
| Sun Choir | Armed shrine protection and reverence for the eclipsed sun | Current public name. Obelisk worship is a direction for further writing. A new name and exact doctrine remain open. |

## Relations and identity
The public roster and internal identifiers serve different jobs. Preserve stable saves. Resolve Merc as Field Operatives, Seeker as Trossmen and Scientist as Mimir Institute for display. The Remnant are independent settlers. Use Wolfshead rather than the retired Pale Hounds label. Do not rename every hound enemy after a human faction.

Friendly teams coexist. Rival groups can enter a timed truce against a common threat. A casualty can change the agreement. Check the current relation before an engagement or takeover. A vacant post still belongs to its owner. A tolerated group crossing the boundary cannot capture it during the ceasefire.

**Writing test.** For a dispute over a failed delivery, give the porter a load manifest, the sentry a remembered departure time and the buyer an empty shelf. Each has different evidence. Let the player work out whether the loss was theft, delay or an attack.

# A-Life, roads and territorial control
## One record across distance
Persistent people own injuries, ammunition, equipment and memory. A rendered actor is a temporary representation. Nearby play shows the encounter. Distant updates continue the same route and expenditure. A squad returning to view must retain losses, cargo and current orders. Cosmetic pooling must never reroll a loadout.

JavaScript holds the clock, random sequence, roster order, memory and decisions about the world. C++ compiled to WebAssembly accelerates bounded queries and scoring. The JavaScript fallback must produce equivalent outcomes. Keep pathfinding, worker scheduling and visible pose choices separate from ownership of simulation state.

## Patrol contact and evidence · v212

The expedition keeps individual road, hideout and sentry records across distance. A wounded guard keeps the wound, magazine and possessions when the player leaves. A relief shift after a death receives its own identity. Sleep advances the field before the game restores nearby actors.

Beyond the live perimeter, a firing crew checks the terrain and solid cover between positions. Intervening ground can stop a burst altogether. Partial exposure reduces hit probability. Distant exchanges still use timed bursts and probability. Close combat uses the live actors, weapon poses and traces. The field advances during play and sleep. Closing the game stops the clock.

Patrol warnings now follow contact with a travelling crew. The old timed ambush beside the player is retired. The Tor still has scheduled night attacks on its perimeter. A red flare is a supply event and can go unanswered.

## Mule Drops · v212

Rogues, Black Toll and Wolfshead can investigate an active drop. Eligible patrols leave their road and a staffed outlaw post can send one runner while a partner stays behind. Crews within 138 m can hear the approach. Beyond that, the flare needs a clear line of sight out to 205 m. Up to three parties can divert. Fighting, travel time, impassable banks and the remaining lifetime of the signal matter.

A survivor must be within 3.5 m to recover the load. The first 16 seconds allow an approach. Recovery takes ten uninterrupted seconds. A player within eight metres, an opponent within thirteen metres or fighting can stop it. Emptying the crate sends the searchers back. Killing the carrier gives access to the cargo the runner actually took, including a partially looted shipment.

## Mimir expeditions

**Approved routine.** One or two researchers ordinarily travel with two Field Operatives. They leave a laboratory to study a particular Wunder or unusual site, return to the same lab and rest before setting out again. If the crew is overdue, the lab sends Field Operatives to look for survivors and recover the survey.

**Routes in v198.** Each lab runs one expedition at a time and cycles through its own list of destinations. The two Nadel sites are distinct. One guard leads and the other follows the researchers.

| Home lab | Researchers | Unusual sites | Wunders |
|---|---|---|---|
| Mimir Station | 2 | The Buried Giant, The Breathing Hall | Nadel, Kiln |
| Mimir Polar Station | 1 | The Frozen Host | Nadel, Krank |
| Mimir Thermal Station | 2 | The Burn Scar | Wirbel, Galdr |

A complete survey takes three 15-second readings. Fighting interrupts the work. An imminent emission or the loss of a scientist carrying the cartridge cuts the trip short. The returning party rests for two in-game hours at the lab. At ordinary pace this gives the player four minutes to catch them there.

**Overdue crews.** Each laboratory keeps two other Field Operatives available for searches. One in-game hour after a missed return, the lab can send this pair along the survey route. A late crew may already be coming home. Researchers who lost both guards wait for help and attempt the return alone if nobody reaches them.

The searchers check the route for the missing survey’s cartridge. On meeting survivors, one Operative checks on them for eight seconds while the other stands watch. The pair can bring back people, the cartridge, both or neither. After returning, the searchers rest for one in-game hour.

**Field example.** A player finds a dead researcher with two readings and meets the search pair on the road. The pair pays 80 Orum. One of the guards is still missing, so the search continues.

## Freight
Trossmen run regular supply traffic between major destinations and eligible captured camps. Shortages influence cargo and destination. A four-person convoy has two guards and two carriers. Losing a carrier removes the actual load. Personal provisions and treatment do not spend freight. The convoy can replenish a missing member out of view at a road stop.

An outlaw considers the return, remaining ammunition, relative strength, support and likely interception point. Carriers count less than escorts. A dry or dead combatant supplies no effective firepower. Follow the road to intercept. Let the convoy avoid credible threats. A two-person Trossman camp patrol does not become a four-person trade convoy.

## Roadside holdups · v207

A convoy facing an armed interception can stand and fight, run for the next stop or halt under threat. The decision depends on ammunition, supporting crews, escort strength, the approach and the escort’s nerve. Watch for a raised weapon and a stopped column. Nearby travellers receive the crew names, bearing and distance. The player can disrupt the handover by engaging the raiders. An interrupted demand leaves the freight with its carriers.

Allow at least nine seconds from the demand and three consecutive seconds within reach. Nearby actors must get within 2.2 metres with a clear path and sightline. Both people must still be alive when the goods change hands. The convoy then moves on with a smaller load. A successful robber takes one supply item or up to five cartridges from that shipment. Search the robber for **Stolen freight**. The item details name the convoy. Once collected, the goods join the ordinary stack in the backpack. The depot cannot deliver or sell that same share again.

These interactions concern NPC trade convoys. They introduce no automatic loss from the player’s pack. A nearby fight, an approaching emission or the loss of a carrier can end the attempt before a transfer. A demand ends after 36 seconds if the robber cannot reach the carrier.

## Freight across the Ouroboros
The v191 network has 71 links and two exits at each of 99 capturable camps. A crew heading to Brunnenwerk from Lindenmarkt takes the long way round to Brunnen Bridge. The straight line between the two counters crosses open water. Trace the actual load from departure to receipt before judging how often the eastern post can replenish its stock.

On a return from v190, keep a moving squad on the same leg at the same fraction of the journey. A crew waiting at its destination has already arrived. A squad holding a camp keeps its losses, its supplies and its remaining watch, then leaves by the revised exit. Check both directions and a reload during the wait.

## Capture sequence
| Condition | Simulation | Player evidence |
|---|---|---|
| Approach | Sample the 10 m control radius. Test the wire and faction relationship separately. | Food tins on a wire rattle at contact. No motion sensor. |
| Contested | Rival occupants suspend progress. Truces protect ownership. | Show contested status and existing owner. |
| Capture | An eligible uncontested team takes 12 seconds from zero. Abandoned progress decays over eight seconds from full. | Indicate progress, then change the physical banner and HUD to the same faction. |
| Secure | Advance the hold counter during eligible time. A personal wait applies only to a player-assisted Operative capture. | Show hold and reinforcement progress separately. |
| Dispatch | At 120 seconds held, or 60 seconds of eligible player presence, issue one two-person squad for that capture. | Two Operatives for the player route. The squad leaves through a valid exit into ordinary A-Life. |

Leaving the camp resets the personal waiting counter. The ordinary hold path remains available. A contested interval stalls advancement. A saved dispatch flag prevents a second pair spawning on reload. Allow occupied troops to sit, drink or smoke during rest. Attach props to their owners and clear them on departure or interruption.

**After a capture.** The tent stays with the post. Its repairs and fittings reflect the faction recorded in the original survey. Read the current owner from the banner and HUD. Check which crew is present and whether a truce applies.

**Audit route.** Contest a capture, leave mid-wait, return, save before dispatch and reload after it. Repeat during a truce and once outside render range. Compare owner, flag, headcount and ammunition. Kill a porter, stream out, then confirm the destination receives only surviving freight.

**Authority** · camp-control.js, camp-sites.js, field-command.js, convoy-risk.js, provisions.js, field-issue.js, life-native.js and engine/life.cpp.

# Places, doors and civilian life
## A working settlement
The Tor needs legible routes to its gates, Ward, Obelisk, supplies, lodging, Eighth Horn and Feast Hall. Keep walkable thresholds and sightlines clear. Use wear at a handle, a sign with a specific business purpose or a picture someone would plausibly own. Repeated emblems weaken the distinction between places.

Physical doors connect interior cells to the surrounding settlement. A closed room may save rendering work while its population continues to exist. Check the door from each side while an NPC approaches, while it reverses and after a save. The audible motion, visible opening and collision must agree. Do not strand a resident behind a hidden room.

## Eighth Horn courtyard
- Choose three patrons from the shared pool. Vary face, hair and identity within the group and avoid repeating the preceding names. Use the standard walk after a grounded sit-to-stand transfer.
- After four in-game hours, stagger departures. Stand, clear the bench and travel through the Messel Obelisk. Clear cup and table ownership with the action. The dark wood under the gazebo should match its structure.
- Reserve the next four-hour window for absence. At the next eligible arrival, test the South Gate for the entire incoming party. Every spawn point must be at least 27 m away, clear of bodies and obstacles and outside the visible view. Respect the gate relay.
- If watched, defer the group. A delayed party receives its full stay. Save the identity, phase and progress. After a large sleep skip, resolve the schedule without playing every missed transition.

## The Tor and Dornwald
Preserve The Tor, its residents, the Eighth Horn, the Messel Obelisk and the roads and woods at both gates. In the recovered draft the hill east of the north stair rose when the old river moved. The v191 terrain keeps the cut of the old banks around Wayside Bell. The hollow stays dry. The burnt pickup still stands off the south road.

Keep the enlarged belt of mixed woodland inside the Ouroboros. Its centreline control polygon encloses about 0.857 km² including The Tor. Seven timber bridges cross the loop and thirteen more cross its tributaries. At Brunnenwerk keep the intake submerged below the timber walk. Reeds root in the shallows alongside it. Test the route from the water to the counter and to dry shelter.

## Regional field sites
On the ground, a change of district should be visible before a name appears on the Muninn. The following sequences run from the woodland outwards. Check the intervening country on a diagonal as well as along each main road.

| Direction | Districts in order | Field evidence to inspect |
|---|---|---|
| North · Reifmarke | Frostwood, Frozen Mire, White Barrens, Glacial Moraine, Niflheim Vale | Compare the ice rig at Mimir Polar Station with deserted Station Six. Follow the dark peat to the ice. Look down through the moving powder at the Frozen Host. Leave its origin open. |
| East · Jötunmarke | Birch Rise, Hrafnheath, Stonefall, Grey Fells, Giant’s Foot | At Spur Camp use the winch and the line of cairns to judge the scale of the erratics. Check the distant giant from the east-facing Grey Fells view. Keep the nearer forms ambiguous. |
| South · Aschenmarke | Ashwood, The Burn Scar, Cinder Flats, Sulfur Fields, Volcanic Foothills | Retain the radial blowdown. Root plates face Muspelheim and fallen trunks point away. Standing timber thins towards the peak. Check the dry washes, the ash line on Unterbrand and the core rig at Mimir Thermal Station. |
| West · Eichenmarke | Hirschhain, Erlenbruch, The Drowned Acres, Goldweide, Neunfälle | Read the old water level from the flooded houses beside the Orchard Weir. Check the aqueduct against the basin and the orchard rows against the irrigation works at Idunn’s Garden. |

At Mimir Thermal Station the well feeds a pair of pressure vessels through an overhead pipe. The raised bend allows for expansion. At the polar lab, ice hangs from the eaves and collects around the sampling equipment. Leave a route between the trade counter, scales, supplies and common fire. Both staffed Mimir labs need a clear approach from the south. Check the reach of each field note and the route out carrying salvage.

## Field crews and working yards
At Hirschpfad, a hunter can see where a hide is stretched and where the Trossmen weigh goods. At Steinlager, split cores lie in rows beneath an inspection lamp. Keep a clear path from the road to the trader and from either side of the fire to the locker, desk and shelter. The work should be visible on that walk.

The v193 pass covers 18 regional trader camps and two on the woodland approaches, Eisenwall and Moosgrund. The two staffed Mimir stations count among the 18. At the polar station look for the survey cord on the sledge, the graduated stakes and the roof dish. At the thermal station keep the drinking water apart from the well equipment.

**Water stops · v209.** At Farnberg, Aschenpass and Mimir Thermal Station, follow the hose on the water cart to its tap. At marsh posts with a rain collector, approach the open barrel beneath the gutter. Elsewhere, try a low bank or the shallows of a river or pool. A bridge deck, ice, a dry bed and water too deep to stand in provide no refill. Other nearby interactions take priority. Field refills are unavailable in Messel.

| Yard | Follow the work | Preserve access to |
|---|---|---|
| Brunnenwerk | Trace the line from the raised tank to the pump house. | The timber walk, valve and jetty |
| Idunn’s Garden | Look under the hood of the fruit press for the screw and the tub beneath the spout. | The road east of the press and the orchard rows |
| Heimdall Relay | Follow the paired aerials to the receiver and find the handset at the counter. | The field record and the entrance under the broken edge of the rime |
| Dornental Yard | Trace the saw duct up to the cyclone and look for the removable chip box below. | The freight lane and the counter beneath the timber samples |
| Steinbruch | Check the wedges in the split block and the slack in the lifting sling. | The working side of the derrick and the trade counter |

## Abandoned equipment
Station Six has a dark lab, a broken aerial and a snow stake with two splices. Check the punched figures close up. At Spur Camp the cable remains wound on the drum. Follow the loose end across the dirt and check the empty brake mounting. Keep the evidence consistent with the two field records. Leave the fate of the crews open.

## Ruins and occupied posts
At a regional ruin, read the older building and the present camp separately. A broken reflector can survive high above a newly pitched tent. Keep the central yard open so a visitor can reach the equipment and leave carrying salvage.

The 89 regional post sites include 74 capturable camps and 15 shrines. A raised toll arm, an opened freight case or a sighting scope belongs to the fixed structure. Read current control from the crew and banner. At a shrine the suspended disc must be visible from the approach. Check head clearance beneath the lower rim.

## Patrol shelters
Each of the 99 capturable posts has a duty tent. This includes 25 in the central woodland. At 23 posts a second shelter faces back across the fire. Keep the bedrolls and the lamp visible from its open doorway. The crew size and the player’s rest options stay the same.

At a Black Toll stores tent, follow the folding scale arm out from the corner post to the empty hook. A receipt rack hangs beside the door. At a ledger tent a lever press occupies that spot. The smaller rack at the bunks has two rows. Keep a clear aisle between the bedrolls. The Sun Choir shrines retain their separate layout.

The original Wolfshead posts account for 33 of the 34 chargers. The remaining charger belongs to a Rogues post. After a capture, the charger stays in place with the tent.

## The Orchard Weir and Unterbrand
**The Orchard Weir.** From the south bank, use the arches of the aqueduct to judge how little of the five houses remains above water. A broken gable gives the height of a roof. Follow the ridge as it dips below the surface, then look through the arches for the second line of roofs mentioned in the field record. Keep the aqueduct and its water marks intact.

**Unterbrand.** The drill crew’s equipment occupies the clearing. Around it, broken wall ends, collapsed roofs and the stump of a chimney trace the edges of the buried buildings. Keep the route to the rig and the record clear. The depth of the market square comes from the drill log. Leave the square buried.

## Settlement register
This table gives the v191 service and safe-site roster from sector.js. Coordinates are in metres. East is positive X and north is negative Z. The dossier atlas also covers landmarks and altered regions. Capturable posts are a separate list.

{{places}}

**Regression set** · horn-cycle, horn-table, guest-gait, eighth-horn-seats, hall-doors, orum-chest and can-alarms.

# Sky, weather and Wunders
## Weather must change a decision
The perpetual eclipse sets the daylight silhouette. Keep a readable daily light cycle, a moonless night, stars, restrained aurora and rare shooting stars. Niflheim’s ice wall marks north. The petrified giant lies on the eastern horizon, with his head to the left when facing east. The gap between the beard and chest frames the early eclipse. Muspelheim’s volcano sits due south across the valley. Keep the crater visible between the nearer peaks. Its eruption, reflection and delayed boom share the same bearing. Vanaheim lies due west. Seen from the Tor, the afternoon eclipse crosses open sky to the left of the cliff city before passing behind its spires. Keep the cause of the eclipse open. Characters can measure light or discuss a poor harvest without proving a cosmology.

| Condition at full intensity | Field consequence | Presentation and check |
|---|---|---|
| Clear, broken cloud or low overcast | Changing visibility and contrast | Preserve depth through layered values. Terrain, sky and weapon lighting must agree. |
| Valley fog | Shorter visual reach | Test sighting distance, silhouettes and headlights without exposing distant spawns. |
| Ashfall | Stamina recovery −15% | Ash falls as it blows north from the volcano. Loose ash lifts from surfaces in the same direction. Keep equipment residue restrained. |
| Rainfall | Movement −5% | Wet ground, drips and directional sound. Shelter stops fresh exposure. |
| Niflmist | Stealth +5%. Movement −20% against the wind (north), −5% crosswind, 0% downwind (south) | Cold ground mist and chaff travel south with slight eastward drift. Use displacement, not look direction. |
| Blodrain | Sprint +5% and melee damage +15% | Blood-coloured sheen, runoff and residue. Follow with a heavy storm that washes the stain away. |
| Thunderstorm | Poor visibility, wind and a late emission threat | Separate thunder, falling rain, cover and the actionable warning. |

Niflmist blends smoothly with weather intensity and travel direction. A stationary player has no movement penalty. Indoors, under effective overhead shelter and at Messel, remove the wind cost. No tailwind speed bonus. Walk backwards, strafe and turn the camera in place to catch a camera-relative implementation. The HUD should quote the modifier currently applied.

## Regional air
Niflmist is the prevailing weather in the northern biome. It builds gradually across the boundary. Rainfall, Blodrain and thunderstorms still pass through on the world forecast, then Niflmist returns. Travellers elsewhere can see windswept heath in the east, drifting cinders in the south and low mist or pollen over the western basin during the same forecast. Keep the emission warning audible near the vents. A shelter marker must lead to dry, unobstructed footing even if the protected perimeter overlaps a reservoir.

Niflmist extends well beyond Niflheim Vale. The Vale’s score follows the local boundary even when a storm displaces the mist. Check the crossing from Glacial Moraine in both directions.

In the south, Ashfall can blow north beyond the reach of the Muspelheim score. The music covers the Volcanic Foothills and the full rift, including its northern edge in the Sulfur Fields. Test both approaches in clear weather and during Ashfall.

## Exposure in the field
The upper-right weather panel estimates local outdoor air temperature from the surrounding terrain, the time of day and the strength of each weather front. The warmest part of a clear day falls around 2 PM. Air cools under rain and Niflmist and warms under Ashfall. Messel Pit uses a fixed 9°C for its rainy scene.

Read the Operative’s accumulated exposure on the lower-left gauge. A wet coat, a headwind, shade or a fire can change the rate of exposure without changing the local air reading. Switching units leaves these effects and all survival thresholds intact.

Cold increases toward the north and heat toward the south, following the terrain blend. Niflmist adds cold and Ashfall adds heat. Under a full matching front, an exposed, dry player at the regional extreme reaches maximum in two minutes from neutral. At The Tor the same front takes ten minutes. Moving directly against the wind increases the weather contribution by up to 15%. Turning in place has no effect.

Rain and wading wet clothing. Soaked clothing increases cold buildup by up to half. A roof prevents fresh rain from reaching the player. Open-air drying takes up to three minutes. Test immersion at the river edge, under a bridge and on its deck.

Shade halves heat gain. At torso height, check the line toward the eclipse for up to 32 metres against terrain, static structures and approximate leafy crowns. A bare trunk, fog or a lower graphics setting cannot grant shade. Moving cover and individual branches are outside this approximation. The same wall can protect a player in the morning and leave them exposed later in the day.

## Gjallarhorn and shelter
The warning window opens 55 seconds before the event. The last 16 seconds use a pulse interval of 3.9 seconds. Indoors, safe areas and qualifying campfires shelter the player. A roof that blocks Niflmist is not automatically a valid emission refuge. Check access to a suggested location against collision. Save the next pulse and recompute protection after restoration.

## Hazard language
A Wunder has an observable boundary, a damaging volume and a temporal pattern. Motion, smoke, sound and particles should teach the timing. Keep the invisible collision shape out of terrain decals and Echo overlays. The warning must lead expansion. Test a point in a concavity as well as one just outside the broad radius.

| Current name | Older field term | Current name | Older field term |
|---|---|---|---|
| Blitz | Arc bloom | Krank | Caustic bank |
| Kiln | Ember well or Fire gut | Wirbel | Gallows wind |
| Galdr | Gravity fault | Nadel | Needle storm |
| Webb | Wire ghost or Nattvev | Rekrut | Drumhead |

Keep the ordered eight-entry registry consistent across survey data, saves, model labels and sound. The old workbook counts a separate Kiln row. Treat that as historical taxonomy. Hazard movement, probe feedback, artifact retrieval and drone behaviour must share world positions and time. The Ward protects a settlement without explaining every phenomenon.

**Authority** · sector.js, movement.js, north-wind.js, wind-field.js, emission.js, wunder-names.js and tests/undr.test.mjs.

# Monsters and wildlife
## Travelling populations · v212

Corpse Hounds, boars, Sheer, Horned Brutes, Static Hounds and Barrowmen travel in the field. A pack keeps its original membership and individual losses while its hunting ground moves. Distant patrols can fire on these animals and lose people to them. The first-day clearance around The Tor remains in force. Marsh Pike, Fog Lurkers and the Swamp Behemoth retain their water, weather and territory rules.

## Encounter design
Give each threat a detectable approach, a commitment point and a recovery. The victim should be able to identify why an attack connected. Test humans as targets alongside the player. Off-screen actors should not be exempt from danger. Keep hostile encounters distinct from harmless wildlife and rare observed events.

| Subject | Read and motion | Art or sound check |
|---|---|---|
| Wild boar | Low shoulder mass, braced warning, accelerating charge and ram. At close range, coil, hook, lift and recover. | Chipped ivory, coarse coat, muzzle and socket shadows. Keep eyes flush. Sync hooves, breath and impact. |
| Corpse Hound | A pack can spread and flank. Preserve the readable change from stalking to pursuit. | Test each paw on dry soil and boards. Keep near footfalls distinct from the attack voice. |
| Barrowmen | Groups of two to four. Swordsmen close distance while spearmen threaten reach. Retire the axe silhouette. | Corroded steel, burial cloth and low voices. Read the wind-up even behind a second attacker. |
| Sheer | A shimmer among trees and a call can precede contact. Some code and viewer labels still say Hollow. | Preserve contrast against trunks and fog. Avoid a permanently luminous outline. |
| Horned Brute | Lowered antlers precede a charge. | Keep the silhouette different from a boar seen at a distance. |
| Static Hound and Fog Lurker | A lingering shock distinguishes the bite. A leap from mist distinguishes the lurker. | Show the origin of contact and an intelligible end to the effect. |
| Swamp Behemoth and Marsh Pike | Deep marsh and water-edge threats make a crossing choice consequential. | Check the waterline, surface feedback and the attack from above and below. |
| Crow and red deer | Alarm, flight and movement give information about nearby disturbance. | Avoid synchronized calls. Keep wildlife recognizable at distance. |

**Boundaries.** The Pendulum is retired. Do not restore it because a historical record mentions it. A proposed Shroud Eater, additional predators or a new aquatic population require separate approval. The dossier’s sightings are evidence about the setting, not a guaranteed spawn list.

## Damage, death and harvest
Use a physical collapse with ground contact. Keep death, dropped equipment, the searchable record and harvested state linked. A body that streams back in must retain what was taken. Check ragdolls on slopes, stairs, in water and against walls. Reuse the alert silhouette and material identities for the remains.

**Reference checks** · boar-model, boar-motion, boar-combat, stray-shape, stray-motion, paw-steps, barrows, ragdoll-audit and animal audio tests.

# Weapons, EFP stance and inertia
## Approved framing
EFP is the standing default for two-handed firearms. A carbine using pistol ammunition still belongs in the long-gun slot. Apply the preset once to the complete receiver and attached hands. Do not move the reticle separately to correct a weapon. In first person, keep camera zoom at one throughout the raise. A powered lens may sample a magnified scene inside its glass.

{{stance}}

The world camera’s default vertical FOV is 75° and the player may change it. Preserve that selection while aiming. Use camera space in centimetres, +X right, +Y up and negative Z forward. Rotation triples list X, Y and Z in radians with YXZ application order. At full aim the rear sight and front post must project to screen centre.

**Fitting procedure.** Measure the receiver-local sight height and rear Z. Put the root at X = 0, Y = −height and Z = −relief − rear Z, with zero rotation. A physical optic supplies its own relief. Measure a new front post and aperture together before adjusting a socket. Keep the cover probe, physical ejection and Model Viewer on the same projection.

## First-person controls
Move the mouse to turn. If the browser denies pointer lock, drag to look around or drag with the right mouse button held to aim. The arrow keys also control the view. Crouching lowers the eye. Lean to check a corner, keeping the muzzle clear before firing.

With a firearm or bow equipped, hold the right mouse button to aim. Use the wheel to adjust a powered optic. Draw the FM-500 from the hotbar before attacking with it. V is unassigned by default.

## Weapon inertia

**Balanced is the default.** Choose Light, Balanced or Heavy under Settings → General → Weapon inertia. The choice applies to the whole first-person rig and is saved in the browser independently of character saves. Light settles sooner and limits camera motion. Heavy retains the weight of the approved preview.

{{inertia}}

The multipliers are relative to Balanced. The hands and camera have separate travel limits. EFP still defines the resting pose for two-handed guns. The KBP-9, compound bow and FM-500 retain their grips. Equip a new weapon by fitting its sockets and specifying its mass. The same motion layer follows it.

When the Operative steps forward, the hands lag briefly. At a steady pace the weapon settles into a slightly lower carry. Braking carries it forward. A sudden reversal should flow through that same movement. Turning leaves the barrel just behind the eye. Match the smaller camera response to actual footfalls, crouch, takeoff, landing and lean. Pushing against a wall produces no extra step.

| During play | What to check |
|---|---|
| Sprint, brake and strafe back | Mass affects the speed of recovery. The wrists stay seated and the weapon settles without bouncing. |
| Draw, stow or switch | Let the wrist turn in as the weapon lowers. Clear the frame before changing equipment. The incoming muzzle trails the hand and settles by the end of the existing 230 ms switch. Reversing early brings the same weapon back up. |
| Walk on iron sights | Use the two-step Aim Walk Alt 3 curve. Slow the cycle to three-quarter speed when crouched and reduce its strength from 0.70 to 0.50. Let the shoulder absorb the strafe. Keep the post centred and check the rear notch and receiver for rocking or visible changes of scale. |
| Turn into aim | Free carry and camera motion fade between 2% and 92% of the raise. Allow a short movement along the sight line and a small roll around it. The front post and rear notch must stay centred at full aim. Glass optics retain their own eye relief. |
| Approach a door or raise the muzzle | Give the cover pose priority inside the 65 mm clearance margin. Blocked fire consumes no ammunition. |
| Change a magazine | Let the receiver respond to the outgoing magazine, insertion and return to carry. Walk and change direction during the exchange. Carry both hands and the magazine through the sway together. Ease abrupt changes in the receiver angle before solving the elbows. Keep the grip, magazine seat, charging handle and sound on the original clock. |
| Draw a bow or strike with a knife | Keep the authored hand contacts. Resume carry as the action ends. |

For the response factors and acceptance checks, see **Weapon inertia** in the engine reference. Keep the shot ray, recoil and collision probes independent of the visual camera movement.

## First-person recoil and recovery

The StK-47, SP-Talon and KBP-9 share one firing response. From the hip, the weapon moves back first. The muzzle rises as the hands arrest that movement. The wrists finish the turn, then ease the gun back into its carry. On a burst, each shot adds to the movement still visible from the last one. Weapon mass and the selected inertia preset govern the return.

While aiming, keep the front post and rear sight aligned through a shorter rise and recovery. The sights return together without dipping below their resting line. Lowering the gun during recovery must never turn a braced shot into a larger kick. The animation leaves camera recoil, accumulated aim climb, shot direction and rate of fire unchanged.

## Issued arms
{{guns}}

The table lists unmodified game values. Reload durations are seconds, with tactical first and empty second. Damage is an authored game parameter. The bow has a nock cycle and its own draw rig. Route NPC issue through field-issue.js. The StK is standard for Operatives with occasional Talon assignments. Spent ammunition belongs to the member record.

### StK-47
During the opening check at the Eighth Horn, bring the rifle about 2 cm closer as the shooter braces it. The support hand stays on the handle through the pull. On release, settle back into EFP without moving the camera or changing the field of view.

Retain the existing stamped silhouette, blackened metal, worn folds, subdued amber detail, low rail and recessed markings. Keep the hood incomplete and the tangent notch readable. The handle is on the left. Retain the familiar rock-and-lock motion. On empty, the support hand makes positive contact for the charge. Tactical exchanges end at the fore-end. Check the handle channel, ejection track and fingers frame by frame. Keep painted rivets and white grip striping out.

### SP-Talon
The integral suppressor, short ribbed fore-end, curved magazine, skeleton stock, hooded post and aperture establish the profile. Keep SP-TALON subdued and recessed. The forward charging control stays at rest while shooting. For an empty reload, draw and lock, clear the magazine, seat its replacement, slap the handle out of the notch, let the carrier return and recover the grip. A partial reload skips the lock and slap. Show the control and action as separate moving pieces.

### KBP-9
Blocky service slide, rear serrations, exposed port, squared guard, underbarrel module and restrained three-dot sights. Only KBP-9 and 9x19mm are etched on the slide. Keep the year off it. Maintain a two-handed grip and index the trigger finger when idle. Retain the spent magazine. Follow the grip angle down, stow below frame, present the new magazine and finish with a firm seat. On empty, the left hand approaches over the rear serrations with the thumb toward the player. Release the slide and rejoin the grip without raising the pistol into the centre.

## Muzzle flash and tracer travel

The flash starts at the end of the fitted barrel or suppressor. Keep the hot core narrow and let the edges break into short, uneven streaks. The SP-Talon gives a shorter, dimmer flash. After a shot leaves the muzzle, recoil moves the weapon independently of the tracer. Stop the streak at the first obstruction. In profile, check the instant of ignition, the round in flight and the next shot during recovery.

## NPC return fire

Patrols with a clear shot can pause an open flank to fire. Inside 18 metres, an ordinary rifle burst is three shots and an elite burst is four. At greater distances those counts fall to two and three. The pistol fires pairs. Cover, lost sight or an empty magazine can cut a burst short. A shooter needs reserve ammunition to resume after reloading.

A hit still produces a visible reaction. Over the next 0.85 seconds, further hits cannot keep resetting the firing delay. A reload runs for its full duration. Expect more sustained fire with unchanged accuracy and damage per shot.

## Fighting near cover
Check the receiver and fitted bore against geometry after crouch and lean. Hold the high ready key (H by default). A blocked muzzle cannot fire or spend ammunition. Keep shot direction independent of incidental side movement at a door. Test a short barrel and a fitted suppressor at the same doorway. Recover without oscillation when backing away. Projectile motion uses simulated gravity, drag and swept contacts. Armour differentiates head, body and uncovered limbs. Case physics is cosmetic.

**Scope.** Knife, bow, sidearm and tools retain their own poses. Shared handling changes must preserve their authored actions. Retired guns remain outside the supported pool. Old saves still need compatible item and ammunition migration.

# Bodies, hands and motion
## Field Operative · SPEC-2047
Fit the slate-blue service uniform to the M01 chest, sleeves and trouser sections for both builds. Use Slate or Midnight blue-black for Field Operative uniforms and helmets. The hood follows the coat dye. Keep the front folds broad across the shoulders, shade the folded hem and let the back of the hood settle on the pack or hang farther down the coat when unequipped. Anchor the hood to the torso. Mount the cloth face covering, wide smoked Patrol visor, low-profile helmet mount, ear defenders and microphone on the head. Fit the Patrol shell to the M01 chin and crown landmarks with 39 mm of crown allowance in the local head frame. Keep the visor on the eye line. The upper lens projects slightly past the brow seal. A shallow nose impression shapes the cloth beneath it. Check the jaw against the hood during full aim.

Use muted olive webbing, matching compact olive utility pouches strapped to both thighs, dark knee shells and black boots. Sew the pale Teutonic shield on the upper chest and both outer sleeve pockets. Print sleeve shields directly on the deforming cloth. Use four separate front pouches and two belt bags over plain webbing. Keep the round single-lens F–42 recorder below the chest patch. The issued radio pack has a sloping lid under the hood, two buckled canvas flaps, olive webbing and an outboard radio with a slim whip. The sleeves end in dark ribbed knit with a turned seam matching the first-person jacket. Leave it unmarked. Omit the old ghillie yoke and orange bands, including at distance. Preserve off-duty equipment rules and rifle sockets. Legacy Pine maps to Midnight. Other retired body dyes fall back to Slate and retired helmet overrides match the body.

The alternate Respirator retains the aqua lenses and raised optics. Its rolled shell edge overlaps a separate cloth liner that tucks into the collar. Check both helmets in profile and under aim. Use stepped glass highlights, worn slate fabric, soft compression folds above the knees and flat elbow reinforcement.

## M01 human rig
Use the same base family for player, patrol, resident, service staff and guest. Fit equipment to the body. Keep shoulders broad enough to support the garment, torso depth credible in profile, elbows and wrists at comfortable reach and feet planted. Use a faceted A-pose to review front, side, back and both three-quarter views. Check head volume, front neck thickness and ears before hair hides the silhouette.

Maintain the approved male and female face sets. Preserve European, steppe and African options in character creation and world generation. Eye colour, hair, beard and moustache are interchangeable where supported. Align pigment from scalp through brows and facial hair. Inspect hairlines, sideburns, jaw, upper lip, cap edges and the back of the head under moving light. No raised eyeballs, protruding lids or holes at the temples.

For new base-mesh work, use the quad authoring reference, with three compact deformation loops at major joints, and triangulate at export. Keep wireframe and muted gold pivot rings for rig review. These are authoring targets. Existing runtime meshes can use different optimized topology.

## Hands and wardrobe
**Wolfshead packs.** The winter, supply and day packs share a padded backing against the ribs. Keep the shell and pockets together. Check the coat in profile on both builds while standing, walking and crouching. The backing should touch the coat and overlap it by less than 25 mm.

**First person.** Preserve B.8 across active weapons and equipment. The cuff cinches before the glove, with a restrained strip of wrist skin and a consistent watch socket. No elbow pads. Keep a neutral forearm line. Let the support palm take the weight from below. The thumb lies forward and inward with a slight curve at its tip. Blend the thumb web into the glove and let stitched edges catch only a small highlight.

**First-person framing in v200.** On portrait screens the knife moves inward as the player runs and a raised rifle stays closer to the centre at cover. Keep the visible grip inside the frame without moving the sight line. Check the return to a held weapon after using binoculars or eating. Prepare each held item before play, including roast and porridge.

**A7 · v206.** The right hand holds the etched barrel with the needle retracted. There is no safety pin to pull. The left forearm rises as the needle extends. Keep the pressure sleeve against the jacket while the right thumb depresses the plunger. The fluid level falls behind fixed graduations. The needle retracts before the fingers open and the spent injector spins clear. Check the thumb joint and cuff seam on both builds.

**Eating · v210.** Hold the packet in the left hand. Pinch and tear the strip with the right, leaving one corner attached. Squeeze the food up, take it between thumb and forefinger and bring it to the mouth twice. The first bite leaves an uneven edge. The flatbread pulls sideways as the boar tears free. For stew and porridge, start with an open tin and bring in a spoon from the right. Lift two spoonfuls, lower the surface after each scoop and return the spoon empty. Keep both elbows below the wrists.

**Dornwald canteen · v209.** The right hand grips the lower body. The left hand comes up to twist the cap, lifts it clear and lets it hang from its keeper. Keep the elbows below the wrists. For a drink, settle the rim at the lower lip and tip the base twice. For a refill, lower the mouth, roll the canteen to let air escape and raise it upright. The left hand retrieves the same cap and seats it before tightening. Check both motions in the Model Viewer, including the water level, the keeper and the return to the ready grip.

**NPCs and equipment previews.** Use tapered PS1 mitts with a separate index and thumb. Join the other three fingers into a curved mass, with painted separations. Preserve thumb opposition and weapon contacts. Do not replace the first-person rig with the distant hand.

**Motion.** Use fixed link lengths and reachable targets, with elbow poles, distributed forearm twist and wrist limits. Correct an unreachable grip by moving the prop or shoulder. A stretched wrist, detached cuff, flaring seam or extra hand fails the pose. At release, preserve velocity and ease into the next contact. Keep the magazine rigid in the gripping palm.

The field shadow follows the equipped Operative. Check the silhouette during a crouch, a reload and a climb. The full character remains visible in the inventory and character creator. Keep the field view clear of the shadow model.

## NPC aim and recoil

As a rifle comes up, let the torso lean forward and the elbows draw in. Seat the stock beside the mask before the muzzle levels. Rest the buttplate against the shoulder below the top of the sleeve. Bring the cheek down to the comb while keeping the barrel on target. Check the StK-47 and SP-Talon against the same shoulder in profile and from behind. The KBP-9 starts beside the head with bent elbows and rises to eye level as the arms extend.

At a halt, step the support foot forward, set the rear boot back and let the knees soften. Keep that base through the burst, magazine exchange and next shot. The hips give slightly after the shoulder takes the kick. Let the weight settle toward the rear boot during the exchange and return over the lead foot as the sights come up. When moving, preserve the walking or crouching stride.

As the sights settle, lower the index finger alongside the receiver, then curl the last two sections until the pad meets the trigger. Keep the knuckle fixed and preserve the glove’s length and taper. Fit the curl separately for each weapon. On each accepted shot, move the pad and trigger together. Let both reset between shots. Straighten the index alongside the receiver during the exchange and at low ready. Check that the muzzle stays still on the flash frame.

The weapon moves first. The shoulder absorbs the impulse a moment later and the head follows slightly. Give the StK-47 a firmer push than the SP-Talon. Let the KBP-9 pivot at the hands. In a crouch, reduce the kick. A second shot during recovery adds to the movement already in progress.

Review a single shot and a pair in profile, then check both gloves and mask clearance from the front. Compare standing, walking and crouched poses on both rigs. Keep shot timing, accuracy and damage under combat control. On a fatal hit, let the wrists follow through briefly as the weapon comes free. Keep the hand attached to the forearm.

## NPC reloads

Follow the support hand from the weapon to the webbing and back. Keep the wrist attached and the magazine held throughout its travel. Let the eyes drop briefly toward the magazine well, then return to the target. A flinch can interrupt the posture without rewinding the exchange.

| Weapon | Empty magazine | Partial exchange |
|---|---|---|
| StK-47 | Rock the magazine into place, then reach to the charging handle. | Seat the magazine and return to the fore-end. |
| SP-Talon | Draw and lock the handle, swap magazines and slap the handle free. | Omit the lock and release. |
| KBP-9 | Keep the pistol high, seat the magazine and pull the slide clear of the mask. | Rebuild the two-handed grip after seating. |

## Standing NPC idle

At rest, keep both boots planted. Let the hips settle over one foot, soften the opposite knee and hold that stance for a few breaths before changing sides. Keep the head relatively level. A brief glance can interrupt a long hold.

The chest rises first. The shoulders, forearms and weapon follow with a slight delay. Use the same motion on both rigs, with individual timing so nearby NPCs breathe and shift their weight at different moments. Standing guests at the Eighth Horn use the unarmed version.

Check standing height across the full weight shift. The Field Operative reference in the fitted Patrol helmet stands 1.765–1.783 m tall through idle and the Trossman stands 1.76–1.80 m. Keep the chest upright and let the knees absorb the transfer. Avoid lowering the hips twice. Check the distant pose against the same ground line.

Review several NPCs together at normal speed, then check each rig in profile. Watch the soles on a slope and the cuffs as the actor raises a weapon. Aiming, reloading, crouching and seated activities retain their own poses.

## Walking, running and stairs
The base walk has brief double support, visible transfer of weight, toe clearance and a boot that stays still on contact. A real run includes compression, toe-off, folded recovery and an airborne phase. Vary cadence with travel distance. Keep aiming and firing independent of lower-body travel. Crouch, scripted service actions and the local first-person rig have their own states.

On stairs, time the rise of the hips to the supporting boot. Lean into the climb. On descent, look slightly down and let the supporting knee flex before the next boot lands. Check the first and last treads as well as steady travel.

Register every new walkable rise with the shared footStairs registry. The tread profile used to draw the step must also drive contact. Maintain 0.11 m swing clearance above the higher step during ascent and descent. Check landings, reversals and stopping midway. Preserve the flat gait, jumps and ledge falls.

**Approval views** · Inspect the base outfit with and without field gear, profile at full reach, under-grip, rear three-quarter, sight raise, recoil, both reloads, knife follow-through and equipment return. Use slow playback to inspect contacts and real speed to judge weight.

## NPC crouch and crouch walk

In cover, the NPC steps out with the left foot, shifts weight onto it and settles onto the right knee. The upper body leans over the lead leg. The stock comes closer to the shoulder while the muzzle clears the knee. A full descent takes 0.65 seconds. If cover breaks early, reverse from the current pose.

For a crouch walk, lift the rear knee and keep both legs bent. Let the lead boot take weight before the trailing foot leaves the ground. Keep the head steady as the hips move across the supporting leg. On a backstep, reverse the foot roll. On a strafe, widen the stance and stagger the boots so the legs pass cleanly.

Review both rigs at low ready and while aiming. Check the planted boot against a fixed point on the ground, then watch the transition to the distant rig. Preserve movement speed, aimed alignment and the player's separate pose.

**Mimir fieldwork.** Watch the two researchers stagger their checks during a reading. Their escorts should scan the surroundings. During a rescue, check that one searcher can crouch while the other covers the approach. Compare the view through optics with the same action up close.

# Visual direction and interface

**Field provisions · v210.** The green ration packet carries a mountain print. The russet packet carries a boar. Keep worn ink, crimped foil and the fold shadows visible in the ready grip. Distinguish the tins by their bands and woodcuts as well as their contents. The stew has smoked meat and potato in dark broth. The porridge shows barley grains and onion. Check the exposed food and the label together in the Model Viewer.

## Late PS1 image language
Prioritize silhouettes, palette discipline and hand-placed texture information. Keep edges angular and selective. Spend triangles on an articulating silhouette, a readable socket or a seam that opens under stress. Use painted forms for stitching, stamped recesses, surface grain and small fasteners. Keep values distinct enough for characters to read against a wet forest floor.

{{print}}

**Lighting.** Use broad sky and local fire, lamp and weather response. In a dark room the gun and sleeves must belong to the room. Use contact darkening under the grip and collar without a black wedge under the thumb. Test shaded and lit faces. Check that a moving light crosses seams without a bright line or false strip of polished metal.

**Western skyline.** Vanaheim’s stepped halls rise from a cliff above narrow waterfalls. The aqueduct recedes to the right. Keep the main hall due west and let the sun follow its normal path. At 15:36 in clear weather, check the gap from the Tor’s lower stair. The silhouette should remain legible above cloud moving across the lower terraces. Animate reflected light down the falls and keep the ledges still. The city is a distant landmark with no playable district in this build.

**Eastern skyline.** The giant’s eye is solid, fractured stone. Keep the jaw slack and let the eroded braid break into the foothills. Snow collects along the brow, nose and chest ridges. Moving cloud can obscure the face during bad weather. Check that the braid remains legible in clear light and that no sky shows beneath it at dusk.

**Materials.** Steel can carry oil at contact points, worn folds and uneven bluing. Polymer should remain dull. Wood shows grain at plausible scale, dampening toward exposed ends. Cloth has tension, compression and dirt specific to use. Keep the texel scale consistent across moving parts. Inspect oblique angles, both UV borders, open jaws and articulated joints for stretched pixels, bleeding and depth fighting.

**Landscape.** Match bough order to trunk, foliage and viewer tables. Root sprays on branches. Derive distant crowns from the near silhouette. Seat flora in the terrain, preserve path width and keep reeds beside water. Compare distant fog, dusk silhouettes and bark at eye height. Use the same flow direction for vegetation, chaff and mist.

**Regional materials.** In the north leave breaks in the snow for fractured ice and peat. The deeper rank under the ice should take longer to pick out than the shallow one. In the east check the stone against the ground on the downhill side, then walk its outline. Keep southern light mostly grey with isolated warm sources. Reserve wet charcoal, deep moss, olive and faded ochre for the western terraces and drowned timber.

**Survey and Muninn.** The overhead study shows the full catchment for review. In play the broad regions are printed on the chart. A bridge becomes a named destination once the player surveys its centre. Reveal the deck and the freight track only within the surveyed area. Test a partially discovered bridge at both zoom levels and compare the pin to the planks underfoot.

**Ruin silhouettes.** At the weir, let one corner of a roof settle lower than the other. Cut gaps in the eaves and let the water interrupt the rooflines. Keep the tide stains level across the tilted masonry. Show rot at the exposed timber ends. At Unterbrand, leave a few charred rafters projecting beyond the collapsed roofs. Sink the lower courses and the chimney rubble into the ash. Check both sites in silhouette before adding small marks to the atlas.

**Field silhouettes.** Compare the high laced gable at Wolfsgrund, the low snow tunnel at Schlehdorn and the long fall of the shade cloth at Sichelbogen. Show where the fabric takes tension and where it sags between supports. At the posts, bank snow against timber in the north, pack scree into iron cages in the east, shield the southern crews from ash and pitch western catchments toward their barrels.

**Patrol canvas.** The Rogues lace an uneven, patched fly to an offset pole. Keep the tool roll strapped beside the door and the repair seam visible along the side. On a Black Toll post, distinguish the vented clerestory over the desk from the low goods awning. Wolfshead poles cross above the ridge. Check the hooks for range tags beside the entrance and the hooded scope on the flank. Use a lower arched or clipped roof on the sleeping shelter.

**Exposure.** Weave a fringe along the woodland cover and carry it into the northern forest. In deeper snow, follow the roof pitch with a broken crust and bank snow continuously against the skirt. Extend the western cover and slope the gutter towards the rear stake. In the south check the ash hood above the corrugated apron. In the east follow the straps from the roof to the iron clips in the scree ballast.

**Jumping under canvas.** Keep the first-person view below the patrol tent’s lamp and roof when the player jumps. Limit eye height to 1.77 m above the pitch and ease the view back up past the eaves. Preserve the full jump, including a landing just outside the door. Check the lower sleeping shelter from both sides.

## Screen hierarchy
Keep the bracketed Muninn Field Log and game clock visible below the tape tally at upper left throughout field play. Show the current location directly below them. Use the occupied room indoors and the chart’s local name outdoors. A tracked destination, range and bearing get a separate line. Keep the current location visible when a route changes or an alert expires.

Reserve the upper right for weather, its effects and local air temperature. The date remains on the field tablet. In **Settings → General**, choose **Time format** and **Temperature** independently. Default to 12-hour time with AM or PM and Celsius. Remember the 24-hour and Fahrenheit options across saves on this browser.

Keep an ordinary message, pickup or tape credit fully visible for seven real seconds, then fade it over 0.45 seconds. Reduced motion skips the fade. A newer tape credit restarts its row. During a burst the newest entries take priority within the compact feed. Give an active emission, nearby Wunder or convoy holdup priority over routine entries. Keep the bearing current while a holdup is underway and report the outcome once.

Use one line for an ordinary pickup with its icon, name and quantity. Show the payer for Orum and the hand-in location for recoverable recordings. Keep pickups legible while looting. Obelisk guidance, campfire prompts, harvesting, skill points, field events and tape credits share the log. A record the player opens and the eight-day registration notice stay open in the same corner until dismissed.

The Operative no longer comments through thought bubbles. Preserve contact identification, spoken dialogue and direct interaction prompts. Keep the reticle and aiming cues in the sightline.

Read health on the fixed Field Operative at bottom left. The figure shoulders the rifle and drops to one knee when the player crouches. Its kit stays the same across loadouts. Red rises from the boots as health falls. Blue hatching marks health temporarily withheld by cold. All injuries use one health pool. The segmented arc alone shows stamina and changes colour near exhaustion. Keep numerical health and stamina in the inventory.

Read the fork, water drop and crescent as food, water and rest. The temperature gauge above them carries the exposure warning and the wet, headwind and shade marks. The tape tally remains at upper left. Keep the first-person weapon clear while aiming.

**Canteen · v209.** The hotbar shows the drinks in the canteen, from **0/2** to **2/2**. With five portions in the pack the held readout shows **2/2 +3**. The extra three are in reserve. Keep the icon visible at zero and show where to refill. Match the oval pressed shoulder, olive canvas, offset leather strap and brass slider to the object in hand. The broken white droplet stencil and red stripe should remain visible at the smallest hotbar size.

At rest, prioritize the world, health, stamina, urgent needs, compass and weapon state. Use a small reticle at the ballistic centre. Preserve that point through changes in aspect, stance and optics. Context prompts should tell the player the available action. Retain controller or touch alternatives where they exist.

Use dark steel, worn canvas, ivory type and small amber accents. Keep secondary detail legible without filling every surface with borders. In inventory, render items in a consistent horizontal profile with readable calibre, condition, tier and weight where applicable. The StK and its fitted version must be distinguishable. Use one representation of money across the ledger, shops, HUD and intake.

| Surface | Review question |
|---|---|
| Muninn and Echo | Is an observation distinguishable from a known position or a rumour? Are hidden collision shapes still hidden? |
| Inventory, stash and exchange | Can a player see what changes ownership, what stays equipped and how much is paid? |
| Mimir recovery | Can the player identify the survey, check the price and tell a searcher from an ordinary escort? |
| Camp overlay | Are owner, contest, truce and dispatch legible without relying on flag colour alone? |
| Main menu | Keep the stair composition and natural hanging banners. No soldier. Model Viewer stays directly accessible. |
| Model Viewer | Switching weapons resets the correct projection. Exit returns to the menu without altering a save. |

## Field incidents · v212

Open **Field incidents** in the journal for recorded deaths, completed roadside robberies, changes of camp ownership and Mule Drop recoveries. A record gives the time and location of the event. It can become visible through a nearby witness, direct observation or examining the remains. A witness count represents surviving observers at the time of the incident. The archive stays in the save after reports expire and bodies are cleared. It gives no current tracking position.

## Muninn FT-12 · v211

Mimir manufactures the **Muninn FT-12** field terminal. The case bears the maker’s plate on the lower bezel. Use **Muninn** in the field log, dialogue, controls and job notices. Use the full model name on the terminal and in the Model Viewer.

Press **M** or the assigned Muninn key to bring the terminal up in both hands. The touch toolbar also opens it. Field time pauses while the terminal is raised. Use the chart, journal, contracts, factions, wallet, skills and radio on the glass. The number next to Contracts counts open bounties. The radio can relay a case report. Press the Muninn key or Escape, or use the close button, to return to the previous equipment.

The player lowers the held item, lifts the Muninn in both hands and turns the glass toward the face. The wrists settle after a small overshoot. The chart and controls move with the glass. Closing restores the held item immediately. The three-dimensional case, rubber corners, speaker grille and worn grips frame the display. Keep the map still while reading or placing a marker. Turn the unit upright on portrait displays. Respect reduced motion. The Model Viewer retains the short training broadcast.

## Desktop controls

**Hotkeys in v202.** From the main menu or pause screen, open **Settings → Hotkeys**. Select the key next to an action, then press its replacement. Choosing an occupied key names the other action and offers a swap. For example, assigning R to Interact on a fresh setup moves Reload to F only when you confirm. Select Cancel or press Escape to keep both keys.

Press **Escape** to cancel a pending change. Outside a key change, Escape leaves Settings. **Restore defaults** resets all keyboard assignments. Select **Undo reset** to recover the previous layout before closing Settings or changing another key.

The browser remembers the layout across character saves. If storage is unavailable, changes last for the session. Escape, Enter, menu navigation, mouse and touch controls keep their usual behaviour. Older layouts retain valid custom bindings. V remains available for reassignment.

The lower-left tutorial buttons are gone from the desktop HUD. Show the assigned keys in contextual prompts. Above 1080 pixels wide the HUD still reports lamp, swimming and crouch status. On a touch screen, the lower toolbar provides Inventory, the trauma kit, Crouch and Light.

| Action | Default | Action | Default |
|---|---|---|---|
| Move / sprint | WASD / either Shift | Lean / jump | Q, E / Space |
| Toggle crouch / hold crouch | C / left Ctrl | Look | Arrow keys |
| Interact / quick first aid | F / G | Flashlight / Echo / binoculars | T / Y / Z |
| Inventory / Muninn | Tab or I / M | Select hotbar item | 1–9, 0 |
| Use held item | Left click or J | Fire / reload | J / R |
| StK-47 selector / high ready | B / hold H | Pause | P |
| Turn and look | Move mouse | Aim / fire | Right / left mouse button |
| Quick save / quick load | F5 / F9 | Leave menu | Escape (fixed) |

The desktop hotbar appears when selecting an item. It stays up while a slot key is held, fades after 1.65 seconds from selection and clears immediately on aim. Touch devices keep all ten targets visible. Long weapons sit diagonally inside the small squares.

In inventory, drag onto any slot or select an item and press its hotbar key. Right-click a slot to clear it. The wheel cycles available items and adjusts zoom while aiming. Item assignments travel with the save.

Draw the FM-500 with its assigned key (initially **1**). Left-click for a light attack, hold to chain attacks or right-click for a downward stab. The quick melee shortcut has been removed.

# Sound and presentation
## Production standard · Astra audio
Always use Astra’s new audio features for new and revised Daudheim audio. This applies to weapons, handling, movement, creatures, voices, environmental effects, interfaces, ambient beds, original scores and promotional films. Aim for high-quality, realistic sound even when the source is fictional. The PS1 visual style does not call for reduced audio fidelity.

Start from the physical source, its scale, the listener's position and the space. Generate and audition several performances for repeated actions. Keep the clean source masters. Edit variations for timing and loudness, then check the exported assets in context. If Astra audio is unavailable, flag that production step as pending and clearly label any temporary cue. Obtain approval before substituting another production method.

Check quiet and crowded scenes on headphones and speakers. Listen for clipped peaks, metallic voice artifacts, obvious loops, repeated identical transients and sudden changes in room tone. Verify synchronization, near and distant playback, transitions through doors and the audibility of warnings under weather and music. Record what was auditioned and any remaining limitations before sign-off.

## Muninn receiver · v211

Opening **Radio** brings in distant German voices. Keep the original pitch and order of the syllables. A few words may break through as the signal improves. Lose enough of each sentence to keep the message unclear. Soft static rises and falls with each transmission. Leave the background quiet between calls. The written Daudheim Wire carries the actual reports from the simulation.

The receiver shuffles 40 bursts. A call may stand alone, draw a reply or prompt a third turn. Alternate operators within each exchange. End the exchange early if the other operator has no eligible recording. Allow 0.32 to 1.25 seconds between turns and four to eleven seconds between groups. The 14 most recently heard bursts stay out of the next draw, including across a new shuffle or a return to Radio in the same session. Fade out when the reader leaves Radio, mutes the game or hides the page.

**Production and listening record.** Sound supplied the two German voice tracks, receiver hiss and switch sounds. The second performances varied the pace of the lines. Filtering and signal fades obscure whole stretches of speech. Listening covered the dry performances and all 40 compressed bursts. The interface did not identify the generation model. Astra confirmation and listening on physical speakers and headphones remain pending. The creator approved this mix for publication.

## Beneath the Drift

**Niflheim Vale · v201.** Cross north from Glacial Moraine into Niflheim Vale. After half a second in the Vale, the score begins a seven-second crossfade into *Beneath the Drift*. This dark ambient piece lasts 2 minutes 38 seconds and repeats through nightfall and changes in weather. A landmark name appearing on the HUD leaves the piece playing. Cross back into Glacial Moraine and the usual adaptive score returns with the same delay and fade.

**Production record.** The creator approved this original track generated with Sound. The underlying model was unspecified. The standing Astra production standard remains in place for new work.

**Listening record.** Offline checks covered the crossfades and a mix with wind, powder footsteps and Nadel. Listening on physical headphones and speakers remains pending. In the Sound archive, combine the score with **Wind** and the powder footsteps labelled **Ashfall**. Check Nadel in the field, listening for the swell before the discharge.

## Skardaz

**Muspelheim · v203.** Approach the rift from the north. *Skardaz* can begin while the map still reads Sulfur Fields. Once inside the rift, crossing into the Volcanic Foothills keeps the same passage playing. The piece lasts 2 minutes 36 seconds at 80 BPM and repeats throughout the region. Entry and exit follow the same half-second delay and seven-second crossfade as Niflheim Vale.

**Production record.** The creator chose the second preview of *Skardaz*, an original track generated with Sound.

**Listening record.** Offline listening covered transitions and the mix with wind, gravel footsteps, a vent and Kiln. Sample levels were checked. Listening on physical headphones and speakers remains pending. In the Sound archive, try **Wind** and **Gravel** together. In the field, listen for Kiln’s intake of air over the vent noise.

## Choosing the score

**Settings → General → Now playing** lists eight tracks. Six take part in the general shuffle. *Beneath the Drift* and *Skardaz* play automatically only in their respective regions. Neither region applies in Messel. Choose any track manually for one performance. Automatic playback then resumes according to the player’s current location.

## Eating sounds · v210

The creator approved Sound for these effects while Astra was unavailable. The packet opens with a short rip and crinkle. The rye breaks sharply and the flatbread gives a softer tear. The spoon touches the rim before the food lifts. Keep the chewing and swallow centred. Alternate takes for each contact.

Offline listening covered the source takes, edited meal sequences and final preview against forest and wind ambience. Physical headphone and speaker checks in busy gameplay remain open. Check for masking of nearby warnings during the louder bites.

## Canteen sounds · v209

**Production record.** The creator approved Sound in place of Astra for the canteen effects. The standing Astra standard continues for other work. Each field gesture has two takes. The vendor has a separate pour.

**Listening record.** Offline checks covered both drink clips, both refill clips and the vendor pour. Check the two swallows against the tilt of the canteen. On a refill, listen for the dip and escaping air. Neither swallow should play. Listening on physical speakers and headphones remains pending. Repeat the actions beside running water and under weather and music, checking that the cap closes cleanly and nearby warnings remain audible.

## Player injury reactions

Use the selected player voice for every injury. Each voice has six gunshot reactions and nine general injury takes. Keep the original pitch. Choose a short, involuntary response that leaves the next footstep or weapon report audible. The approved gunshot takes last 0.31 to 0.46 seconds and end without a second breath.

A shot can interrupt a quieter reaction. During a burst, keep the individual impacts audible and allow the voice to recover before another cry. Wunders, emissions and hunger or thirst can cause a vocal reaction without a physical impact. Keep damage over time from triggering a grunt on every tick.

## Wunder recordings

Give the eight fields a common sense of open space through low wind in rock fissures and short, muted reflections. Keep each hazard identifiable by ear. Blitz spits electrical arcs. Kiln draws air through hot coals. Galdr grinds stone and Webb pulls wire taut. Krank vents through wet soil. Wirbel sweeps grit into the air. Nadel scatters hard slivers. Rekrut heaves earth and drops rubble.

Against v185, the continuous field sits 3 dB lower and contact hits sit 2 dB lower. Leave more room for the Nadel and Rekrut discharges, reduced by only 1.5 dB. Keep the swell ahead of the pulse and preserve the quieter detector mix. Listen through the loop boundary and compare a clear approach with one behind cover.

## Sound carries information
In v191, crossfade the existing wind, forest, night and water beds as the traveller crosses the regional divide. Compare the same weather under canopy, in open heath and inside a lab. Keep the change gradual and check an actual bank for water sound. Dedicated glacier, rockfall and wetland recordings remain proposals.

Choose a clear transient, a body and a decay appropriate to the material and space. Keep a nearby can, an animal warning and a footstep distinguishable in weather. Match distance, obstruction, interior size and listener orientation. Avoid stacking three equally loud samples at one contact.

| Event | Sound requirement | Reject when |
|---|---|---|
| A7 injector | Match the existing pop to needle extension, the injector sound to the plunger stroke and cloth to the release. | A cue repeats or the pop suggests a separate safety pin. |
| StK | Unsuppressed report with weight, mechanical return, magazine latch and an empty-only charge | Every exchange ends in the same chambering cue |
| Talon | Tight bolt action, low-mid pressure, short gas chuff, restrained first-round bark and dry outdoor tail | A synthetic whistle, long rifle boom or louder reload overwhelms the suppressed report |
| KBP | Sharper service-pistol report, short slide return and distinct retention, seat and release | Slide sound precedes hand contact or repeats on a partial exchange |
| People | Ground-dependent heel and toe accents, cloth at movement changes and plausible indoor decay | A footfall plays in flight or every person shares one loop |
| Fauna | Breath, warning, contact, recovery and surface-specific footfalls | A loop hides the attack tell or the moving pack becomes silent |
| Settlement | Wood, latch, hinge and stop on physical motion. Tins strike one another on wire contact. | A door continues creaking when halted or a can sounds like a bell |

Check at normal speed, then scrub the exact event. Compare near, medium and far perspectives outdoors, inside the Eighth Horn and at a door. Test a rapid burst, interrupted reload, simultaneous attacks and a silent background. Retain varied takes without changing the event rhythm. Use the built-in soundcheck for the field bank and the viewer for motion sync.

## Public media
Capture actual game assets in a relevant location. For rifle comparisons use The Tor range, a fixed target and the same world camera. Show the ordinary pace first. Label slow motion and give reloads room to finish. For a creature, show scale, approach, attack, recovery and group behaviour. A world-system demonstration should show cause and consequence. Label any compressed time.

Render at 1920 × 1080 with natural ambience and a clean closing Daudheim mark. Keep captions clear of hands and HUD. Use a phone-compatible MP4 for sharing. A size-constrained Discord copy is a separate export when requested. For Obelisk lore, use a restrained Nordic or Germanic voice, readable captions and the established game score where authorized. Avoid revealing the specific fossil forms in promotional copy.

# Writing and continuity
## How to write a field record
Begin with a physical observation. Establish the writer’s job, what they could see and what they could not. Give them a material reason to record it. Leave room for contradictory witnesses. Distinguish measurements from estimates and a cultural name from a verified origin.

**Writing example · illustrative only.** “We signed for four crates at Freyja’s Hearth. Two arrived at the mill. The guard says the others went back across the ford. Both porters are still on the missing list.” A stock ledger, a wet cargo label or a road encounter could corroborate part of the account. This example creates no canonical incident.

Dialogue should be economical, specific to the speaker and intelligible without an exposition lecture. Avoid slogans, forced profundity, conspicuous riddles and interchangeable grim voices. Do not use the supernatural to explain away ordinary shortages, political incentives or logistical errors. Use Norse names where a person or institution has a reason to apply them. Verify linguistic claims separately before describing them as historical fact.

## Evidence and authority
1. An explicit author decision governs continuity. Record whether the decision affects the fiction, implementation or both.
2. The reviewed source and representative tests govern descriptions of shipped behaviour. A design instruction alone does not prove a feature exists.
3. Use the dossier’s 2047 revision for approved setting facts. Older observations remain dated. Archive proposals retain their original status until decided.
4. When sources diverge, preserve the evidence. Name the discrepancy and the owner of the next decision. Do not silently change a save key, character biography or public version.

## Decision register
| Subject | Standing decision | Remaining work or boundary |
|---|---|---|
| Calendar and founder | 2047, Dr. Karl Kessler, Mimir Institute | sector.js still initializes a 2042 calendar. threshold.js retains 2042, Jonas Falk and a disappearance. Reconcile text, dates and translations together in a future game edit. |
| Kessler | Founder and early returnee. No mandatory missing-scientist quest. | His subsequent biography remains open. No obligation to make the old disappearance his fate. |
| Legal death | Eight full days, status change and reduced intake. | Supersedes the seven-day language in early notes. Preserve the ability to travel. |
| Names | Altland, Field Operatives, Trossmen, Wolfshead, Metzger, Sheer, Monsters and Wunders | Save aliases can remain internal. Hollow still appears in inspect-fauna.js. Audit public labels before removing aliases. |
| Region and weather | Ashfall comes from the southern volcano. Niflmist comes off the north wall. Blodrain is one word. No separate moon in the art direction. | Retain older names only in provenance, migration and historical material. |
| Outer world | Retain the enlarged central woodland, all four regions, The Tor and its approaches, and the radial pattern of the southern blast forest. | Check how deep figures disappear beneath blowing snow at walking height. The origin of the Frozen Host remains unexplained. |
| Ruins · v192 | Rework the drowned houses at the Orchard Weir and the buried buildings at Unterbrand. | Preserve the aqueduct, the drill camp, terrain and existing accounts. The visible damage establishes no new cause or chronology. |
| Field sites · v193 | Give each workplace an identifiable task. Let terrain, use and exposure shape its profile. | Preserve The Tor, the v192 ruins, the field records and the existing service positions. New equipment provides visual evidence without adding services or changing ownership rules. |
| Patrol shelters · v194 | Fit the existing tents at all capturable posts to the district, original faction and duty. | Preserve the camp footprint, access and live ownership signals. Leave the Sun Choir shrines, traders, ruins and terrain unchanged. |
| Local climate | Regional lighting, particles and ambient balance follow the landscape. The northern weather event is Niflmist. | Greenrain and revised hazard frequencies remain open. |
| Muninn FT-12 · v211 | Mimir manufactures the Muninn field terminal. | Use Muninn in the field and retain the model name on the case. Recorded chatter has no effect on cases or freight. |
| Field readouts · v208 | Keep the clock and current place under the tape tally. Show air temperature with the weather. | Separate current place from tracked destination and air temperature from accumulated exposure. Preserve the player’s preferred time and temperature formats. |
| Field meals · v210 | Use two bites for the packet foods and two spoonfuls for the tins. | Retain the existing nutrition, action lengths and single inventory charge. |
| A-Life · v212 | Keep identities and incident history through streaming, saves and sleep. Divert existing outlaws to supply drops. | Check sightlines, interrupted recovery, wounded survivors and a second gang reaching the same crate. |
| Field canteen · v209 | Keep one permanent two-drink canteen. Allow free refills at reachable water and paid refills by the drink. | Preserve saved and recovered portions. Prevent resale or storage of free refills. The approved Sound substitution applies to the canteen effects. |
| Field tablet · v207 | Open cases from actual outlaw killings and completed convoy robberies. Track the last report and pay once for a player kill. | Preserve separate trader jobs, freight balances and individual identities across saves. |
| Field log · v205 | Group alerts and pickups under the upper-left tape tally. Use a narrow, translucent background and omit personal thoughts. | Preserve survival and hazard warnings, dialogue, targeting and the recording economy. |
| Field conditions · v204 | Read one health pool on a universal soldier and stamina on the surrounding arc. Heat, cold, wet clothing, wind and shade affect route planning. | Preserve actual damage on warming and preserve the ten inventory shortcuts. |
| Trauma kit · v206 | Use the approved A7 without a safety pin for both held and quick treatment. | Preserve healing, cost and timing. The discarded injector is a visual effect. |
| Score · v201 | Reserve *Beneath the Drift* for Niflheim Vale during automatic playback. Allow manual selection anywhere. | Keep footsteps and hazard warnings audible over the score. |
| Score · v203 | Use *Skardaz* throughout the Volcanic Foothills and the Muspelheim rift. | Preserve the same playback position where the two areas overlap. Ashfall alone cannot trigger the music. |
| Equipment | EFP on two-handed guns. B.8 in first person. M01 shared human base. | The pistol and knife retain independent poses. Keep the player’s bow. |
| Camera · v202 | Play in first person. Leave V unassigned by default. | Preserve aiming, muzzle clearance, shadow casting and the inventory figure. |
| Controls · v198 | Change keyboard controls in Settings → Hotkeys. Remove the lower-left tutorial buttons. | Preserve contextual prompts and access to touch actions. |
| Mimir · v198 | Send escorted researchers to Wunders and unusual sites, then home to rest. Search for overdue crews. Reward the return of recovered survey data at a lab or through a search party. | Track payment, delivery and the fate of the crew separately. Keep the recording economy independent. |
| Roster | Corpse Hound, two Barrowmen variants and revised boar are reference assets. | Pendulum removed. Do not revive shelved variants through an old table. |
| Ownership | Eighth Horn and Feast Hall are separate. Camp captures and supply runs are systemic. | Preserve the debug chest’s testing designation. Reassess it before a commercial economy pass. |
| Unsettled | Cult naming, permit terms, smuggling, cropping under eclipse, additional creatures and follower scope | Do not describe these as a complete feature set. Consult the creator before adopting a consequential change. |
| Weapon motion | Balanced is the default. Light and Heavy are player choices. Use one rig across weapons. | Preserve EFP, the aimed sight axis, cover clearance and the existing movement simulation. |

# Engineering and release
## Runtime boundaries
The deployed game is a browser-based Three.js r172 application using WebGL2. JavaScript owns game logic and a native WebAssembly module accelerates parts of A-Life. Local saves are scoped to the player’s browser origin. Treat a change of hostname or storage schema as consequential. Preserve hand-authored dist contents. Optional graphics, tools and physics must remain optional.

| Concern | Ownership | Failure to guard against |
|---|---|---|
| Title and loading | main.js, title.js, asset-stage.js | Eager imports, a frozen progress screen or a first-encounter shader stall |
| Hotkeys | main.js, hotkeys.js, hotkey-page.js, key-hints.js | A stuck input, duplicate keys or a prompt showing an old binding |
| World and interiors | sector.js, terrain.js, village.js, hall-doors.js | Broken thresholds, invisible crowds, a hidden cell continuing to draw |
| Field simulation | game.js, ecology.js, field-command.js, life-native.js, post-roster.js, field-history.js, mule-trail.js, roaming.js | A second roster, duplicate consequences or divergent fallback logic |
| Convoy robbery and payment | holdup.js, provisions.js, bounties.js, roadlife.js | A demand transferring through cover, double delivery or payment for a replacement |
| Muninn FT-12 | tablet.js, pda.js, atlas.js, contract-board.js, ash-print.js | Detached controls, a moving chart, a lost grip after a reload or an invented target |
| Muninn radio | muninn-receiver.js, muninn-calls.js, sound.js | Complete intelligible messages, unnatural speech, harsh static or a queued voice after exit |
| Mimir surveys | roadlife.js, mimir-duty.js, survey-cartridge.js, survey-intake.js | A second copy of a reading, a repeated payment or a field handoff mistaken for delivery |
| Combat | weapon.js, cover-tilt.js, ballistics.js, rig.js | Firing from a blocked muzzle or aiming down a different axis |
| Character and camera | player-body.js, game.js, movement.js, viewmodel.js, weapon-hud.js | Missing hands, a visible shadow model, clipping during a lean or displaced sights |
| Persistence and intake | vault.js, registry.js, recorder.js, intake.js | Lost ownership, duplicate currency, resurrected loot or a reset deadline |
| Rendering and audio | field-style.js, frame-budget.js, sound.js, music.js, field-bank.js | Hidden geometry cost, repeated allocations or masked threat cues |

## Map review before release
Start at Spur Camp. Test the first draw, context loss during loading and after the scene appears, a background tab, a resize and a return to the same camera. Turn the camera and inspect terrain and shadows. Repeat at the river for water and at the Frozen Host for partial snow cover. A labelled still permits a composition review only. Record which browser and renderer produced the live frames.

Use the overhead survey to choose a route. Walk both ways across a ring bridge and Moormill, cross a diagonal divide and follow a loaded convoy. Compare the Muninn to the approach, test a service counter and find dry shelter. Check daylight, rain, night and torchlight at eye level. Verify the study leaves character slots alone. Separately load through the normal title, resume a v190 checkpoint and reload the migrated save. Flag any change to the settlement, terrain or distant landmarks before release.

The v193 field survey adds five working yards, seven trader camps and four representative ruins to the original ten stops. Compare the views at Steinau Werke, Kobalt Relais 92, Hasel Rangierhof 70 and Kobalt Rasthaus 80. Enter and leave both staffed labs and the dark lab at Station Six. Check the salvage approach at a survey ruin and the lane beneath an intact arch. At a captured post, compare the fixed equipment with the banner after a handover.

At a two-tent post, enter each shelter from the fire and turn back at the bunks. Compare the inside and outside under rain, darkness and torchlight. Revisit after a change of ownership and check both exits. The eight Patrol shelters views are for observation. Use ordinary travel to reach an occupied post on foot.

Enter and leave the Eighth Horn. Turn as the door closes. Aim past both sides of the jamb, then repeat while crouching and leaning. Test the camp shelters, trees and stair rails at eye level. Compare the short and suppressed pistol. A blocked muzzle must prevent firing and preserve ammunition.

Check a reload, a jump, a bow draw, an equipped knife attack and a return from the Muninn. Try V under the default layout, then remap a field action to it. Verify that pressing V changes nothing under the default layout and invokes only the new action after remapping. Check the same scene with Soft wobble and Cold print separately and together.

Large local checkpoints use lossless compression to accommodate the persistent roster and incident history. Earlier JSON checkpoints remain readable. Verify recovery from a damaged slot using the previous checkpoint.

Run field-life alongside the camp, convoy, Mimir and weapon recovery tests. Cross the streaming boundary with an injured runner, sleep during a contest, then search the carrier and check the incident against the recovered items. Compare the combat replay with the preceding release. Record any differences in background patrols.

Check the empty board, a real convoy handover and an interrupted attempt. Reload during a demand and after a payment. Kill a bounty holder, allow a patrol to kill another and check the wallet and case numbers after a replacement. Open the Muninn during a reload, change tabs, resize the display and confirm the same weapon and remaining rounds on return.

Check the first draw after loading and interrupt the lift. Check marker placement in portrait and landscape, with reduced motion on and off. Enter Radio, leave during a reply, then leave during a gap. Mute, restore and hide the page during a transmission. Check that returning produces one voice at a time. Listen across a full shuffle and reopen Radio several times. Check for repeated bursts, complete sentences, a speaker answering their own call and static in the gaps.

Follow one Mimir survey through departure, fieldwork, return and rest. Repeat out of sight. Delay a crew long enough to trigger a search and reload while both groups are travelling. Try taking a cartridge before the searchers find it and again after they do. Compare the offer at all three labs with a field handoff. Reload after payment and check the cartridge, Orum balance and tape inventory.

Change a movement key from the main menu and swap Interact and Reload from pause. Try the new keys at a body and a door. Test holding and releasing a key, cancelling a change and restoring defaults. Reload the page and check the settings in a second character slot. Check status messages and touch controls with the field HUD visible.

## Performance work
Begin with a reproducible camera route and a baseline. Traverse The Tor in more than one direction, approach a closed door, enter and return outdoors, turn the lamp, then repeat with rain. Include first contact, simultaneous casualties and a warm repeat. Record hardware, browser, pixel setting, render path, frame pacing, cold-load time, longest frames, draw calls and memory when available.

Inspect CPU simulation and GPU drawing separately. Lowering resolution cannot resolve a pathfinding spike. Profile actor updates, batches, visible rooms, shader warmup and contact queries. Prefer shared materials, atlases, instanced scenery, pooled effects and bounded update work. Preserve deterministic world outcomes while changing visibility. Headless timings are not rendered frame rates.

## Release checklist
1. Synchronize the latest source. Compare the candidate against intervening changes. Keep unrelated work intact and write down the acceptance criteria.
2. Reproduce the problem in an isolated harness. Use slow motion or a matched before-and-after frame for visible changes. State what remains unverified.
3. Run the relevant suites below. For broad changes run the full suite and compare failures against baseline. Test a fresh start and a representative existing save, including a zero-count item.
4. Check the public startup path separately. Keep the loader intact. Confirm menu, Model Viewer, control return, first gameplay interaction and a reload of the browser page where appropriate.
5. Refresh module cache keys with node tools/stamp-assets.mjs after runtime edits. Inspect the diff and verify that unmodified assets retain their keys. Keep private documents, temporary harnesses and authoring tools outside dist. The standalone field study and overhead survey stay outside the title’s startup imports.
6. Publish only when authorized. Confirm project, version, access and deployment result. Retain the prior version for rollback. Treat a changed save schema separately from a code rollback.
7. Update the affected chapter and revision entry. Separate observed results, editorial guidance and remaining defects. Never call an automated sample a complete human playthrough.

## Regression index
For the v193 works and field sites, include market-industry, trader-works, ruin-works and regional-visits alongside field-works. For the v194 patrol tents, run patrol-shelters with camp-control and camp-flags. The engine reference gives the coverage by district.

For v198, run mimir-duty, mimir-work and survey-cartridge alongside field-issue, field-logistics and camp-control. Check a saved cartridge after a locker transfer and again after a field handoff.

Run hotkey-input and hotkey-page with camera-input. Check both paths into Settings and return to play with a changed layout. Verify that movement and weapon drawing continue while field prompts appear. On a fresh start, follow the first supply notice from its arrival around 82 seconds until it expires. Fire a shot and reload a checkpoint while it is visible.

Run weapon-framing, cover-tilt, sleeve-motion and equipment-transfer. Check knife sprint and raised rifles at 9∶16 as well as landscape. Check the first approach to a patrol and use uniforms to confirm that the shared fabric cache preserves the colours of earlier outfits.

For the regional scores in v201 and v203, run music, field-mix and field-sound. Cross the northern edge of the Muspelheim rift, continue into the foothills and leave the region. Select a track manually and cross a boundary before it ends. Check the return to automatic playback. Lower Music volume to zero and check that field sounds remain audible.

Run field-vitals, belt-visibility, field-shade and thermal with the hotbar, save and weather tests. Check the arc at full, half and zero stamina. Reverse a crouch and recover from cold after taking damage. Verify that the same equipment and bindings survive a reload.

Run stim-injector with hotbar and thermal. Try both treatment paths at full health, near the cold limit and with one kit left. Interrupt before and after the healing point and check the saved kit count and HP.

Run field-meal, field-packet, mess-tin and meal-audio with armory-geometry and sleeve-motion. Test both hotbar and pack use, interrupted use, the last serving and the transition back to a weapon. Inspect the torn strip and the spoon on a backward seek.

Run field-bottle, canteen-refill, canteen-stock and canteen-audio with hotbar, field-logistics, pricebook and thermal. Drink the last portion and refill from a low bank. Try a blocked tap, a bridge and a rain barrel. Walk away just before and after the transfer. Compare the charge and merchant stock for one drink and for a refused purchase. Reload at zero and with surplus water.

{{tests}}

## Maintaining this edition
The private project sources for this manual live in docs/manual. Edit the main chapters there. Keep the source workbook as a historical snapshot. Update the engine guide when a shared contract changes. Rebuild the offline edition after checking for new design decisions and reviewing changed source values. Preserve the same Library item for later revisions. A previously downloaded file remains a snapshot.

**Revision 01 · 28 December 2026.** Consolidates the approved 2047 setting, current systems and art direction, EFP from v164, the shared walk update from v165, and the original dossier with its decision history. This edition documents discrepancies. It applies no gameplay changes.

**Revision 02 · 28 December 2026.** Establishes Astra audio production and listening checks across gameplay and films.

**Revision 03 · 28 December 2026.** Adopts Heavy at 100% for the shared first-person rig in v169. Chapter 10 covers movement, sight alignment, cover and action contacts.

**Revision 04 · 28 December 2026.** Records the approved NPC kneel, rise and crouch walk in v169. Chapter 11 covers forward movement, backsteps and strafing.

**Revision 05 · 28 December 2026.** Adds selectable inertia, reload response and iron-sight settling in v171. Updates the StK-47 opening inspection and Wolfshead pack fit. Supersedes the default in revision 03.

**Revision 06 · 28 December 2026.** Records the standing NPC idle in v172. Chapter 11 covers breathing, weight transfer, equipment movement and individual timing.

**Revision 07 · 28 December 2026.** Updates chapter 10 for v173. Draws, holsters, switches, moving reloads and iron-sight movement share the selected inertia setting. The switch delay and reload timing remain unchanged.

**Revision 08 · 28 December 2026.** Chapter 11 records NPC aiming, weapon-specific recoil and recovery through successive shots in v174.

**Revision 09 · 28 December 2026.** Chapter 10 adds rear sight stability checks. Chapter 11 records the standing height references and the transition from aimed fire to a fall in v175.

**Revision 10 · 28 December 2026.** Chapter 11 records the lower NPC rifle fit and cheek position for both long guns in v176.

**Revision 11 · 28 December 2026.** Chapter 10 records the v177 muzzle effects, tracer travel, burst lengths and recovery under fire. Chapter 15 adds tests for shot timing and effects.

**Revision 12 · 28 December 2026.** Chapter 11 records the Field Operative uniform, cloth mask, shield placement and unmarked radio pack.

**Revision 13 · 28 December 2026.** Chapter 11 records the Patrol and Respirator fits, visor finish, camera, webbing and sleeve construction in v179.

**Revision 14 · 28 December 2026.** Chapter 11 records the Patrol lens profile, mask contour, hood drape, radio pack, knit cuffs and two issued blue finishes in v180.

**Revision 15 · 28 December 2026.** Chapter 11 records the right thigh utility pouch in v181.

**Revision 16 · 28 December 2026.** Chapter 11 covers the linked NPC stance, shot and trigger motion, weapon-specific reloads and stair gait in v182.

**Revision 17 · 28 December 2026.** Chapter 11 records the matched Field Operative thigh pouches in v183.

**Revision 18 · 28 December 2026.** Chapter 11 records the trigger finger fit for the StK-47, SP-Talon and KBP-9 in v184.

**Revision 19 · 28 December 2026.** Chapter 10 records the approved first-person recoil and recovery for all three issued firearms in v185.

**Revision 20 · 28 December 2026.** Chapter 13 records the eight remastered Wunder fields, discharges and contact sounds in v186.

**Revision 21 · 28 December 2026.** Chapter 8 records the southern position of Muspelheim’s volcano and the northward drift of Ashfall in v187.

**Revision 22 · 28 December 2026.** Chapters 8 and 12 record the snowcapped eastern giant, petrified eye and weathered stone braid in v188.

**Revision 23 · 28 December 2026.** Chapter 13 covers the quieter male and female player reactions, gunshot variations and impact timing in v189.

**Revision 24 · 28 December 2026.** Chapters 8 and 12 record the western Vanaheim skyline, its eclipse sightline and moving waterfalls in v190.

**Revision 25 · 29 December 2026.** Chapters 6–8 and 12–15 cover the v191 map, freight and save continuity, local weather and sound, and the field review. The engine reference records the terrain and bridge contracts, the survey and WebGL recovery checks. The southern trunks fan outward from a single blast centre beyond the valley. Their bearings diverge from the painted crater near the edges of the forest.

**Revision 26 · 29 December 2026.** Chapters 7, 12 and 14 describe the drowned roofs at the Orchard Weir and the ash-buried ruins around the drill camp at Unterbrand in v192. The engine reference covers placement, collision checks and reuse of the field atlas.

**Revision 27 · 29 December 2026.** Chapters 7, 12, 14 and 15 cover the v193 traders, working yards, Station Six, Spur Camp, regional ruins and occupied posts. The engine reference separates the site registers and records the collision, shelter and survey checks.

**Revision 28 · 29 December 2026.** Chapters 6, 7, 12, 14 and 15 cover the v194 patrol shelters and how to read control after a handover. The engine reference records the distribution of duty tents and sleeping shelters, the Black Toll fittings and the local camera limit during a jump.

**Revision 29 · 29 December 2026.** Chapters 1, 10–12, 14 and 15 cover the optional shoulder view in v195, the removal of quick melee and the collision and aiming checks for both perspectives.

**Revision 30 · 29 December 2026.** Chapter 8 raises the full Niflmist headwind penalty from 10% to 20% in v196. Crosswind and downwind speeds, shelter and stealth stay unchanged.

**Revision 31 · 29 December 2026.** Chapters 10, 12, 14 and 15 cover shoulder aiming, free look, running, stance changes and indoor camera clearance in v197.

**Revision 32 · 29 December 2026.** Chapters 1, 4, 6, 10–12, 14 and 15 cover Mimir expeditions, overdue crews, survey recovery and the new Hotkeys page in v198. The engine reference covers survey ownership across travel, casualties, handoff and save restoration, along with the keyboard settings and field HUD.

**Revision 33 · 29 December 2026.** Chapters 3, 8 and 12 document the ten-slot hotbar, held provisions, hotkey conflicts and persistent northern Niflmist in v199.

**Revision 34 · 29 December 2026.** Chapters 11, 12 and 15 cover the v200 fix for interrupted rendering during field prompts, portrait hand placement, held items and patrol outfit checks.

**Revision 35 · 29 December 2026.** Chapters 1, 8 and 13–15 cover *Beneath the Drift* in Niflheim Vale, the soundtrack controls and outstanding listening checks for v201. The engine reference records the playback and transition rules.

**Revision 36 · 29 December 2026.** Chapters 1, 10–12, 14 and 15 document the return to first-person play in v202. This supersedes the alternate camera controls in revisions 29 and 31. The FM-500 still requires equipping. Save data is unchanged.

**Revision 37 · 29 December 2026.** Chapters 1, 8 and 13–15 cover *Skardaz* in the Volcanic Foothills and the Muspelheim rift, the eight-track selector and the v203 listening checks. The engine reference records the shared transition rules for both regional scores.

**Revision 38 · 29 December 2026.** Chapters 3, 8, 12, 14 and 15 record the v204 exposure rules, universal health figure, stamina arc and compact hotbar. The engine reference covers shade sampling, save compatibility and stance rendering.

**Revision 39 · 29 December 2026.** Chapters 12, 14 and 15 cover the upper-left PDA feed, explicit dismissal of longer entries and removal of the Operative’s thought bubbles in v205. The engine reference covers saving and loading older characters.

**Revision 40 · 29 December 2026.** Chapters 1, 3, 11 and 13–15 cover the A7 field injector in v206. The engine reference records sleeve contact, thumb travel, sound timing and release. Treatment balance is unchanged.

**Revision 41 · 29 December 2026.** Chapters 1, 4, 6, 12 and 15 document the v207 field tablet, outlaw contracts, incident tracking, convoy holdups and transfer of stolen freight. The release keeps the exposure rules, field log and A7 injector from v204–206.

**Revision 42 · 29 December 2026.** Chapters 1, 8, 12 and 14–15 document the persistent field log, current location, local air reading, seven-second notifications and display preferences in v208. The engine reference covers timing and location updates. Existing saves retain their original timestamps.

**Revision 43 · 29 December 2026.** Chapters 1, 3, 7 and 11–15 cover the v209 field canteen, water stops, single-drink purchases, retained reserves, grip and cap motion, readouts and sound checks. The engine reference records refill eligibility, the transfer point and save compatibility.

**Revision 44 · 29 December 2026.** Chapters 1, 3 and 11–15 cover the four field meals, packaging, hand contacts, eating sounds and verification for v210. The engine reference records timing, item identity and sound playback.

**Revision 45 · 29 December 2026.** Chapters 1, 4, 7 and 12–15 document Mimir’s Muninn FT-12, the two-handed draw, map preparation and forty German transmissions in v211. This release retains the field readouts, canteen and meal changes from v208–210.

**Revision 46 · 29 December 2026.** Chapters 1, 6, 9, 12, 14 and 15 document v212 guard persistence, visibility during distant encounters, travelling packs, the incident archive, patrol contact and recovery of Mule Drops by existing crews.
