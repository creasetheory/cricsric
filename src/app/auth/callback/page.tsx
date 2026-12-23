"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  useEffect(() => {
    const code = searchParams.get("code");
    const next = searchParams.get("next") ?? "/";

    if (!code) {
      router.replace("/admin?error=auth_failed");
      return;
    }

    supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) {
        router.replace(`/admin?error=${encodeURIComponent(error.message)}`);
      } else {
        router.replace(next);
      }
    });
  }, [router, searchParams, supabase]);

  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">
      Completing sign-in...
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">
          Completing sign-in...
        </div>
      }
    >
      <CallbackHandler />
    </Suspense>
  );
}
