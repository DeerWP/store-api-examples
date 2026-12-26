<?php
// Cheapest products matching a search, with their ratings.
// Usage: php php/products.php "rice cooker"   (needs the curl extension)
declare(strict_types=1);

const TIMEOUT_SECONDS = 20;

function get(string $path, array $params): array
{
    $url = rtrim((string) getenv('DEERWP_STORE_URL'), '/') . "/store$path?" . http_build_query($params);
    $curl = curl_init($url);
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => TIMEOUT_SECONDS,
        CURLOPT_HTTPHEADER => ['x-publishable-api-key: ' . getenv('DEERWP_PUBLISHABLE_KEY')],
    ]);
    $body = curl_exec($curl);
    if ($body === false) {
        throw new RuntimeException('Could not reach the store: ' . curl_error($curl));
    }
    $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    if ($status !== 200) {
        throw new RuntimeException("GET /store$path replied $status");
    }
    return json_decode($body, true, 512, JSON_THROW_ON_ERROR);
}

function main(string $query): void
{
    if (!getenv('DEERWP_STORE_URL') || !getenv('DEERWP_PUBLISHABLE_KEY')) {
        throw new RuntimeException('Set DEERWP_STORE_URL and DEERWP_PUBLISHABLE_KEY');
    }

    // Prices are calculated for a region, so read one first.
    $region = get('/regions', ['limit' => 1])['regions'][0] ?? null;
    if ($region === null) {
        throw new RuntimeException('The store has no region, so prices cannot be calculated');
    }

    $list = get('/product-list', ['q' => $query, 'region_id' => $region['id'], 'order' => 'price', 'limit' => 10]);
    // This route replies 200 with error: true when it could not read the products.
    if ($list['error'] ?? false) {
        throw new RuntimeException('The store could not read its product list');
    }
    if (!$list['products']) {
        echo "No products found\n";
        return;
    }

    $summaries = get('/product-reviews/summary', ['product_id' => array_column($list['products'], 'id')])['summaries'];
    $ratings = array_column($summaries, null, 'product_id');

    foreach ($list['products'] as $product) {
        $price = $product['variants'][0]['calculated_price'] ?? null;
        $rating = $ratings[$product['id']] ?? null;
        echo implode(' | ', [
            $product['title'],
            isset($price['calculated_amount'])
                ? $price['calculated_amount'] . ' ' . strtoupper($price['currency_code'])
                : 'no public price',
            ($rating['count'] ?? 0) > 0 ? "{$rating['average']}/5 ({$rating['count']})" : 'no reviews',
        ]), "\n";
    }
}

try {
    main($argv[1] ?? '');
} catch (RuntimeException | JsonException $error) {
    fwrite(STDERR, $error->getMessage() . "\n");
    exit(1);
}
