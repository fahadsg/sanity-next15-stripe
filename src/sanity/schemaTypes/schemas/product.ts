import { defineField, defineType } from 'sanity';

export const product = defineType({
    name: 'product',
    title: 'Product',
    type: 'document',
    fields: [
        defineField({
            name: 'title',
            title: 'Title (English)',
            type: 'string',
        }),
        defineField({
            name: 'titleAr',
            title: 'Title (Arabic) - العنوان بالعربية',
            description: 'Shown when the site is in Arabic. Falls back to the English title when empty.',
            type: 'string',
        }),
        defineField({
            name: 'description',
            title: 'Description (English)',
            type: 'text',
        }),
        defineField({
            name: 'descriptionAr',
            title: 'Description (Arabic) - الوصف بالعربية',
            description: 'Shown when the site is in Arabic. Falls back to the English description when empty.',
            type: 'text',
        }),
        defineField({
            name: 'price',
            title: 'Price',
            type: 'number',
        }),
        defineField({
            name: 'image',
            title: 'Image',
            type: 'image',
        }),
        defineField({
            name: 'category',
            title: 'Category',
            type: 'reference',
            to: [{ type: 'productCategory' }],
        }),
    ],
});