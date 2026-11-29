
import { sanityFetch } from '@/sanity/lib/live'
import { Product, ProductCategory } from '@/sanity.types'

export { client } from '@/sanity/lib/live'

export const getAllProducts = async () => {
  const query = `*[_type == "product"]`
  const products = await sanityFetch({ query: query })
  return products.data as Product[];
}

/** The newest `limit` products, plus how many products exist in total. */
export const getProductsPage = async (limit: number) => {
  const query = `{
    "products": *[_type == "product"] | order(_createdAt desc, _id asc) [0...$limit],
    "total": count(*[_type == "product"])
  }`
  const result = await sanityFetch({ query: query, params: { limit } })
  return result.data as { products: Product[]; total: number };
}

export const getAllCategories = async () => {
  const query = `*[_type == "productCategory"]`
  const categories = await sanityFetch({ query: query })
  return categories.data as ProductCategory[];
}

/** All categories, each with the photo of one of its products (for the category strip). */
export const getCategoriesWithImage = async () => {
  const query = `*[_type == "productCategory" && defined(slug.current)] | order(title asc) {
    ...,
    "image": *[_type == "product" && references(^._id) && defined(image.asset)][0].image
  }`
  const categories = await sanityFetch({ query: query })
  return categories.data as (ProductCategory & { image?: Product['image'] })[];
}

export const getCategoryBySlug = async (slug: string) => {
  const query = `*[_type == "productCategory" && slug.current == $slug][0]`
  const category = await sanityFetch({ query: query, params: { slug } });
  return category.data as ProductCategory;
}

/** The newest `limit` products in a category, plus how many there are in total. */
export const getProductsByCategorySlug = async (slug: string, limit: number) => {
  const filter = `_type == "product" && references(*[_type == "productCategory" && slug.current == $slug][0]._id)`
  const query = `{
    "products": *[${filter}] | order(_createdAt desc, _id asc) [0...$limit],
    "total": count(*[${filter}])
  }`
  const result = await sanityFetch({ query: query, params: { slug, limit } });
  return result.data as { products: Product[]; total: number };
}

export const getProductById = async (id: string) => {
  const query = `*[_type == "product" && _id == $id][0]`;
  const product = await sanityFetch({ query: query, params: { id } });
  return product.data as Product;
}

/** The newest `limit` products matching the search, plus how many match in total. */
export const searchProducts = async (searchQuery: string, limit: number) => {
  const filter = `_type == "product" && (
    title match "*" + $searchQuery + "*" ||
    titleAr match "*" + $searchQuery + "*" ||
    description match "*" + $searchQuery + "*" ||
    descriptionAr match "*" + $searchQuery + "*" ||
    category->title match "*" + $searchQuery + "*" ||
    category->titleAr match "*" + $searchQuery + "*" ||
    category->slug.current match "*" + $searchQuery + "*"
  )`;
  const query = `{
    "products": *[${filter}] | order(_createdAt desc, _id asc) [0...$limit],
    "total": count(*[${filter}])
  }`;

  const result = await sanityFetch({ query: query, params: { searchQuery, limit } });
  return result.data as { products: Product[]; total: number };
}
