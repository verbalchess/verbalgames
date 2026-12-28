import { defineConfig } from "vite"
import vue from "@vitejs/plugin-vue"
import { readFileSync, existsSync } from "node:fs"

const version = JSON.parse(readFileSync(new URL("./package.json", import.meta.url))).version

// base "./": the built program works at any address, in a folder or at the top of a site
// Grebe, the backgammon engine (node_modules/@backgammondb/grebe): its engine, its trained
// network and its tables are fetched by the page at grebe/ when Medium or Hard is chosen
// (src/games/backgammon/grebe.js). They are served from the package while developing, and
// copied into the build, with its license and notices.
const GREBE = new URL("./node_modules/@backgammondb/grebe/", import.meta.url)
const GREBE_FILES = ["dist/bgdb-engine.mjs", "dist/bgdb-engine.wasm", "data/puretd-prob5-512-512-256-256.bin",
                     "data/bearoff-os6-u16.bin", "LICENSE", "NOTICE.md", "LICENSES/hedgehog-MIT.txt",
                     "LICENSES/puretd-MIT.txt"]
const GREBE_TYPE = { mjs : "text/javascript", wasm : "application/wasm", bin : "application/octet-stream" }
function grebeFiles() {
  return {
    name : "grebe-files",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const name = (request.url || "").split("?")[0].replace(/^\/grebe\//, "")
        if (!(request.url || "").startsWith("/grebe/") || !GREBE_FILES.includes(name))
          return next()
        response.setHeader("Content-Type", GREBE_TYPE[name.split(".").pop()] || "text/plain")
        response.end(readFileSync(new URL(name, GREBE)))
      })
    },
    generateBundle() {
      for (const name of GREBE_FILES)
        if (existsSync(new URL(name, GREBE)))
          this.emitFile({ type : "asset", fileName : "grebe/" + name, source : readFileSync(new URL(name, GREBE)) })
    },
  }
}

export default defineConfig({
  base : "./",
  plugins : [vue(), grebeFiles()],
  worker : { format : "es" },
  define : {
    "import.meta.env.VITE_APP_VERSION" : JSON.stringify(version),
  },
  server : { host : true },
  build : { target : "es2020" },
})
