/**
 * Adds 2000 cheap sample products (photos, prices, categories, Arabic/English
 * text) to your Sanity dataset, built from scripts/seed/products.json:
 * 194 base products plus size/pack/edition variants of them.
 *
 *   npm run seed               add the products. Safe to run again: existing ones are
 *                              skipped, only their price and rating are updated to match products.json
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

const MIN_PRICE = 0.99;
const MAX_PRICE = 29.99;
/** Keeps every price cheap and ending in .99 (e.g. 7.99). */
const cheapPrice = (value) => Math.min(MAX_PRICE, Math.max(MIN_PRICE, Math.floor(value) + 0.99));

/**
 * The full list of products to create, in homepage order: the base products first,
 * then variants taken round-robin (1st variant of every product, then the 2nd, ...)
 * until `data.target` products are reached.
 */
const buildProducts = () => {
    const groupOf = new Map(data.categories.map((category) => [category.slug, category.variantGroup]));

    const base = data.products.map((product) => ({
        _id: `seed-product-${product.sourceId}`,
        title: product.title,
        titleAr: product.titleAr,
        description: product.description,
        descriptionAr: product.descriptionAr,
        price: product.price,
        rating: product.rating,
        imageUrl: product.image,
        category: product.category,
    }));

    const variants = [];
    const maxOptions = Math.max(...Object.values(data.variantGroups).map((options) => options.length));
    for (let k = 0; k < maxOptions && base.length + variants.length < data.target; k++) {
        for (const product of data.products) {
            if (base.length + variants.length >= data.target) break;
            const option = data.variantGroups[groupOf.get(product.category)]?.[k];
            if (!option) continue;

            // Rotate through the product's other photos so variants don't all look identical.
            const photos = product.images.length > 0 ? product.images : [product.image];
            variants.push({
                _id: `seed-product-${product.sourceId}-v${k + 1}`,
                title: `${product.title} - ${option.en}`,
                titleAr: `${product.titleAr} - ${option.ar}`,
                description: `${product.description} Option: ${option.en}.`,
                descriptionAr: `${product.descriptionAr} الخيار: ${option.ar}.`,
                price: cheapPrice(product.price * option.priceFactor),
                rating: product.rating,
                imageUrl: photos[k % photos.length],
                category: product.category,
            });
        }
    }

    return [...base, ...variants];
};

const inChunks = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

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
    const products = buildProducts();
    console.log(`📦 Adding ${data.categories.length} categories and ${products.length} products to "${projectId}/${dataset}"...`);

    // 1. Categories (createOrReplace: running again just refreshes them).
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

    // 2. Products added by an earlier run keep everything except price and rating, which follow products.json.
    const existingDocs = await client.fetch(`*[_type == "product" && _id match "seed-product-*"]{ _id, price, rating }`);
    const existing = new Map(existingDocs.map((doc) => [doc._id, doc]));
    const outdated = products.filter((product) => {
        const doc = existing.get(product._id);
        return doc && (doc.price !== product.price || doc.rating !== product.rating);
    });
    for (const chunk of inChunks(outdated, 200)) {
        const tx = client.transaction();
        for (const product of chunk) tx.patch(product._id, (patch) => patch.set({ price: product.price, rating: product.rating }));
        await tx.commit();
    }
    if (outdated.length > 0) {
        console.log(`💲 Updated the price/rating of ${outdated.length} products that were already added`);
    }

    const toCreate = products.filter((product) => !existing.has(product._id));
    if (toCreate.length === 0) {
        console.log(`\n✅ Done: 0 added, ${products.length} already existed.`);
        return;
    }

    // 3. Upload each photo once (variants share photos with their base product).
    const imageUrls = [...new Set(toCreate.map((product) => product.imageUrl))];
    console.log(`🖼️  Uploading ${imageUrls.length} photos (this is the slow part)...`);
    const assetIdByUrl = new Map();
    let uploaded = 0;
    await runWithConcurrency(imageUrls, 6, async (url) => {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const asset = await client.assets.upload('image', Buffer.from(await response.arrayBuffer()), {
                filename: url.split('/').slice(-2).join('-'),
            });
            assetIdByUrl.set(url, asset._id);
        } catch (error) {
            console.error(`  ⚠️  Photo failed (${error.message}): ${url}`);
        }
        uploaded++;
        if (uploaded % 50 === 0 || uploaded === imageUrls.length) {
            console.log(`  ${uploaded}/${imageUrls.length} photos`);
        }
    });

    // 4. Create the products in batches. Oldest first, so the first products in the
    //    list end up first on the homepage (it shows the newest first).
    const ready = toCreate.filter((product) => assetIdByUrl.has(product.imageUrl));
    const skippedNoPhoto = toCreate.length - ready.length;
    let created = 0;
    for (const chunk of inChunks([...ready].reverse(), 100)) {
        const tx = client.transaction();
        for (const product of chunk) {
            tx.createIfNotExists({
                _id: product._id,
                _type: 'product',
                title: product.title,
                titleAr: product.titleAr,
                description: product.description,
                descriptionAr: product.descriptionAr,
                price: product.price,
                rating: product.rating,
                image: { _type: 'image', asset: { _type: 'reference', _ref: assetIdByUrl.get(product.imageUrl) } },
                category: { _type: 'reference', _ref: categoryId(product.category) },
            });
        }
        await tx.commit();
        created += chunk.length;
        console.log(`  ${created}/${ready.length} products`);
    }

    console.log(`\n✅ Done: ${created} added, ${existing.size} already existed.`);
    if (skippedNoPhoto > 0) {
        console.log(`⚠️  ${skippedNoPhoto} products were skipped because their photo failed. Run the same command again to retry them.`);
        process.exitCode = 1;
    }
};

const removeSeeded = async () => {
    const products = await client.fetch(`*[_type == "product" && _id match "seed-product-*"]{ _id, "assetId": image.asset._ref }`);
    const categoryIds = await client.fetch(`*[_type == "productCategory" && _id match "seed-category-*"]._id`);
    console.log(`🗑️  Removing ${products.length} products and ${categoryIds.length} categories added by this script...`);

    // Products first (they reference the categories and photos).
    for (const chunk of inChunks(products.map((product) => product._id), 200)) {
        const tx = client.transaction();
        for (const id of chunk) tx.delete(id);
        await tx.commit();
    }
    if (categoryIds.length > 0) {
        const tx = client.transaction();
        for (const id of categoryIds) tx.delete(id);
        await tx.commit();
    }

    // Then their photos. A photo that is still used by another document is left alone.
    const assetIds = [...new Set(products.map((product) => product.assetId).filter(Boolean))];
    let removedImages = 0;
    await runWithConcurrency(assetIds, 6, async (assetId) => {
        try {
            await client.delete(assetId);
            removedImages++;
        } catch {
            // Still referenced by another document - keep it.
        }
    });

    console.log(`✅ Removed ${products.length} products, ${categoryIds.length} categories and ${removedImages} photos.`);
};

const run = process.argv.includes('--delete') ? removeSeeded : seed;
run().catch((error) => {
    console.error(`❌ ${error.message}`);
    if (error.statusCode === 401 || error.statusCode === 403) {
        console.error('   Check that SANITY_API_WRITE_TOKEN in .env is a token with Editor (write) permission.');
    }
    process.exit(1);
});
