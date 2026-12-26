// Runs every example against a stand-in store and expects the same output from each language.
import assert from "node:assert/strict"
import { execFile, spawnSync } from "node:child_process"
import { createServer } from "node:http"
import { after, before, test } from "node:test"

const KEY = "pk_test"
const EXPECTED = "Rice cooker 1L | 990000 VND | 4.5/5 (2)\nRice cooker 2L | no public price | no reviews\n"
const LANGUAGES = { node: "javascript/products.js", python3: "python/products.py", php: "php/products.php" }

let server
let store

before(async () => {
  server = createServer((req, res) => {
    const url = new URL(req.url, "http://localhost")
    const reply = (status, body) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body))
    if (req.headers["x-publishable-api-key"] !== KEY) return reply(400, { type: "not_allowed" })
    if (url.pathname === "/store/regions") return reply(200, { regions: [{ id: "reg_1" }] })
    if (url.pathname === "/store/product-list") {
      if (url.searchParams.get("region_id") !== "reg_1" || url.searchParams.get("order") !== "price") return reply(500, {})
      if (url.searchParams.get("q") === "broken") return reply(200, { products: [], count: 0, error: true })
      if (url.searchParams.get("q") !== "rice cooker") return reply(200, { products: [], count: 0, error: false })
      return reply(200, { count: 2, error: false, products: [
        { id: "prod_1", title: "Rice cooker 1L", variants: [{ calculated_price: { calculated_amount: 990000, currency_code: "vnd" } }] },
        { id: "prod_2", title: "Rice cooker 2L", variants: [{ calculated_price: null }] },
      ] })
    }
    // PHP sends product_id[0]=…, the others product_id[]=…; the store accepts both.
    const ids = [...url.searchParams].filter(([name]) => name.startsWith("product_id[")).map(([, value]) => value)
    if (url.pathname === "/store/product-reviews/summary" && ids.join() === "prod_1,prod_2") {
      return reply(200, { summaries: [{ product_id: "prod_1", count: 2, average: 4.5 }] })
    }
    reply(404, {})
  })
  await new Promise((done) => server.listen(0, "127.0.0.1", done))
  store = `http://127.0.0.1:${server.address().port}`
})
after(() => { server.closeAllConnections(); server.close() })

const run = (command, file, query, key = KEY) => new Promise((done) => {
  const env = { ...process.env, DEERWP_STORE_URL: store, DEERWP_PUBLISHABLE_KEY: key }
  execFile(command, [file, query], { env }, (error, stdout, stderr) => done({ code: error?.code ?? 0, stdout, stderr }))
})

for (const [command, file] of Object.entries(LANGUAGES)) {
  const missing = spawnSync(command, ["--version"]).error && !process.env.CI
  test(file, { skip: missing && `${command} is not installed` }, async () => {
    assert.deepEqual(await run(command, file, "rice cooker"), { code: 0, stdout: EXPECTED, stderr: "" })
    assert.equal((await run(command, file, "nothing")).stdout, "No products found\n")
    const failed = await run(command, file, "broken")
    assert.equal(failed.code, 1)
    assert.match(failed.stderr, /could not read its product list/)
    assert.match((await run(command, file, "rice cooker", "wrong")).stderr, /replied 400/)
  })
}
