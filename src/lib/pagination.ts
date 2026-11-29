/** How many products a listing shows at first, and adds per "Load more" click. */
export const PAGE_SIZE = 100;

/** Upper bound for ?limit=, so a hand-written URL can't ask for an enormous page. */
export const MAX_LIMIT = 2000;

/** Reads ?limit= from the URL: at least PAGE_SIZE, at most MAX_LIMIT. */
export const parseLimit = (value: string | undefined) => {
    const limit = Number.parseInt(value ?? '', 10);
    if (!Number.isFinite(limit) || limit < PAGE_SIZE) {
        return PAGE_SIZE;
    }
    return Math.min(limit, MAX_LIMIT);
};
