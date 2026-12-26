# DeerWP Store API examples

Read products, prices and ratings from a [DeerWP](https://www.deerwp.com/en) store in JavaScript, Python and PHP. Each example is one file with no packages to install.

DeerWP is a self-hosted ecommerce platform. Every store exposes a public Store API on its own domain, under `/store`. Routes and limits are in the [Store API documentation](https://github.com/DeerWP/docs/blob/main/en/store-api.md).

[Tiếng Việt](#tiếng-việt)

## Run

You need the store's domain and a publishable key from its admin (it starts with `pk_`).

```bash
export DEERWP_STORE_URL=https://shop.example.com
export DEERWP_PUBLISHABLE_KEY=pk_...
```

| Language | Command | Needs |
| --- | --- | --- |
| [JavaScript](javascript/products.js) | `node javascript/products.js "rice cooker"` | Node.js 20 or later |
| [Python](python/products.py) | `python3 python/products.py "rice cooker"` | Python 3 |
| [PHP](php/products.php) | `php php/products.php "rice cooker"` | PHP 8 with the curl extension |

All three print the 10 cheapest matches with their ratings (sample data):

```text
Rice cooker 1L | 990000 VND | 4.5/5 (2)
Rice cooker 2L | no public price | no reviews
```

## What the examples do

1. `GET /store/regions` to get a region, because prices are calculated per region.
2. `GET /store/product-list` with `q`, `region_id`, `order=price` and `limit`.
3. `GET /store/product-reviews/summary` once for all products, instead of one request per product.

The same second step with curl:

```bash
curl -G "$DEERWP_STORE_URL/store/product-list" \
  -H "x-publishable-api-key: $DEERWP_PUBLISHABLE_KEY" \
  --data-urlencode "q=rice cooker" -d region_id=reg_... -d order=price -d limit=10
```

`order` also accepts `-price`, `-discount`, `-sold`, `created_at` and `-created_at`. `limit` goes up to 100; use `offset` for the next page.

## Things to handle

- **No public price.** A store can hide a price, so `calculated_price` may be missing. Do not show it as 0.
- **`error: true` with status 200.** `/store/product-list` uses it when the products could not be read. It is different from an empty result.
- **Status 400.** The publishable key is missing or wrong.
- **Rate limits.** Cache responses on your server instead of calling the API on every page view.
- **Keys.** A publishable key is not a secret. Never use an admin API key or an MCP key here.

`npm test` runs the examples against a stand-in store and checks that all three print the same output. GitHub Actions runs it for all three languages.

## Tiếng Việt

Ví dụ đọc sản phẩm, giá và điểm đánh giá từ cửa hàng DeerWP bằng JavaScript, Python và PHP. Mỗi ví dụ là một tệp, không cần cài thêm gói.

1. Lấy publishable key (bắt đầu bằng `pk_`) trong trang quản trị của cửa hàng.
2. Đặt hai biến `DEERWP_STORE_URL` và `DEERWP_PUBLISHABLE_KEY` như phần [Run](#run).
3. Chạy lệnh của ngôn ngữ bạn dùng, thay `"rice cooker"` bằng từ khoá của bạn.

Sản phẩm không công bố giá thì đừng hiện thành 0 đồng. Danh sách route nằm ở [tài liệu Store API tiếng Việt](https://github.com/DeerWP/docs/blob/main/vi/store-api.md).

## Related

[docs](https://github.com/DeerWP/docs) · [storefront-starter](https://github.com/DeerWP/storefront-starter) for a full Next.js app · [mcp-examples](https://github.com/DeerWP/mcp-examples) for AI assistants

MIT licence. It covers the code in this repository, not DeerWP itself.
