"use server";

import { getCurrentSession } from "@/actions/auth";
import { getWheelOfFortuneConfiguration } from "@/actions/wheel-of-fortune-actions";
import prisma from "@/lib/prisma";
import { getProductById } from "@/sanity/lib/client";
import { urlFor } from "@/sanity/lib/image";
import { revalidatePath } from "next/cache";

export const createCart = async () => {
    const { user } = await getCurrentSession();

    const cart = await prisma.cart.create({
        data: {
            id: crypto.randomUUID(),
            user: user ? { connect: { id: user.id } } : undefined,
            items: {
                create: [],
            }
        },
        include: {
            items: true,
        }
    });

    return cart;
}

export const getOrCreateCart = async (cartId?: string | null) => {
    const { user } = await getCurrentSession();

    if(user) {
        const userCart = await prisma.cart.findUnique({
            where: {
                userId: user.id,
            },
            include: {
                items: true,
            }
        });

        if(userCart) {
            return userCart;
        }
    }

    if(!cartId) {
        return createCart();
    }

    const cart = await prisma.cart.findUnique({
        where: {
            id: cartId
        },
        include: {
            items: true,
        }
    });

    if(!cart) {
        return createCart();
    }

    return cart;
}

/**
 * Sets the quantity of a product in the cart (0 removes it).
 * Title, price and image are always read from Sanity on the server,
 * never trusted from the client.
 */
export const updateCartItem = async (
    cartId: string,
    sanityProductId: string,
    data: {
        quantity: number,
    }
) => {
    const cart = await getOrCreateCart(cartId);
    const quantity = Math.floor(Number(data.quantity));

    if(!Number.isFinite(quantity) || quantity < 0) {
        return cart;
    }

    const existingItem = cart.items.find(
        (item) => sanityProductId === item.sanityProductId
    );

    if(existingItem) {
        if(quantity === 0) {
            await prisma.cartLineItem.delete({
                where: {
                    id: existingItem.id
                }
            });
        } else {
            await prisma.cartLineItem.update({
                where: {
                    id: existingItem.id
                },
                data: {
                    // Prize items (price 0) are limited to a single unit
                    quantity: existingItem.price === 0 ? 1 : quantity
                }
            });
        }
    } else if(quantity > 0) {
        const product = await getProductById(sanityProductId);
        if(!product || !product.title || product.price === undefined) {
            return cart;
        }

        await prisma.cartLineItem.create({
            data: {
                id: crypto.randomUUID(),
                cartId: cart.id,
                sanityProductId,
                quantity,
                title: product.title,
                price: product.price,
                image: product.image ? urlFor(product.image).url() : '',
            }
        });
    }

    revalidatePath("/");
    return getOrCreateCart(cart.id);
}

export const syncCartWithUser = async (cartId: string | null) => {
    const { user } = await getCurrentSession();

    if(!user) {
        return null;
    }

    const existingUserCart = await prisma.cart.findUnique({
        where: {
            userId: user.id
        },
        include: {
            items: true,
        }
    });

    const existingAnonymousCart = cartId ? await prisma.cart.findUnique({
        where: {
            id: cartId,
        },
        include: {
            items: true,
        }
    }) : null;

    if(!cartId && existingUserCart) {
        return existingUserCart;
    }

    if(!cartId) {
        // !cartId && !existingUserCart
        return createCart();
    }

    if(!existingAnonymousCart && !existingUserCart) {
        return createCart();
    }

    if(existingUserCart && existingUserCart.id === cartId) {
        return existingUserCart;
    }

    if(!existingUserCart) {
        const newCart = await prisma.cart.update({
            where: {
                id: cartId
            },
            data: {
                user: {
                    connect: {
                        id: user.id
                    }
                }
            },
            include: {
                items: true,
            }
        });
        return newCart;
    }

    if(!existingAnonymousCart) {
        return existingUserCart;
    }

    for(const item of existingAnonymousCart.items) {
        const existingItem = existingUserCart.items.find(
            (userItem) => userItem.sanityProductId === item.sanityProductId
        );

        if(existingItem) {
            // add two cart quantities together (prize items stay at 1)
            await prisma.cartLineItem.update({
                where: {
                    id: existingItem.id
                },
                data: {
                    quantity: existingItem.price === 0 ? 1 : existingItem.quantity + item.quantity
                }
            })
        } else {
            // add non-existing item to the user's cart
            await prisma.cartLineItem.create({
                data: {
                    id: crypto.randomUUID(),
                    cartId: existingUserCart.id,
                    sanityProductId: item.sanityProductId,
                    quantity: item.quantity,
                    title: item.title,
                    price: item.price,
                    image: item.image
                }
            })
        }
    }

    await prisma.cart.delete({
        where: {
            id: cartId
        }
    });

    revalidatePath("/");
    return getOrCreateCart(existingUserCart.id);
}

/**
 * Adds today's wheel-of-fortune prize to the cart for free.
 * The prize is computed on the server so a client can't claim an arbitrary product.
 */
export const addWinningItemToCart = async (cartId: string) => {
    const cart = await getOrCreateCart(cartId);

    const { randomProducts, winningIndex } = await getWheelOfFortuneConfiguration();
    const product = winningIndex >= 0 ? randomProducts[winningIndex] : undefined;
    if(!product || !product.title) {
        return cart;
    }

    const title = `🎁 ${product.title} (Won)`;
    const existingItem = cart.items.find((item) => item.sanityProductId === product._id);

    if(existingItem) {
        await prisma.cartLineItem.update({
            where: { id: existingItem.id },
            data: { title, price: 0, quantity: 1 }
        });
    } else {
        await prisma.cartLineItem.create({
            data: {
                id: crypto.randomUUID(),
                cartId: cart.id,
                sanityProductId: product._id,
                quantity: 1,
                title,
                price: 0,
                image: product.image ? urlFor(product.image).url() : '',
            }
        });
    }

    revalidatePath("/");
    return getOrCreateCart(cart.id);
}
