// What is kept on the device for the next visit, under a few names in localStorage:
//   "verbalgames"   the whole program: voice or tapping, and where the player was
//   a game's name   that game: its preferences, and a game that isn't finished
// Nothing is sent anywhere.

export function load(name) {
  try { return JSON.parse(localStorage.getItem(name)) || {} } catch (e) { return {} }
}

// keeps the rest of what is saved under the name
export function store(name, changes) {
  try { localStorage.setItem(name, JSON.stringify({ ...load(name), ...changes })) } catch (e) {}
}

export const PROGRAM = "verbalgames"
