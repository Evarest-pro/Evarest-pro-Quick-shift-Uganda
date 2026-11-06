import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { BriefcaseBusiness, Users, UserRound, MapPin, ArrowRight, ShieldCheck, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import shopImage from "@/assets/mbarara-shop.jpg";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QuickShift Uganda — Casual shifts matched by skill" },
      { name: "description", content: "Match informal workers in Mbarara to short shifts using cosine similarity of skills." },
      { property: "og:title", content: "QuickShift Uganda" },
      { property: "og:description", content: "Casual labour matching for Mbarara, Uganda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

export function Header({ right }: { right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
      <div className="mx-auto flex max-w-[960px] items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">Q</span>
          <span className="font-bold">QuickShift <span className="text-primary">Uganda</span></span>
        </Link>
        {right}
      </div>
    </header>
  );
}

function Landing() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate({ to: "/app" }); });
  }, [navigate]);
  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <Header right={<Button asChild variant="ghost" className="min-h-11 text-primary"><Link to="/auth">Sign in</Link></Button>} />
      <main className="fade-in mx-auto max-w-[960px] space-y-6 px-4 pb-10 pt-5">
        <div className="relative isolate overflow-hidden rounded-lg">
          <img src={shopImage} width={1536} height={1024} alt="A worker and shop owner arranging produce in a local grocery shop" className="h-[320px] w-full object-cover sm:h-[380px]" />
          <div className="absolute inset-0 bg-hero-overlay" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-primary-foreground sm:p-8">
            <div className="mb-3 flex items-center gap-2 text-sm"><MapPin className="h-4 w-4" /> Mbarara, Uganda</div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">QuickShift Uganda</h1>
            <p className="mt-2 max-w-sm text-base">Short shifts. Right people. Local opportunities matched to your skills.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Button asChild variant="outline" className="press h-auto min-h-28 justify-between whitespace-normal rounded-lg bg-card p-5 text-left">
            <Link to="/auth" search={{ mode: "signup", role: "business" }}>
              <span><BriefcaseBusiness className="mb-2 text-primary" /><span className="block text-lg font-bold">I'm hiring</span><span className="text-sm text-muted-foreground">Find people for your next shift</span></span><ArrowRight />
            </Link>
          </Button>
          <Button asChild className="press h-auto min-h-28 justify-between whitespace-normal rounded-lg p-5 text-left">
            <Link to="/auth" search={{ mode: "signup", role: "worker" }}>
              <span><UserRound className="mb-2" /><span className="block text-lg font-bold">I'm looking for work</span><span className="text-sm opacity-90">Find a shift that fits your skills</span></span><ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="flex flex-wrap justify-center gap-5 border-t pt-5 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" />Verified profiles</span><span className="flex items-center gap-1.5"><Users className="h-4 w-4" />Skill-based matches</span><span className="flex items-center gap-1.5"><Star className="h-4 w-4" />Shift reviews</span></div>
      </main>
    </div>
  );
}
