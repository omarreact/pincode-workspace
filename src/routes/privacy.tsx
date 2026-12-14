import { createFileRoute, Link } from "@tanstack/react-router";
import { BrandLockup } from "@/components/brand";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy · PINCODE IT Workspace" }] }),
  component: PrivacyPage,
});

const UPDATED = "14 December 2026";
const CONTACT = "farukkhanone@gmail.com";

function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <Link to="/login" className="inline-block"><BrandLockup /></Link>
      <h1 className="mt-10 text-3xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted">PINCODE IT Workspace · team.pincodeit.com · Last updated {UPDATED}</p>

      <div className="mt-8 space-y-7 text-[15px] leading-7">
        <section>
          <h2 className="text-lg font-semibold">What this is</h2>
          <p className="mt-2">PINCODE IT Workspace is the private internal workspace of PINCODE IT. It is used only by the team members and invited collaborators of PINCODE IT. This policy explains what we store about you and why.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold">What we collect</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Account details: your name, email address, job title, department and profile photo.</li>
            <li>Sign-in details: a securely hashed password if you use one, and your two-factor settings if you turn them on. If you sign in with Google or GitHub we receive only your name, email address and profile photo from that provider. We never see your Google or GitHub password.</li>
            <li>Work content you create inside the workspace, such as projects, tasks, notes and messages.</li>
            <li>Basic security records, such as active sessions and sign-in activity, used to keep accounts safe.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold">How we use it</h2>
          <p className="mt-2">We use this information only to sign you in, show your profile to your teammates, run the workspace features, send workspace emails such as the welcome message, and protect the service against abuse. We do not sell your information and we do not use it for advertising.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Who can see it</h2>
          <p className="mt-2">Your profile is visible to other members of the workspace. Workspace administrators can manage accounts. Your own profile data is only editable by you and by administrators.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Services we rely on</h2>
          <p className="mt-2">The workspace is hosted on Vercel and stores data in a Neon Postgres database. Cloudflare Turnstile protects sign-in forms from bots, and Google and GitHub provide optional sign-in. Email, when enabled, is sent through an email delivery provider. These providers process data only to run those services for us.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Keeping and deleting data</h2>
          <p className="mt-2">We keep your account for as long as you are part of the team. When you leave, an administrator can remove your account. To ask for a copy of your data or for it to be deleted, write to us at the address below.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Contact</h2>
          <p className="mt-2">Questions about this policy: <a className="underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
        </section>
      </div>
    </main>
  );
}
