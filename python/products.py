"""Cheapest products matching a search, with their ratings.

Usage: python3 python/products.py "rice cooker"
"""
import json
import os
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

STORE = os.environ.get("DEERWP_STORE_URL", "").rstrip("/")
KEY = os.environ.get("DEERWP_PUBLISHABLE_KEY", "")
TIMEOUT_SECONDS = 20


def get(path, params):
    url = f"{STORE}/store{path}?{urlencode(params, doseq=True)}"
    request = Request(url, headers={"x-publishable-api-key": KEY, "user-agent": "deerwp-store-api-examples"})
    try:
        with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return json.load(response)
    except HTTPError as error:
        raise RuntimeError(f"GET /store{path} replied {error.code}") from error
    except URLError as error:
        raise RuntimeError(f"Could not reach the store: {error.reason}") from error


def main(query):
    if not STORE or not KEY:
        raise RuntimeError("Set DEERWP_STORE_URL and DEERWP_PUBLISHABLE_KEY")

    # Prices are calculated for a region, so read one first.
    regions = get("/regions", {"limit": 1})["regions"]
    if not regions:
        raise RuntimeError("The store has no region, so prices cannot be calculated")

    listing = get("/product-list", {"q": query, "region_id": regions[0]["id"], "order": "price", "limit": 10})
    # This route replies 200 with error: true when it could not read the products.
    if listing.get("error"):
        raise RuntimeError("The store could not read its product list")
    products = listing["products"]
    if not products:
        print("No products found")
        return

    summaries = get("/product-reviews/summary", {"product_id[]": [p["id"] for p in products]})["summaries"]
    ratings = {s["product_id"]: s for s in summaries}

    for product in products:
        variants = product.get("variants") or [{}]
        price = variants[0].get("calculated_price") or {}
        amount = price.get("calculated_amount")
        rating = ratings.get(product["id"])
        print(" | ".join([
            product["title"],
            "no public price" if amount is None else f"{amount} {price['currency_code'].upper()}",
            f"{rating['average']}/5 ({rating['count']})" if rating and rating["count"] else "no reviews",
        ]))


if __name__ == "__main__":
    try:
        main(sys.argv[1] if len(sys.argv) > 1 else "")
    except RuntimeError as error:
        sys.exit(str(error))
