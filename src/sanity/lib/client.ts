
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

export const getCategoryBySlug = async (slug: string) => {
  const query = `*[_type == "productCategory" && slug.current == $slug][0]`
  const category = await sanityFetch({ query: query, params: { slug } });
  return category.data as ProductCategory;
}

export const getProductsByCategorySlug = async (slug: string) => {
  const query = `*[_type == "product" && references(*[_type == "productCategory" && slug.current == $slug][0]._id)]`
  const products = await sanityFetch({ query: query, params: { slug } });
  return products.data as Product[];
}

export const getProductById = async (id: string) => {
  const query = `*[_type == "product" && _id == $id][0]`;
  const product = await sanityFetch({ query: query, params: { id } });
  return product.data as Product;
}

export const searchProducts = async (searchQuery: string) => {
  const query = `*[_type == "product" && (
    title match "*" + $searchQuery + "*" ||
    titleAr match "*" + $searchQuery + "*" ||
    description match "*" + $searchQuery + "*" ||
    descriptionAr match "*" + $searchQuery + "*" ||
    category->title match "*" + $searchQuery + "*" ||
    category->titleAr match "*" + $searchQuery + "*" ||
    category->slug.current match "*" + $searchQuery + "*"
  )]`;

  const products = await sanityFetch({ query: query, params: { searchQuery } });
  return products.data as Product[];
}
