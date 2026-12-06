import { useState } from 'react';
import { ArrowLeft, LogIn, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '@/api/client';

const inputClass = 'w-full rounded-xl border border-stone/20 bg-linen px-3 py-2.5 text-forest outline-none transition-colors placeholder:text-stone/60 focus:border-harvest focus:ring-2 focus:ring-harvest/10';

// Customer sign-in only. Admins sign in at /admin. An admin who signs in
// here still works: the menu then shows an "Admin" link.
export default function Login() {
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsSubmitting(true);
    try {
      if (isRegistering) {
        const result = await authApi.customerRegister(form.name, form.email, form.password);
        if (result.needsConfirmation) {
          setNotice(`Nearly done! We've sent an email to ${form.email}. Click the link in it to finish creating your account, then sign in here.`);
          setIsRegistering(false);
          setForm((current) => ({ ...current, password: '' }));
          return;
        }
        navigate('/');
      } else {
        await authApi.customerLogin(form.email, form.password);
        navigate('/');
      }
    } catch (submitError) {
      setError(submitError?.message || 'We could not sign you in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-linen px-5 py-10 text-forest">
      <section className="w-full max-w-md rounded-3xl border border-stone/15 bg-white p-6 shadow-sm sm:p-8">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-stone transition-colors hover:text-harvest"><ArrowLeft className="h-4 w-4" /> Back to storefront</Link>
        <div className="mb-7"><div className="mb-4 inline-flex rounded-full bg-harvest/10 p-3 text-harvest-dark"><UserRound className="h-6 w-6" /></div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-harvest">Pegasus accounts</p><h1 className="mt-2 font-heading text-3xl font-extrabold">{isRegistering ? 'Create your account' : 'Welcome back'}</h1><p className="mt-2 text-sm text-stone">Sign in to manage your orders and enjoy a faster shop.</p></div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {isRegistering && <label className="block"><span className="mb-1.5 block text-sm font-medium">Full name</span><input required name="name" value={form.name} onChange={updateField} className={inputClass} placeholder="Your name" /></label>}
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span><input required type="email" name="email" autoComplete="email" value={form.email} onChange={updateField} className={inputClass} placeholder="you@example.com" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Password</span><input required type="password" name="password" autoComplete={isRegistering ? 'new-password' : 'current-password'} minLength={isRegistering ? 8 : undefined} value={form.password} onChange={updateField} className={inputClass} placeholder="Your password" /></label>
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}
          <button disabled={isSubmitting} type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-harvest px-5 py-3 text-sm font-semibold text-linen transition-colors hover:bg-harvest-dark disabled:cursor-not-allowed disabled:opacity-60"><LogIn className="h-4 w-4" /> {isSubmitting ? 'Please wait...' : isRegistering ? 'Create account' : 'Sign in'}</button>
          {isRegistering && <p className="text-center text-xs text-stone">We use your details only for your account and orders. See our <Link to="/privacy" className="underline hover:text-harvest">privacy statement</Link>.</p>}
        </form>

        <button type="button" onClick={() => { setIsRegistering((current) => !current); setError(''); setNotice(''); }} className="mt-5 w-full text-center text-sm font-semibold text-harvest-dark hover:text-harvest">{isRegistering ? 'Already have an account? Sign in' : 'New here? Create an account'}</button>
      </section>
    </div>
  );
}