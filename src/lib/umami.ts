import umami from '@umami/node';

umami.init({
    websiteId: "57fbb3fb-f5ec-4f0e-b6c2-54c901a44b37", // Your website id
    hostUrl: "https://cloud.umami.is", // URL to your Umami instance
});

export const umamiTrackCheckoutSuccessEvent = async (payload: {
    [key: string]: string | number | Date
}) => {
    await umami.track('checkout_success', payload);
}