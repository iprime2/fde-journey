// /privacy (design spec 5 and 8, v0.6 text): public, no sign-in, the same page for everyone.
// Signed-out visitors reach it from /login; waitlisted users from /waitlist; everyone else from
// Settings. Static: nothing here reads the session or the database.
//
// Numbers here are checked facts tied to their source (design spec 5, "Numbers on the page"): the
// 6-hour restore history is Neon's history_retention_seconds (21,600) on the production project.
// Vercel publishes no log retention for Hobby, so the page gives none. The owner-access sentence
// was approved by the owner as written on 2026-11-26, its M10 addition ("… job applications or
// learning log") with M10-DESIGN on 2026-12-09, and its M12 addition ("… learning log or weekly
// plan") with M12-DESIGN on 2026-12-10: change it only with their approval.
import type { Metadata } from "next";
import Link from "next/link";
import { CenteredPage } from "@/components/CenteredPage";
import { formatDate } from "@/lib/dates";
import { GITHUB_NEW_ISSUE_URL } from "@/lib/links";

export const metadata: Metadata = { title: "Privacy" };

/**
 * The date the wording last changed, not the build date (design spec 5, "Last updated"). Change it
 * in the same commit as any change to the text, and set it to the launch date when it goes live.
 */
const LAST_UPDATED = "2026-12-10";

const LINK = "text-accent underline underline-offset-2 [overflow-wrap:anywhere]";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-2">
      <h2 className="type-title">{title}</h2>
      {children}
    </section>
  );
}

function List({ children }: { children: React.ReactNode }) {
  return <ul className="grid list-disc gap-1 pl-5 marker:text-muted">{children}</ul>;
}

