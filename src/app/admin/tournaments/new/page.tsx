"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { TournamentWizard } from "@/components/admin/TournamentWizard";

export default function NewTournamentPage() {
  const supabase = createClient();
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session?.user) {
        router.replace("/admin");
      } else {
        setUserId(data.session.user.id);
      }
    });
  }, [router, supabase]);

  if (!userId) {
    return <div className="p-8 text-sm text-slate-400">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-[#090d16] px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
        >
          <span>&larr;</span>
          <span>Back to Manager Console</span>
        </Link>
        <TournamentWizard
          userId={userId}
          onCreated={() => router.push("/admin")}
        />
      </div>
    </div>
  );
}
