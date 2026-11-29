/**
 * Measures how long each external service takes from this computer, to find out
 * why pages are slow. Run:  npm run diagnose
 *
 * Only reads data; it changes nothing.
 */
import { createClient } from '@sanity/client';
import { PrismaClient } from '@prisma/client';
import { existsSync, readFileSync } from 'node:fs';
import { lookup } from 'node:dns/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

// A dropped connection should be reported, not stop the whole measurement.
process.on('uncaughtException', (error) => console.log(`⚠️  Network error: ${error.code ?? error.message}`));
for (const file of ['.env', '.env.local']) {
    const path = join(projectRoot, file);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
        const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
        if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
}

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET;
const envApiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION;

const time = async (label, fn) => {
    const start = performance.now();
    try {
        const detail = await fn();
        const ms = Math.round(performance.now() - start);
        const flag = ms > 3000 ? '🔴' : ms > 800 ? '🟡' : '🟢';
        console.log(`${flag} ${label}: ${ms} ms${detail ? `  (${detail})` : ''}`);
        return ms;
    } catch (error) {
        const reason = String(error.message).split('\n').map((line) => line.trim()).filter(Boolean).pop();
        console.log(`❌ ${label}: failed after ${Math.round(performance.now() - start)} ms - ${reason}`);
        return null;
    }
};

const homepageQuery = `{
    "products": *[_type == "product"] | order(_createdAt desc, _id asc) [0...100],
    "total": count(*[_type == "product"])
}`;

console.log(`Node ${process.version} on ${process.platform}`);
console.log(`Sanity project ${projectId}/${dataset}, API version in .env: ${envApiVersion}\n`);

console.log('--- Network (DNS) ---');
for (const host of [`${projectId}.apicdn.sanity.io`, 'cdn.sanity.io', new URL(process.env.DATABASE_URL ?? 'postgresql://x@unknown/x').hostname]) {
    await time(`DNS ${host}`, async () => (await lookup(host, { all: true })).map((a) => a.family === 6 ? 'IPv6' : 'IPv4').join(', '));
}

console.log('\n--- Sanity (homepage query, 100 products) ---');
for (const apiVersion of [envApiVersion, '2025-02-19']) {
    for (const useCdn of [true, false]) {
        const client = createClient({ projectId, dataset, apiVersion, useCdn });
        for (const attempt of [1, 2]) {
            await time(`apiVersion=${apiVersion} ${useCdn ? 'CDN' : 'API'} #${attempt}`, async () => {
                const result = await client.fetch(homepageQuery);
                return `${result.products.length} of ${result.total} products`;
            });
        }
    }
}

console.log('\n--- One product image ---');
await time('cdn.sanity.io image', async () => {
    const client = createClient({ projectId, dataset, apiVersion: '2025-02-19', useCdn: true });
    const ref = await client.fetch(`*[_type == "product" && defined(image.asset)][0].image.asset._ref`);
    if (!ref) return 'no product image found';
    const [, id, size, format] = ref.split('-');
    const response = await fetch(`https://cdn.sanity.io/images/${projectId}/${dataset}/${id}-${size}.${format}?w=256`);
    return `HTTP ${response.status}, ${(await response.arrayBuffer()).byteLength} bytes`;
});

console.log('\n--- Database (Neon, used for sign-in sessions and the cart) ---');
const prisma = new PrismaClient();
for (const attempt of [1, 2, 3]) {
    await time(`SELECT 1 #${attempt}${attempt === 1 ? ' (includes connecting)' : ''}`, async () => {
        await prisma.$queryRaw`SELECT 1`;
    });
}
await time('count users', async () => `${await prisma.user.count()} users`);
await prisma.$disconnect();

console.log('\nDone. 🟢 under 0.8 s, 🟡 under 3 s, 🔴 slow. Send a screenshot of this output.');
