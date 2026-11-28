import { getOrCreateCart, syncCartWithUser, updateCartItem } from '@/actions/cart-actions';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CartItem = {
    id: string; // Sanity product id
    title: string;
    price: number;
    quantity: number;
    image: string;
};

type ServerCart = {
    id: string;
    items: {
        sanityProductId: string;
        title: string;
        price: number;
        quantity: number;
        image: string;
    }[];
};

/** Converts a cart returned by the server (Prisma) into the client store shape. */
export const mapServerCart = (cart: ServerCart): { cartId: string; items: CartItem[] } => ({
    cartId: cart.id,
    items: cart.items.map((item) => ({
        id: item.sanityProductId,
        title: item.title,
        price: item.price,
        quantity: item.quantity,
        image: item.image,
    })),
});

type CartStore = {
    items: CartItem[];
    isLoaded: boolean;
    isOpen: boolean;
    cartId: string | null;
    setStore: (store: Partial<CartStore>) => void;
    addItem: (item: CartItem) => Promise<void>;
    removeItem: (id: string) => Promise<void>;
    updateQuantity: (id: string, quantity: number) => Promise<void>;
    clearCart: () => void;
    open: () => void;
    close: () => void;
    setLoaded: (loaded: boolean) => void;
    syncWithUser: () => Promise<void>;
    getTotalItems: () => number;
    getTotalPrice: () => number;
};

export const useCartStore = create<CartStore>()(
    persist(
        (set, get) => ({
            items: [],
            isOpen: false,
            isLoaded: false,
            cartId: null,

            setStore: (store) => set(store),

            addItem: async (item) => {
                const { cartId, items } = get();
                if (!cartId) {
                    return;
                }

                const existingItem = items.find((i) => i.id === item.id);
                const newQuantity = (existingItem?.quantity ?? 0) + item.quantity;

                const updatedCart = await updateCartItem(cartId, item.id, {
                    quantity: newQuantity,
                });

                // The server is the source of truth (prices come from Sanity)
                set(mapServerCart(updatedCart));
            },

            removeItem: async (id) => {
                const { cartId } = get();
                if (!cartId) {
                    return;
                }

                const updatedCart = await updateCartItem(cartId, id, {
                    quantity: 0,
                });

                set(mapServerCart(updatedCart));
            },

            updateQuantity: async (id, quantity) => {
                const { cartId } = get();
                if (!cartId) {
                    return;
                }

                const updatedCart = await updateCartItem(cartId, id, {
                    quantity: quantity,
                });

                set(mapServerCart(updatedCart));
            },

            syncWithUser: async () => {
                let { cartId } = get();
                if(!cartId) {
                    const cart = await getOrCreateCart();
                    set(mapServerCart(cart));
                    cartId = cart.id;
                }
                const syncedCart = await syncCartWithUser(cartId);
                if(syncedCart) {
                    set(mapServerCart(syncedCart));
                }
            },

            clearCart: () => {
                set((state) => ({ ...state, items: [] }));
            },

            open: () => {
                set((state) => ({ ...state, isOpen: true }));
            },
            close: () => {
                set((state) => ({ ...state, isOpen: false }));
            },

            setLoaded: (loaded) => {
                set((state) => ({ ...state, isLoaded: loaded }));
            },

            getTotalItems: () => {
                const { items } = get();
                return items.reduce((total, item) => total + item.quantity, 0);
            },
            getTotalPrice: () => {
                const { items } = get();
                return items.reduce((total, item) => total + item.price * item.quantity, 0);
            },
        }),
        {
            name: 'cart-storage',
            skipHydration: true,
        }
    )
);
