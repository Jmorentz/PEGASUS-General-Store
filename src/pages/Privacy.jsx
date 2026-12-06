import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { STORE } from '@/lib/storeInfo';

// Plain-language privacy statement (New Zealand Privacy Act 2020).
// Change UPDATED when the wording changes.
const UPDATED = '6 December 2026';

function H2({ children }) {
  return <h2 className="mt-10 mb-3 font-heading text-2xl font-bold text-forest">{children}</h2>;
}
function P({ children }) {
  return <p className="mb-3 leading-relaxed text-forest/90">{children}</p>;
}
function Bullets({ items }) {
  return (
    <ul className="mb-3 list-disc space-y-2 pl-6 leading-relaxed text-forest/90">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}
const B = ({ children }) => <strong className="font-semibold text-forest">{children}</strong>;

export default function Privacy() {
  return (
    <div className="min-h-screen bg-linen px-5 py-10 text-forest">
      <article className="mx-auto max-w-3xl rounded-3xl border border-stone/15 bg-white p-6 shadow-sm sm:p-10">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-stone transition-colors hover:text-harvest">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-harvest">Your privacy</p>
        <h1 className="mt-2 font-heading text-3xl font-extrabold sm:text-4xl">Privacy statement</h1>
        <p className="mt-2 mb-6 text-sm text-stone">Last updated {UPDATED}</p>

        <P>{STORE.name} is a local store at {STORE.address}. This page explains, in plain words, what personal information this website collects, why, and what you can do about it. We follow New Zealand&apos;s Privacy Act 2020.</P>
        <P><B>In short:</B> we only ask for what we need to handle your order or answer your message. We never sell your details, and we don&apos;t send marketing emails.</P>

        <H2>What we collect</H2>
        <Bullets items={[
          <><B>When you place a Click &amp; Collect order:</B> your name, phone number and email, what you ordered, when you&apos;ll collect it and any note you add.</>,
          <><B>When you create an account:</B> your name, email address and password. Your password is stored scrambled (encrypted), so nobody at the store can see it.</>,
          <><B>When you use the message form:</B> your name, email address and message. It comes to us by email and isn&apos;t kept on the website.</>,
          <><B>When you use the chat assistant:</B> the questions you type. We don&apos;t save chats. Please don&apos;t type personal details such as your phone number into it.</>,
        ]} />
        <P>You don&apos;t have to give us your details, but we need your name, phone number and email to take a Click &amp; Collect order. You can always order in person at the store instead.</P>
        <P>Customers pay at the counter. This website never asks for or stores card or bank details.</P>

        <H2>Why we collect it</H2>
        <Bullets items={[
          'To prepare your order and have it ready when you come in.',
          "To email you about your order: that we've received it, that it's ready, or that it's been cancelled.",
          'To phone you if there is a problem with your order.',
          'To reply to your messages.',
          'So you can sign in, see your past orders and have your details filled in next time.',
        ]} />
        <P>We don&apos;t use your details for anything else, and we don&apos;t sell or share them with anyone for marketing.</P>

        <H2>Who helps us run the website</H2>
        <P>Like most small businesses, we use a few trusted online services. They handle your information only to provide these services to us. Their computers are outside New Zealand, so your information may be stored or processed overseas.</P>
        <Bullets items={[
          <><B>Supabase</B> stores orders and customer accounts.</>,
          <><B>Resend</B> sends the order emails.</>,
          <><B>Cloudflare</B> runs the website and the chat assistant.</>,
        ]} />
        <P>The weather in the footer comes from Open-Meteo. Like any website you visit, these services see your device&apos;s internet address, but they don&apos;t get your name or contact details from us.</P>

        <H2>Cookies</H2>
        <P>We don&apos;t use advertising or tracking cookies. If you sign in, your browser remembers it so you stay signed in until you sign out.</P>

        <H2>How long we keep it</H2>
        <P>We keep order records for as long as we need them to run the store, for example for our own records and accounts. Your account stays until you ask us to remove it. When we remove an account, past orders stay in our records.</P>

        <H2>Seeing, correcting or deleting your information</H2>
        <P>You can ask to see the personal information we hold about you, and ask us to correct it or delete your account. If you have an account, you can see your orders under <B>My Account</B> after signing in.</P>
        <P>To ask, phone us on <a href={STORE.phoneHref} className="font-semibold text-harvest-dark hover:text-harvest">{STORE.phone}</a>, talk to us in the store, or use the message form on the <Link to="/" className="font-semibold text-harvest-dark hover:text-harvest">home page</Link>. We&apos;ll respond as soon as we can, and within 20 working days.</P>

        <H2>Concerns</H2>
        <P>If you&apos;re worried about how we&apos;ve handled your information, please talk to us first. If you&apos;re still not happy, you can contact the Office of the Privacy Commissioner at <a href="https://www.privacy.org.nz" target="_blank" rel="noreferrer" className="font-semibold text-harvest-dark hover:text-harvest">privacy.org.nz</a>.</P>

        <H2>Changes to this statement</H2>
        <P>If we change how we handle your information, we&apos;ll update this page and the date at the top.</P>
      </article>
    </div>
  );
}
