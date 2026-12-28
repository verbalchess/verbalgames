import { defineConfig } from "vite"
import vue from "@vitejs/plugin-vue"
import { readFileSync } from "node:fs"

const version = JSON.parse(readFileSync(new URL("./package.json", import.meta.url))).version

// base "./": the built program works at any address, in a folder or at the top of a site
export default defineConfig({
  base : "./",
  plugins : [vue()],
  define : {
    "import.meta.env.VITE_APP_VERSION" : JSON.stringify(version),
  },
  server : { host : true },
  build : { target : "es2020" },
})
