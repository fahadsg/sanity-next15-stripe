import { getCurrentSession } from "@/actions/auth";
import { getWheelOfFortuneConfiguration } from "@/actions/wheel-of-fortune-actions";
import SalesCampaignBanner from "@/components/layout/SalesCampaignBanner";
import WheelOfFortune from "@/components/layout/WheelOfFortune";
import ProductGrid from "@/components/product/ProductGrid";
import { getI18n } from "@/i18n/server";
import { getProductsPage } from "@/sanity/lib/client";
import Link from "next/link";

/** How many products the homepage shows at first, and adds per "Load more" click. */
const PAGE_SIZE = 100;
const MAX_LIMIT = 2000;

const parseLimit = (value: string | undefined) => {
    const limit = Number.parseInt(value ?? '', 10);
    if (!Number.isFinite(limit) || limit < PAGE_SIZE) {
        return PAGE_SIZE;
    }
    return Math.min(limit, MAX_LIMIT);
};

type HomeProps = {
    searchParams: Promise<{ limit?: string }>;
};

const Home = async ({ searchParams }: HomeProps) => {
    const { limit: limitParam } = await searchParams;
    const limit = parseLimit(limitParam);

    const [, { products, total }, { randomProducts, winningIndex }, { t }] = await Promise.all([
        getCurrentSession(),
        getProductsPage(limit),
        getWheelOfFortuneConfiguration(),
        getI18n(),
    ]);

    const hasMore = products.length < total && limit < MAX_LIMIT;

    return (
        <div>
          <SalesCampaignBanner />
          {winningIndex >= 0 && (
            <WheelOfFortune
              products={randomProducts}
              winningIndex={winningIndex}
            />
          )}

          <section className='container mx-auto py-8'>
            <ProductGrid products={products} />

            {total > 0 && (
              <div className='flex flex-col items-center gap-3 mt-10'>
                <p className='text-sm text-gray-500'>{t.listing.showing(products.length, total)}</p>
                {hasMore && (
                  <Link
                    href={`/?limit=${limit + PAGE_SIZE}`}
                    scroll={false}
                    className='bg-black text-white px-8 py-3 rounded-full font-bold hover:bg-gray-900 transition-colors'
                  >
                    {t.listing.loadMore}
                  </Link>
                )}
              </div>
            )}
          </section>
        </div>
    );
}

export default Home;
