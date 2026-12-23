"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { profileSchema, type ProfileFormValues } from "@/lib/schemas/forms";

interface ProfileStepProps {
  userId: string;
  email?: string;
  onSaved: () => void;
}

export function ProfileStep({ userId, email, onSaved }: ProfileStepProps) {
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", phone: "" },
  });

  useEffect(() => {
    supabase
      .from("profiles")
      .select("name, phone")
      .eq("id", userId)
      .single()
      .then(({ data }) => {
        if (data) {
          reset({ name: data.name ?? "", phone: data.phone ?? "" });
        }
      });
  }, [userId, reset]);

  async function onSubmit(values: ProfileFormValues) {
    setSaving(true);
    setErrorMsg("");
    const { error } = await supabase.from("profiles").upsert({
      id: userId,
      name: values.name,
      phone: values.phone,
      email: email ?? null,
    });
    setSaving(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    onSaved();
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5"
    >
      <div>
        <h2 className="text-lg font-semibold">Manager Profile</h2>
        <p className="text-xs text-slate-400">
          Required before creating tournaments. Phone numbers are private and never shown publicly.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-lg bg-rose-500/10 p-2.5 text-xs text-rose-400">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-slate-300">Name *</label>
          <input
            {...register("name")}
            placeholder="Your full name"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-rose-400">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-300">Phone *</label>
          <input
            {...register("phone")}
            placeholder="+91 98765 43210"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-rose-400">{errors.phone.message}</p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save Profile"}
      </button>
    </form>
  );
}
