// Grebe, the backgammon engine, in a worker of its own, so the screen keeps answering
// while it thinks. Messages in: { id, base, xgid, tier }. Out: { id, answer } or { id, error }.
// The engine's files are fetched from base (vite.config.js puts them at grebe/), at the
// first question.
import { loadGrebe } from "@backgammondb/grebe"

let engine = null

self.onmessage = async ({ data }) => {
  try {
    engine ??= loadGrebe({ baseUrl : data.base })
    const grebe = await engine
    self.postMessage({ id : data.id, answer : grebe.analyze(data.xgid, { tier : data.tier }) })
  } catch (error) {
    engine = null                                  // a later question tries to load it again
    self.postMessage({ id : data.id, error : String(error) })
  }
}
