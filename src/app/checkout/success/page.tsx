import { getI18n } from "@/i18n/server";
import { redirect } from "next/navigation";
import Stripe from "stripe";

const getCheckoutSession = async (sessionId: string) => {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
                 apiVersion: "2025-08-27.basil"
             });

    return stripe.checkout.sessions.retrieve(sessionId);
}

const CheckoutSuccessPage = async ({ searchParams }: { searchParams: Promise<{ session_id: string }> }) => {

    const { session_id } = await searchParams;

    if(!session_id) {
        redirect('/');
    }

    const [session, { t }] = await Promise.all([getCheckoutSession(session_id), getI18n()]);

    if(!session) {
        redirect("/");
    }

    return (
        <div className='min-h-[60vh] flex items-center justify-center'>
            <div className='max-w-md w-full mx-auto p-6'>
                <div className='bg-white rounded-2xl shadow-xl p-6 text-center'>
                    <div className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
                        <svg className='w-8 h-8 text-green-500' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M5 13l4 4L19 7' />
                        </svg>
                    </div>
                    <h1 className='text-2xl font-bold text-gray-900 mb-2'>{t.checkout.thankYou}</h1>
                    <p className='text-gray-600 mb-6'>
                        {t.checkout.received}
                    </p>
                    <div className='text-sm text-gray-500'>
                        {t.checkout.orderTotal} <span dir='ltr'>{new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: session.currency || 'USD',
                        }).format((session.amount_total || 0) / 100)}</span>
                    </div>
                    <div className='text-sm text-gray-500'>{t.checkout.orderEmail} {session.customer_details?.email}</div>
                </div>
            </div>
        </div>
    );
};

export default CheckoutSuccessPage;