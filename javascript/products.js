// Cheapest products matching a search, with their ratings.
// Usage: node javascript/products.js "rice cooker"
const { DEERWP_STORE_URL: store, DEERWP_PUBLISHABLE_KEY: key } = process.env

async function get(path, params = {}) {
  const url = new URL(`/store${path}`, store)
  for (const [name, value] of Object.entries(params)) {
    for (const item of [value].flat()) url.searchParams.append(name, item)
  }
  const res = await fetch(url, { headers: { "x-publishable-api-key": key } })
  if (!res.ok) throw new Error(`GET ${url.pathname} replied ${res.status}`)
  return res.json()
}

async function main(query) {
  if (!store || !key) throw new Error("Set DEERWP_STORE_URL and DEERWP_PUBLISHABLE_KEY")

  // Prices are calculated for a region, so read one first.
  const { regions } = await get("/regions", { limit: 1 })
  if (!regions[0]) throw new Error("The store has no region, so prices cannot be calculated")

  const list = await get("/product-list", { q: query, region_id: regions[0].id, order: "price", limit: 10 })
  // This route replies 200 with error: true when it could not read the products.
  if (list.error) throw new Error("The store could not read its product list")
  if (!list.products.length) return console.log("No products found")

  const { summaries } = await get("/product-reviews/summary", { "product_id[]": list.products.map((p) => p.id) })
  const ratings = new Map(summaries.map((s) => [s.product_id, s]))

  for (const product of list.products) {
    const price = product.variants?.[0]?.calculated_price
    const rating = ratings.get(product.id)
    console.log([
      product.title,
      price?.calculated_amount == null ? "no public price" : `${price.calculated_amount} ${price.currency_code.toUpperCase()}`,
      rating?.count ? `${rating.average}/5 (${rating.count})` : "no reviews",
    ].join(" | "))
  }
}

main(process.argv[2] ?? "").catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
