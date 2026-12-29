// M01 appearance bridge for Daudheim's edition 69 identity schema.
// The slot arrays map each M01 option to a distinct saved numeric slot.
// Keep their order stable. Names are display labels, so localization is safe.
// Use fromProfile(profile(row)) after wardrobe resolves the named cast.
// Use forNPC(record.mind.key, {gender: resolvedGender}) for assigned identities.
// Omit gender for a new unassigned A-Life record. Never seed by a pool index.
// In the creator, pass toIdentity(draft, choices) through lineage.identity().
// No changes to the input, game state, save files or rendering are made here.
const slots = {
  gender:    [0, 1],
  face:      [0, 1, 4, 2, 5, 6, 7, 3],
  hair:      [10, 6, 0, 2, 1, 9, 3, 4, 5],
  beard:     [0, 1, 3, 4, 2, 5, 6, 7],
  mustache:  [0, 3, 2, 4, 1, 5, 6],
  hairColor: [4, 6, 0, 1, 3, 2, 5],
  eyes:      [6, 3, 2, 0, 1]
}
// Closest available M01 styles for older choices with no exact equivalent.
const fallback = {
  hair: {7: 3, 8: 3},
  
  hairColor: {7: 2}, eyes: {4: 1, 5: 0}
}
// Women use a different legacy hair bank. Resolve the same nine M01 slots
// without changing saved scalp style numbers for existing men.
const womenHair = [10, 1, 0, 8, 9, 2, 6, 4, 7]
const womenFallback = {3: 3, 5: 3}
const bank = (k, gender) => gender && k === 'hair' ? womenHair : slots[k]
const keys = Object.keys(slots).filter(k => k !== 'gender')
const hidden = (k, gender) => gender && (k === 'beard' || k === 'mustache')
function genderOf(value) {
  if (value === 'female') return 1
  if (value === 'male') return 0
  return validate('gender', value ?? 0)
}
const field = key => key === 'hairColor' ? 'color' : key
function validate(key, choice) {
  if (!Number.isInteger(choice) || choice < 0 || choice >= slots[key].length)
    throw new RangeError('Unknown M01 ' + key + ' option')
  return choice
}

function fromProfile(profile) {
  if (profile == null) return null
  const gender = genderOf(profile.gender)
  const result = {gender}
  for (const k of keys) {
    const id = profile[field(k)]
    const index = bank(k, gender).indexOf(id)
    const older = gender && k === 'hair' ? womenFallback : fallback[k]
    result[k] = hidden(k, gender) ? 0 : index >= 0 ? index : (Number.isInteger(id) ? older?.[id] ?? 0 : 0)
  }
  return result
}

function toIdentity(draft, choices) {
  const gender = genderOf(choices.gender ?? draft?.gender)
  const out = {...draft, gender}
  for (const k of keys)
    out[field(k)] = hidden(k, gender) ? 0 : bank(k, gender)[validate(k, choices[k])]
  return out
}

// Each channel is independent so overriding one option leaves the rest intact.
function pick(id, key) {
  let n = 2166136261
  for (const ch of id + '/' + key) n = Math.imul(n ^ ch.codePointAt(0), 16777619)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) % slots[key].length
}

export function randomPreset(seed, overrides = {}) {
  if (!Number.isSafeInteger(seed) && !(typeof seed === 'string' && seed.trim()))
    throw new TypeError('Supply a stable NPC key or ID')
  const gender = overrides.gender == null ? pick(String(seed), 'gender') : genderOf(overrides.gender)
  const preset = {gender}
  for (const k of keys)
    preset[k] = hidden(k, gender) ? 0 : overrides[k] == null ? pick(String(seed), k) : validate(k, overrides[k])
  return preset
}

export function m01Pool(catalog) {
  if (catalog.gender != null && catalog.gender.length !== 2) throw new RangeError('Expected two gender options')
  for (const k of keys) {
    if (catalog[k]?.length !== slots[k].length)
      throw new RangeError('Check M01 catalog order and count for ' + k)
  }
  return {fromProfile, toIdentity, forNPC: randomPreset}
}