export default function PrivacyPage() {
  return (
    <CenteredPage wide>
      <article className="type-body grid max-w-[34em] gap-6">
        <header className="grid gap-1.5">
          <h1 className="type-display">Privacy</h1>
          <p className="type-small text-muted">Last updated {formatDate(LAST_UPDATED)}.</p>
        </header>

        <Section title="In short">
          <List>
            <li>FDE Journey keeps your GitHub profile and the progress you record, so you can track your journey.</li>
            <li>Nothing is sold, shared or used for ads.</li>
            <li>Admins see counts and dates, and what you suggest to them; never your notes, links, Weekly notes, job applications, learning log, weekly plan or email address.</li>
            <li>You can download or delete your data at any time in Settings.</li>
          </List>
        </Section>

        <Section title="What's stored">
          <List>
            <li>
              From GitHub, when you sign in: your name, profile picture, username, email address, and your GitHub account
              number (it stays the same if you rename your account).
            </li>
            <li>
              What you add: what you mark done and when, the items you star or mark in progress and when, your notes and
              links, your Weekly notes, which sections you
              show, your weekly goal if you set one, your time zone if you choose one, and the papers, books and learning
              resources you suggest. The app also notes when you first saw the welcome tour, and nothing else about it.
            </li>
            <li>
              Job applications, if you use Jobs: the company, role, posting link, where you found it, stage, the dates
              you applied and your next step is due, your next step and notes, and each change of stage with its date.
              The optional contact line may hold someone else&apos;s name or profile link: only you can see it, and
              it&apos;s deleted with the application.
            </li>
            <li>
              Learning log, if you use it: the topics you add (name, linked item, when you first learned it, how sure you
              feel, notes, and when each is next due for revision), each revision&apos;s date, result (Good, Shaky or
              Missed), optional score and one-line note, your weak areas, your current focus, and whether you or a Claude
              session added each one. The questions and your answers to them are never stored.
            </li>
            <li>
              Weekly plan, if you use it: the entries you plan for each week (an item from the app, or a short task you
              type), each entry&apos;s day and note, whether a task is done, when an entry was moved to a later week, and
              whether you or a Claude session added it. The classes, revisions and job steps shown beside them aren&apos;t
              stored again.
            </li>
            <li>
              Activity: a record of each change you make (which item, what kind of change, and when). It never includes
              the text of a note.
            </li>
            <li>
              Sign-ins: when each sign-in started and ends, and the browser and internet (IP) address used. These keep
              you signed in and help stop misuse. They&apos;re deleted when the sign-in ends or your account is deleted.
            </li>
            <li>
              Claude export keys, if you create any: a scrambled form of each key (the key itself can&apos;t be read back
              from it), when it was created, when it was last used, and whether it can add to your learning log.
            </li>
            <li>
              Scaler course: whether and when you unlocked it. If you type a wrong access code, that a wrong try happened
              and when, never what you typed.
            </li>
            <li>If you&apos;re on the waitlist: when you joined.</li>
            <li>
              Admin actions about you: if an admin lets you in, suspends or reactivates you, or makes you an admin, that
              action and its date are recorded.
            </li>
          </List>
        </Section>

        <Section title="Where it's stored">
          <List>
            <li>The database is hosted by Neon, in Singapore.</li>
            <li>
              The app runs on Vercel, in Singapore. Vercel keeps server logs of requests to the app for a short time and
              deletes them on its own schedule. These logs record page addresses, which can include what you typed in a
              search box. The app never writes your notes, links, job applications, learning log, weekly plan, email address or keys to
              them.
            </li>
            <li>Everything travels over encrypted connections (HTTPS).</li>
          </List>
        </Section>

        <Section title="Notifications on your devices">
          <p>
            If you turn on notifications in Settings, your browser gives FDE Journey a push subscription: a private web
            address and two keys that let the app send notices to that browser, through a delivery service run by the
            browser&apos;s maker (such as Google, Apple or Mozilla). The app stores the subscription, a device name such
            as &ldquo;Chrome on Mac&rdquo;, when you turned it on and when a notice last got through. It uses them only to
            tell you about new reading and learning resources, and each notice is encrypted, so the delivery service
            can&apos;t read it. Turning notifications off, removing the device in Settings or deleting your account
            deletes all of it at once. Admins never see it.
          </p>
        </Section>

        <Section title="Who can see it">
          <List>
            <li>You.</li>
            <li>
              Admins, on the admin pages: your name, profile picture and username; whether your account is active,
              waitlisted or suspended; when you signed up and were last active; how many items you&apos;ve marked done in
              each section; and, in the audit log, the admin actions about you and any wrong Scaler access codes you
              tried. Admins who manage content also see what you suggest, with your name and username, so they can decide
              whether to add it. Other learners never see it, and anything added from it doesn&apos;t say who suggested
              it. Never your notes, links, Weekly notes, job applications, learning log, weekly plan, time zone or email address.
            </li>
            <li>
              Anyone you give one of your Claude export keys to (for example a Claude session): your ticks, stars, what&apos;s
              in progress, notes, links,
              section choices, weekly goal, time zone, job applications (without their contact line) and, while they&apos;re
              on, your learning log and weekly plan, until you revoke the key in Settings. A key you allowed to add to your learning log
              can also add topics, revision results and weak areas, and set your current focus; it can&apos;t delete or
              change anything else.
            </li>
            <li>
              The owner runs FDE Journey and its database, so they can reach everything stored, including notes. They
              only do that to keep the app running or to fix a problem, and they don&apos;t read your notes, links,
              Weekly notes, job applications, learning log or weekly plan.
            </li>
          </List>
        </Section>

        <Section title="What isn't done with it">
          <List>
            <li>Nothing is sold or shared with anyone.</li>
            <li>No ads, and no tracking cookies. The only cookie keeps you signed in.</li>
            <li>No email is sent. Your email address is stored because GitHub shares it, and it isn&apos;t used for anything else.</li>
          </List>
        </Section>

        <Section title="Download or delete your data">
          <List>
            <li>
              Download: Settings → &ldquo;Download my data&rdquo; gives you your GitHub profile details, ticks, stars,
              what&apos;s in progress, notes,
              links, Weekly notes, section choices, weekly goal, time zone, activity history, the devices you get
              notifications on (each one&apos;s name and the date you added it), your suggestions, your job
              applications with their stage history, your learning log (topics with their revisions, weak areas and
              current focus), and your weekly plan, as a JSON file (a plain text format other apps can read).
            </li>
            <li>
              Delete: Settings → &ldquo;Delete my account&rdquo; removes your account, progress, notes, activity,
              settings, suggestions, job applications, learning log, weekly plan, export keys, notification devices and sign-ins at once. Anything already added to
              the app from your suggestions stays, without your name. The audit log keeps its entries, but they show
              &ldquo;a deleted account&rdquo; instead of your name.
            </li>
            <li>
              Neon keeps a restore history of the database for 6 hours, so for up to 6 hours after you delete your
              account it could still be brought back from there. After that, it&apos;s gone.
            </li>
            <li>On the waitlist: &ldquo;Leave the waitlist&rdquo; deletes your account too.</li>
          </List>
        </Section>

        <Section title="Questions">
          <p>
            Open an issue on the project&apos;s GitHub page. Issues are public, so don&apos;t include your email address or
            anything private. You don&apos;t need to ask before downloading or deleting your data; you can do both
            yourself in Settings.
          </p>
          <p>
            <a href={GITHUB_NEW_ISSUE_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
              Open an issue on GitHub
              <span aria-hidden="true"> ↗</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </Section>

        <p>
          <Link href="/" className={LINK}>
            Back to FDE Journey
          </Link>
        </p>
      </article>
    </CenteredPage>
  );
}
