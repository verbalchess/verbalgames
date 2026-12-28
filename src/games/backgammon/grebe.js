// Asking Grebe from the page (it runs in grebeWorker.js). Used by Backgammon.vue for the
// Medium and Hard levels; computer.js does the rest.

const BASE = new URL(import.meta.env.BASE_URL + "grebe/", document.baseURI).href
const START = "XGID=-b----E-C---eE---c-e----B-:0:0:1:31:0:0:0:0:10"

let worker = null
let asked = 0
const waiting = new Map()

function start() {
  if (worker)
    return
  worker = new Worker(new URL("./grebeWorker.js", import.meta.url), { type : "module" })
  worker.onmessage = ({ data }) => {
    const reply = waiting.get(data.id)
    waiting.delete(data.id)
    if (data.error)
      reply?.reject(new Error(data.error))
    else
      reply?.resolve(data.answer)
  }
  worker.onerror = (event) => {
    for (const reply of waiting.values())
      reply.reject(new Error(event.message || "Grebe's worker stopped"))
    waiting.clear()
    worker = null
  }
}

// Grebe's answer for a position (an XGID) at "quick" or "smart": a promise, which fails
// if the engine can't be loaded or doesn't answer in time
export function analyze(xgid, tier) {
  start()
  return new Promise((resolve, reject) => {
    const id = ++asked
    const timer = setTimeout(() => { waiting.delete(id); reject(new Error("Grebe took too long")) }, 30000)
    waiting.set(id, { resolve : (answer) => { clearTimeout(timer); resolve(answer) },
                      reject : (error) => { clearTimeout(timer); reject(error) } })
    worker.postMessage({ id, base : BASE, xgid, tier })
  })
}

// Fetches the engine (about 8 MB, once) by asking it about the first position.
// Resolves to true when it is ready, false when it can't be had.
export function loadGrebe() {
  return analyze(START, "quick").then(() => true, (error) => { console.error("Grebe", error); return false })
}
