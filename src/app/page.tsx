import { getCurrentSession } from "@/actions/auth";
import { getWheelOfFortuneConfiguration } from "@/actions/wheel-of-fortune-actions";
import SalesCampaignBanner from "@/components/layout/SalesCampaignBanner";
import WheelOfFortune from "@/components/layout/WheelOfFortune";
import CategoryStrip from "@/components/layout/CategoryStrip";
import LoadMore from "@/components/product/LoadMore";
import ProductGrid from "@/components/product/ProductGrid";
import { parseLimit } from "@/lib/pagination";
import { getProductsPage } from "@/sanity/lib/client";

type HomeProps = {
    searchParams: Promise<{ limit?: string }>;
};

const Home = async ({ searchParams }: HomeProps) => {
    const { limit: limitParam } = await searchParams;
    const limit = parseLimit(limitParam);

    const [, { products, total }, { randomProducts, winningIndex }] = await Promise.all([
        getCurrentSession(),
        getProductsPage(limit),
        getWheelOfFortuneConfiguration(),
    ]);

    return (
        <div>
          <SalesCampaignBanner />
          <CategoryStrip />
          {winningIndex >= 0 && (
            <WheelOfFortune
              products={randomProducts}
              winningIndex={winningIndex}
            />
          )}

          <section className='container mx-auto px-3 py-6'>
            <ProductGrid products={products} />

            <LoadMore shown={products.length} total={total} limit={limit} pathname='/' />
          </section>
        </div>
    );
}

export default Home;
