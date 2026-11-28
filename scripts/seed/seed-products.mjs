/**
 * Adds 100 sample products (with photos, prices, categories and Arabic/English
 * text) to your Sanity dataset, from scripts/seed/products.json.
 *
 *   npm run seed            add the products (safe to run again: existing ones are
 *                           skipped, only their price is updated to the one in products.json)
 *   npm run seed -- --delete   remove everything this script added
 *
 * Reads NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET and
 * SANITY_API_WRITE_TOKEN from .env in the project folder.
 *
 * Every document it creates has an _id starting with "seed-", so --delete only
 * ever touches what this script added, never your own products.
 */
import { createClient } from '@sanity/client';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(here, '..', '..');

// Minimal .env reader, so the script works on any Node version without extra packages.
const loadEnvFile = (file) => {
    if (!existsSync(file)) return;
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
        const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
        if (!match || process.env[match[1]] !== undefined) continue;
        process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
};
loadEnvFile(join(projectRoot, '.env'));
loadEnvFile(join(projectRoot, '.env.local'));

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET;
const token = process.env.SANITY_API_WRITE_TOKEN;

const missing = Object.entries({ NEXT_PUBLIC_SANITY_PROJECT_ID: projectId, NEXT_PUBLIC_SANITY_DATASET: dataset, SANITY_API_WRITE_TOKEN: token })
    .filter(([, value]) => !value)
    .map(([name]) => name);
if (missing.length > 0) {
    console.error(`❌ Missing in .env: ${missing.join(', ')}`);
    process.exit(1);
}

const client = createClient({
    projectId,
    dataset,
    token,
    apiVersion: '2025-01-01',
    useCdn: false,
    // Only used by the script's own tests; normally unset.
    ...(process.env.SEED_SANITY_API_HOST ? { apiHost: process.env.SEED_SANITY_API_HOST, useProjectHostname: false } : {}),
});

const data = JSON.parse(readFileSync(join(here, 'products.json'), 'utf8'));
const categoryId = (slug) => `seed-category-${slug}`;
const productId = (sourceId) => `seed-product-${sourceId}`;

const runWithConcurrency = async (items, limit, worker) => {
    let next = 0;
    const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            await worker(items[index], index);
        }
    });
    await Promise.all(runners);
};

const seed = async () => {
    console.log(`📦 Adding ${data.categories.length} categories and ${data.products.length} products to "${projectId}/${dataset}"...`);

    // Categories (createOrReplace: running again just refreshes them).
    const categoriesTx = client.transaction();
    for (const category of data.categories) {
        categoriesTx.createOrReplace({
            _id: categoryId(category.slug),
            _type: 'productCategory',
            title: category.title,
            titleAr: category.titleAr,
            slug: { _type: 'slug', current: category.slug },
        });
    }
    await categoriesTx.commit();
    console.log(`✅ ${data.categories.length} categories ready`);

    const existingDocs = await client.fetch(`*[_type == "product" && _id in $ids]{ _id, price }`, {
        ids: data.products.map((product) => productId(product.sourceId)),
    });
    const existing = new Set(existingDocs.map((doc) => doc._id));

    // Products added by an earlier run keep everything except the price, which follows products.json.
    const priceById = new Map(data.products.map((product) => [productId(product.sourceId), product.price]));
    const outdated = existingDocs.filter((doc) => doc.price !== priceById.get(doc._id));
    if (outdated.length > 0) {
        const pricesTx = client.transaction();
        for (const doc of outdated) {
            pricesTx.patch(doc._id, (patch) => patch.set({ price: priceById.get(doc._id) }));
        }
        await pricesTx.commit();
        console.log(`💲 Updated the price of ${outdated.length} products that were already added`);
    }

    let created = 0;
    let skipped = 0;
    const failed = [];

    // Oldest first, so the first product in the file ends up first on the homepage (newest first).
    const products = [...data.products].reverse();

    await runWithConcurrency(products, 4, async (product) => {
        const id = productId(product.sourceId);
        if (existing.has(id)) {
            skipped++;
            return;
        }

        try {
            const response = await fetch(product.image);
            if (!response.ok) {
                throw new Error(`image download failed (HTTP ${response.status})`);
            }
            const imageBuffer = Buffer.from(await response.arrayBuffer());
            const asset = await client.assets.upload('image', imageBuffer, {
                filename: `${id}${product.image.match(/\.\w+$/)?.[0] ?? ''}`,
            });

            await client.createIfNotExists({
                _id: id,
                _type: 'product',
                title: product.title,
                titleAr: product.titleAr,
                description: product.description,
                descriptionAr: product.descriptionAr,
                price: product.price,
                image: { _type: 'image', asset: { _type: 'reference', _ref: asset._id } },
                category: { _type: 'reference', _ref: categoryId(product.category) },
            });

            created++;
            console.log(`  [${created + skipped}/${products.length}] ${product.title}`);
        } catch (error) {
            failed.push(product.title);
            console.error(`  ⚠️  ${product.title}: ${error.message}`);
        }
    });

    console.log(`\n✅ Done: ${created} added, ${skipped} already existed, ${failed.length} failed.`);
    if (failed.length > 0) {
        console.log('   Run the same command again to retry the failed ones.');
        process.exitCode = 1;
    }
};

const removeSeeded = async () => {
    const products = await client.fetch(`*[_type == "product" && _id match "seed-product-*"]{ _id, "assetId": image.asset._ref }`);
    const categoryIds = await client.fetch(`*[_type == "productCategory" && _id match "seed-category-*"]._id`);
    console.log(`🗑️  Removing ${products.length} products and ${categoryIds.length} categories added by this script...`);

    // Products first (they reference the categories and images).
    const tx = client.transaction();
    for (const product of products) tx.delete(product._id);
    for (const id of categoryIds) tx.delete(id);
    if (products.length + categoryIds.length > 0) {
        await tx.commit();
    }

    // Then their images. An image that is still used somewhere else is left alone.
    let removedImages = 0;
    for (const { assetId } of products) {
        if (!assetId) continue;
        try {
            await client.delete(assetId);
            removedImages++;
        } catch {
            // Still referenced by another document - keep it.
        }
    }

    console.log(`✅ Removed ${products.length} products, ${categoryIds.length} categories and ${removedImages} images.`);
};

const run = process.argv.includes('--delete') ? removeSeeded : seed;
run().catch((error) => {
    console.error(`❌ ${error.message}`);
    if (error.statusCode === 401 || error.statusCode === 403) {
        console.error('   Check that SANITY_API_WRITE_TOKEN in .env is a token with Editor (write) permission.');
    }
    process.exit(1);
});
