"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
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
  const [savedProfile, setSavedProfile] = useState<ProfileFormValues | null>(null);
  const [editing, setEditing] = useState(false);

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
        if (data && data.name && data.phone) {
          const prof = { name: data.name, phone: data.phone };
          setSavedProfile(prof);
          reset(prof);
        } else {
          setEditing(true);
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
    setSavedProfile(values);
    setEditing(false);
    onSaved();
  }

  if (savedProfile && !editing) {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-emerald-400">
            Manager Profile
          </div>
          <div className="mt-1 text-base font-bold text-white">
            {savedProfile.name}
          </div>
          <div className="text-xs text-slate-400">{savedProfile.phone}</div>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
          title="Edit profile"
        >
          <Pencil className="h-3.5 w-3.5" />
          <span>Edit</span>
        </button>
      </div>
    );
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
