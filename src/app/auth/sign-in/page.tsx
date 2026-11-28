import { getCurrentSession, loginUser } from '@/actions/auth';
import SignIn from '@/components/layout/auth/SignIn';
import { getI18n } from '@/i18n/server';
import { redirect } from 'next/navigation';
import zod from 'zod';

const SignInSchema = zod.object({
    email: zod.string().email(),
    password: zod.string().min(5),
})

const SignInPage = async () => {
    const { user } = await getCurrentSession();

    if (user) {
        return redirect('/');
    }

    const action = async (prevState: any, formData: FormData) => {
        "use server";
        const { t } = await getI18n();
        const parsed = SignInSchema.safeParse(Object.fromEntries(formData));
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
        const { user, error } = await loginUser(email, password);
        if(error) {
            return { message: authErrorMessages[error] ?? error };
        } else if(user) {
            return redirect("/");
        }
    }

    return <SignIn action={action} />;
};

export default SignInPage;