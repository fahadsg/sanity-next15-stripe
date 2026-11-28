import { getCurrentSession, loginUser, registerUser } from '@/actions/auth';
import SignUp from '@/components/layout/auth/SignUp';
import { getI18n } from '@/i18n/server';
import { redirect } from 'next/navigation';
import React from 'react';
import zod from 'zod';

const SignUpSchema = zod.object({
    email: zod.string().email(),
    password: zod.string().min(5),
})

const SignUpPage = async () => {
    const { user } = await getCurrentSession();

    if (user) {
        return redirect('/');
    }

    const action = async (prevState: any, formData: FormData) => {
        'use server';
        const { t } = await getI18n();
        const parsed = SignUpSchema.safeParse(Object.fromEntries(formData));
        if(!parsed.success) {
            return {
                message: t.auth.invalidForm,
            };
        }

        const authErrorMessages: Record<string, string> = {
            'Invalid email or password': t.auth.invalidCredentials,
            'Failed to register user': t.auth.registerFailed,
        };

        const { email, password } = parsed.data;
        const { user, error } = await registerUser(email, password);
        if(error) {
            return { message: authErrorMessages[error] ?? error };
        } else if(user) {
            await loginUser(email, password);
            return redirect("/");
        }
    }

    return <SignUp action={action} />;
};

export default SignUpPage;