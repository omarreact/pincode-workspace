import { BookOpen } from "lucide-react";
import type { ReactNode } from "react";
import { Page } from "@/components/ui";

type Section = { id: string; title: string; body: ReactNode };

const P = ({ children }: { children: ReactNode }) => <p className="text-sm leading-relaxed text-ink/90">{children}</p>;
const UL = ({ children }: { children: ReactNode }) => <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink/90">{children}</ul>;
const OL = ({ children }: { children: ReactNode }) => <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink/90">{children}</ol>;
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-ink">{children}</strong>;
const Tip = ({ children }: { children: ReactNode }) => (
  <div className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm text-ink/90">
    <span className="font-semibold">Tip: </span>
    {children}
  </div>
);

const SECTIONS: Section[] = [
  {
    id: "start",
    title: "Getting started",
    body: (
      <>
        <P>PINCODE IT Team Workspace is where the team plans projects, tracks tasks, talks, and shares files in one place. Everything you can see depends on your role and the projects you belong to.</P>
        <OL>
          <li>Open the workspace address your administrator gave you and choose <B>Create account</B> (or sign in with GitHub, Google or X).</li>
          <li>Use a work email and a password of at least 12 characters. A longer phrase is better than a short complicated one.</li>
          <li>If you see <B>Waiting for approval</B>, your account exists but an administrator still has to activate it. You can sign out and come back later; nothing is lost.</li>
          <li>Once activated, you land on your <B>Dashboard</B>.</li>
        </OL>
        <Tip>Invited by email? Sign up with the same email address the invitation was sent to and you are activated automatically.</Tip>
      </>
    ),
  },
  {
    id: "profile",
    title: "Your profile",
    body: (
      <>
        <P>Click your name at the bottom of the sidebar to open <B>My profile</B>. Only you can see and change it.</P>
        <UL>
          <li><B>Overview</B>: your open, completed and overdue tasks, hours logged this month, and recent activity.</li>
          <li><B>Details</B>: name, job title, department, phone, location, time zone and a short bio. Use the camera button on your picture to upload a new photo.</li>
          <li><B>Notifications</B>: switch task, mention and file alerts on or off. Changes save instantly.</li>
          <li><B>Security</B>: change your password, see how you sign in, and sign out devices you no longer use.</li>
        </UL>
      </>
    ),
  },
  {
    id: "navigate",
    title: "Finding your way around",
    body: (
      <UL>
        <li>The <B>sidebar</B> groups everything: Projects, Work, Communication, Files, Knowledge, Development and Team. On a phone, open it with the menu button at the top left.</li>
        <li>The <B>search box</B> at the top finds projects, tasks and files. Use <B>+ Task</B> next to it to create a task from anywhere.</li>
        <li>The <B>moon/sun</B> button switches between light and dark mode.</li>
        <li>The <B>bell</B> shows notifications: assignments, mentions, deadlines and access requests.</li>
        <li>Use the collapse button beside the menu to hide the sidebar on a large screen.</li>
      </UL>
    ),
  },
  {
    id: "dashboard",
    title: "Dashboard",
    body: (
      <>
        <P>The dashboard is your summary: project and task counts, overdue items, tasks by status, your assigned tasks, upcoming deadlines, team workload, recent files, discussions and activity.</P>
        <UL>
          <li>Narrow it with the <B>Project</B>, <B>Member</B>, <B>Task status</B> and <B>Due from / Due to</B> filters at the top.</li>
          <li>Numbers always come from real records. An empty card simply means nothing has been recorded yet.</li>
        </UL>
      </>
    ),
  },
  {
    id: "projects",
    title: "Projects and milestones",
    body: (
      <UL>
        <li><B>New project</B> creates a project with a name, status (Planning, Active, On Hold, In Review, Completed, Archived), dates and members.</li>
        <li>Open a project to see its tasks, files, members, discussions and progress. Progress is calculated from completed tasks.</li>
        <li><B>Templates</B> let you start new projects from a proven structure. <B>Archived</B> keeps finished work out of the way without deleting it.</li>
        <li><B>Milestones</B> mark important dates across projects.</li>
        <li>You only see projects you are a member of, unless you are an administrator.</li>
      </UL>
    ),
  },
  {
    id: "tasks",
    title: "Tasks, board, calendar and roadmap",
    body: (
      <>
        <UL>
          <li><B>My Tasks</B> shows what is assigned to you; <B>All Tasks</B> lists everything you can see. Filter by project, status, priority, or type (tasks and bugs).</li>
          <li>Statuses move work along: Backlog, Todo, In Progress, In Review, Testing, Blocked, Completed. Every change is saved at once and written to the task history.</li>
          <li><B>Kanban</B> shows the same tasks as columns; drag a card to change its status.</li>
          <li><B>Calendar</B> places tasks on their due dates. <B>Roadmap</B> shows the timeline across projects.</li>
          <li><B>Bug Tracker</B> is the task list filtered to bugs.</li>
          <li><B>Time Tracking</B> lets you log hours against tasks so reports are accurate.</li>
        </UL>
        <Tip>Mention a teammate in a comment to notify them. Set a due date on every task so it appears in Calendar and deadline reminders.</Tip>
      </>
    ),
  },
  {
    id: "chat",
    title: "Team chat and notes",
    body: (
      <UL>
        <li><B>Google Drive</B> (Profile, Overview): connect your own Google account to save files from the File Manager and received Nearby files into <B>PINCODE Workspace</B> in your Drive, with a share link. The workspace can only see that folder.</li>
        <li><B>Meetings</B> (sidebar) start video or voice calls with up to 8 people, share your screen (desktop browsers), raise a hand and chat during the call. The video and phone buttons in any chat ring that conversation.</li>
        <li><B>Team Chat</B> has public channels, <B>Project Channels</B>, <B>Direct Messages</B> and <B>Announcements</B>.</li>
        <li>Pick a channel on the left, type your message, press Enter to send. Use @name to mention someone.</li>
        <li><B>Knowledge</B> holds Documentation, Technical Notes, SOPs, Decisions and Meeting Notes: write things down once so the whole team can find them.</li>
      </UL>
    ),
  },
  {
    id: "files",
    title: "Files",
    body: (
      <>
        <UL>
          <li><B>File Manager</B> stores files in folders. Upload, rename, star, move, restore from <B>Trash</B>, and see versions and history in <B>File Activity</B>.</li>
          <li>Share a file with specific people or create a share link. Links expire on the date the owner sets.</li>
          <li><B>Shared With Me</B> lists files others gave you access to; <B>Recent</B> and <B>Starred</B> are quick views.</li>
        </UL>
      </>
    ),
  },
  {
    id: "nearby",
    title: "Nearby Share (direct file transfer)",
    body: (
      <>
        <P>Send big files straight to a teammate. The file goes device to device and is never stored on the server. Teammates on the same Wi-Fi connect fastest; teammates on other networks work too, through an encrypted relay when needed.</P>
        <OL>
          <li>You are online for Nearby Share automatically while the workspace is open in any tab; you do not need to be on the Nearby page. A teammate who is online appears under <B>On your network</B> or <B>Online elsewhere</B>.</li>
          <li>Your teammate appears under <B>On your network</B> (same Wi-Fi) or <B>Online elsewhere</B> within a few seconds.</li>
          <li>Click <B>Send file</B> next to their name and choose one or more files.</li>
          <li>They get a pop-up with a sound (and a desktop notification if the tab is in the background). They click <B>Accept</B> and pick where to save it. The progress bar shows the transfer.</li>
          <li>If a transfer fails, click <B>Retry</B>.</li>
        </OL>
        <Tip>Use the speaker icon in the top bar to turn alert sounds on or off and change the volume. Keep both tabs open until the transfer is done (the screen stays awake on supported phones). Someone who is not online appears under Offline; for them, upload to File Manager instead.</Tip>
      </>
    ),
  },
  {
    id: "notepad",
    title: "Notepad and Bangla typing",
    body: (
      <>
        <P>The <B>Notepad</B> (Knowledge group in the sidebar) is your private word processor. Only you can open your notes, and they save automatically a moment after you stop typing.</P>
        <UL>
          <li>Use the toolbar for headings, bold, italic, underline, colours, highlight, alignment, lists, checklists, quotes, links and tables.</li>
          <li>Choose <B>Download</B> to get the note as a PDF, a Word file (.doc), plain text (.txt), Markdown (.md) or a web page (.html).</li>
          <li>The <B>Font</B> menu has six free Bangla fonts: Noto Sans Bengali, Hind Siliguri, Anek Bangla, Baloo Da 2, Noto Serif Bengali and Tiro Bangla.</li>
        </UL>
        <P><B>Bangla typing (Avro style).</B> Click the language button in the toolbar to turn it on. Then type English letters the way the word sounds and Bangla appears as you type: <B>ami</B> becomes আমি, <B>bangla</B> becomes বাংলা and <B>tumi</B> becomes তুমি. A full stop becomes the danda (।), numbers become Bangla digits, and Backspace steps back one letter at a time. Press the backtick key (`) to stop letters from joining together. It works in the title and the note body, and your choice is remembered on this device.</P>
        <Tip>On a phone, Avro-style typing works best with a physical keyboard. On-screen keyboards can use their own Bangla keyboard instead; the Bangla fonts work either way.</Tip>
      </>
    ),
  },
  {
    id: "github",
    title: "GitHub and reports",
    body: (
      <UL>
        <li>Administrators connect repositories under <B>Integrations</B>; commits, pull requests and issues then appear on the dashboard and project pages.</li>
        <li><B>Reports</B> shows figures from tasks, time logs and stored files so managers can review progress at a glance.</li>
      </UL>
    ),
  },
  {
    id: "roles",
    title: "Roles and permissions",
    body: (
      <>
        <UL>
          <li><B>Super Admin</B> and <B>Administrator</B>: manage people, settings, storage, backups and security.</li>
          <li><B>Project Manager</B>: runs projects and assigns work.</li>
          <li><B>Developer</B> and <B>Designer</B>: work on tasks and files in their projects.</li>
          <li><B>Viewer</B>: read-only access to what they are given.</li>
        </UL>
        <P>If you cannot see a project or button you expect, ask an administrator to check your role or add you to the project.</P>
      </>
    ),
  },
  {
    id: "admin",
    title: "For administrators",
    body: (
      <OL>
        <li><B>User Management</B>: activate pending people, invite by email with a role, change roles, deactivate leavers. There must always be at least one active Super Admin.</li>
        <li><B>Storage</B> and <B>Backups</B>: set the storage quota, create and download backups, restore when needed. Test a restore once in a while.</li>
        <li><B>Security & Audit</B>: review who did what and when.</li>
        <li><B>Server Health</B>: confirm the database and storage are responding.</li>
        <li>New sign-ups stay <B>pending</B> until you approve them, so strangers who find the address cannot see any work.</li>
      </OL>
    ),
  },
  {
    id: "security",
    title: "Staying secure",
    body: (
      <UL>
        <li>Use a unique password of 12+ characters, or sign in with GitHub, Google or X.</li>
        <li>Never share your login. Sign out on shared computers with <B>Sign out</B> at the top right.</li>
        <li>You may be asked to complete a quick human check when signing in; this protects the workspace from bots.</li>
        <li>Too many wrong passwords temporarily slow sign-in down. Wait a few minutes and try again.</li>
        <li>The workspace is private and hidden from search engines. Do not post its address publicly.</li>
      </UL>
    ),
  },
  {
    id: "faq",
    title: "Troubleshooting",
    body: (
      <UL>
        <li><B>“Waiting for approval”</B>: an administrator must activate your account.</li>
        <li><B>I keep getting signed out</B>: sessions last 24 hours. Sign in again; remember-my-email keeps typing short.</li>
        <li><B>Page looks stuck or blank</B>: refresh once. If it persists, tell an administrator what you clicked and when.</li>
        <li><B>Nearby Share shows nobody</B>: see the tips in the Nearby Share section.</li>
        <li><B>Forgot my password</B>: ask an administrator to issue a password reset code for you (People → your name), then open the reset page and enter the code with a new password of 12+ characters.</li>
      </UL>
    ),
  },
];

export function HelpPage() {
  return (
    <Page title="Help & guide" lede="How to use the PINCODE IT Team Workspace, from first sign-in to administration.">
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-20 lg:self-start">
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted"><BookOpen className="size-3.5" /> Contents</p>
          <ul className="space-y-1 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a className="block rounded-md px-2 py-1 text-muted hover:bg-surface-2 hover:text-ink" href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-5">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-20 space-y-3 rounded-xl border border-line bg-surface p-5">
              <h2 className="text-base font-semibold text-ink">{s.title}</h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
    </Page>
  );
}
