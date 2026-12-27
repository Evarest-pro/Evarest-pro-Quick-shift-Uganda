import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — QuickShift Uganda" },
      { name: "description", content: "What QuickShift Uganda stores about workers and businesses, who can see it, and how to delete your account." },
    ],
  }),
  component: PrivacyPage,
});

const sections: { title: string; body: string[] }[] = [
  {
    title: "What we store",
    body: [
      "Your email address and password (the password is kept by the sign-in service and is never visible to us or to other people).",
      "Your profile: name, area, skills, a short description, an optional photo and, for businesses, the business name.",
      "The shifts you post, the applications and invitations you send or receive, the messages attached to them, and the reviews you write or receive.",
      "Reports you send about another person, and the people you block.",
    ],
  },
  {
    title: "Who can see it",
    body: [
      "Workers can see business profiles and their reviews. Businesses can see worker profiles and their reviews.",
      "Messages are visible only to the worker and the business on that application.",
      "Your email address is not shown to other people.",
    ],
  },
  {
    title: "What we do not do",
    body: ["We do not sell your information, show adverts, or track you across other apps and websites."],
  },
  {
    title: "Deleting your account",
    body: [
      "In the QuickShift phone app, open Profile and choose Delete account. This permanently removes your sign-in, profile, photo, shifts, applications, messages and reviews.",
      "Deletion happens immediately and cannot be undone.",
    ],
  },
];

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-2xl space-y-8 px-5 py-10">
        <header className="space-y-2">
          <Link to="/" className="text-sm font-semibold text-primary">QuickShift Uganda</Link>
          <h1 className="text-3xl font-bold">Privacy</h1>
          <p className="text-muted-foreground">What QuickShift stores, who can see it, and how to delete it.</p>
        </header>
        {sections.map((s) => (
          <section key={s.title} className="space-y-2">
            <h2 className="text-xl font-bold">{s.title}</h2>
            <ul className="list-disc space-y-1 pl-5">
              {s.body.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
