"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil, Share2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadMedia } from "@/lib/supabase/storage";

interface TournamentDetail {
  id: string;
  owner_id: string;
  name: string;
  short_name: string;
  slug: string;
  city: string;
  status: string;
  format_type: string;
  ball_type: string;
  team_count: number;
  default_overs: number;
  start_date: string;
  end_date: string;
  organising_body: string | null;
  description: string | null;
  poster_url: string | null;
}

const TABS = [
  { id: "info", label: "Info" },
  { id: "matches", label: "Matches" },
  { id: "table", label: "Table" },
  { id: "stats", label: "Stats" },
  { id: "squad", label: "Squad" },
  { id: "venues", label: "Venues" },
  { id: "sponsors", label: "Sponsors" },
  { id: "photos", label: "Photos" },
  { id: "videos", label: "Videos" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function getYouTubeId(url: string): string | null {
  const m = url.match(/(?:v=|youtu\.be\/|live\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

async function cropTo4x5(file: File): Promise<File> {
  const img = await createImageBitmap(file);
  const targetRatio = 4 / 5;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (img.width / img.height > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  ctx?.drawImage(img, sx, sy, sw, sh, 0, 0, 640, 800);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.9)
  );
  return new File([blob ?? file], "poster-4x5.jpg", { type: "image/jpeg" });
}

function TournamentContent() {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>(
    (searchParams.get("tab") as TabId) || "info"
  );
  const supabase = createClient();

  function switchTab(tab: TabId) {
    setActiveTab(tab);
    window.history.replaceState(null, "", `/tournaments/${slug}?tab=${tab}`);
  }

  const [tournament, setTournament] = useState<TournamentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [userId, setUserId] = useState<string | null>(null);

  const [teams, setTeams] = useState<Array<{ id: string; name: string; short_code: string }>>([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [players, setPlayers] = useState<Array<{ id: string; team_id: string; name: string; role: string; jersey_number: number | null }>>([]);
  const [matches, setMatches] = useState<Array<{ id: string; status: string; overs: number; match_date: string }>>([]);
  const [matchFilter, setMatchFilter] = useState<"live" | "upcoming" | "completed">("live");
  const [venues, setVenues] = useState<Array<{ id: string; name: string; city: string | null }>>([]);
  const [sponsors, setSponsors] = useState<Array<{ id: string; name: string; logo_url: string; tier: string }>>([]);
  const [officials, setOfficials] = useState<Array<{ id: string; name: string; role: string }>>([]);
  const [photos, setPhotos] = useState<Array<{ id: string; image_url: string; caption: string | null }>>([]);
  const [videos, setVideos] = useState<Array<{ id: string; youtube_url: string; title: string | null }>>([]);

  const [toast, setToast] = useState("");
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editStatus, setEditStatus] = useState("upcoming");

  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [modalVideoId, setModalVideoId] = useState<string | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoTitle, setVideoTitle] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user?.id ?? null);
    });
    loadAll();
  }, [slug]);

  async function loadAll() {
    setLoading(true);
    setErrorMsg("");
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);
    const { data: tData, error: tErr } = await supabase
      .from("tournaments")
      .select(
        "id, owner_id, name, short_name, slug, city, status, format_type, ball_type, team_count, default_overs, start_date, end_date, organising_body, description, poster_url"
      )
      .eq(isUuid ? "id" : "slug", slug)
      .single();

    if (tErr || !tData) {
      setErrorMsg("Tournament not found.");
      setLoading(false);
      return;
    }

    setTournament(tData);
    setEditName(tData.name);
    setEditCity(tData.city);
    setEditStatus(tData.status);

    const [
      { data: tmData },
      { data: mData },
      { data: vData },
      { data: sData },
      { data: oData },
      { data: phData },
      { data: vdData },
    ] = await Promise.all([
      supabase.from("teams").select("id, name, short_code").eq("tournament_id", tData.id),
      supabase.from("matches").select("id, status, overs, match_date").eq("tournament_id", tData.id),
      supabase.from("venues").select("id, name, city").eq("tournament_id", tData.id),
      supabase.from("sponsors").select("id, name, logo_url, tier").eq("tournament_id", tData.id),
      supabase.from("officials").select("id, name, role").eq("tournament_id", tData.id),
      supabase.from("tournament_photos").select("id, image_url, caption").eq("tournament_id", tData.id).order("created_at", { ascending: false }),
      supabase.from("tournament_videos").select("id, youtube_url, title").eq("tournament_id", tData.id).order("created_at", { ascending: false }),
    ]);

    const teamList = tmData ?? [];
    setTeams(teamList);
    if (teamList[0] && !selectedTeamId) setSelectedTeamId(teamList[0].id);

    if (teamList.length > 0) {
      const { data: pData } = await supabase
        .from("players")
        .select("id, team_id, name, role, jersey_number")
        .in(
          "team_id",
          teamList.map((t) => t.id)
        );
      setPlayers(pData ?? []);
    }

    setMatches(mData ?? []);
    setVenues(vData ?? []);
    setSponsors(sData ?? []);
    setOfficials(oData ?? []);
    setPhotos(phData ?? []);
    setVideos(vdData ?? []);
    setLoading(false);
  }

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: tournament?.name ?? "CricSric", url });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await navigator.clipboard?.writeText(url);
    setToast("Link copied to clipboard");
    setTimeout(() => setToast(""), 2500);
  }

  async function handlePosterUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !tournament) return;
    try {
      setToast("Uploading poster...");
      const cropped = await cropTo4x5(file);
      const url = await uploadMedia(cropped, "tournaments");
      const res = await fetch(`/api/tournaments/${tournament.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poster_url: url }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setToast(err.error ?? "Failed to save poster");
        setTimeout(() => setToast(""), 3500);
        return;
      }
      setToast("Poster updated!");
      setTimeout(() => setToast(""), 2500);
      loadAll();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Poster upload failed");
      setTimeout(() => setToast(""), 3500);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!tournament) return;
    await fetch(`/api/tournaments/${tournament.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editName,
        city: editCity,
        status: editStatus,
      }),
    });
    setEditing(false);
    loadAll();
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !tournament) return;
    const url = await uploadMedia(file, "tournaments");
    await supabase.from("tournament_photos").insert({
      tournament_id: tournament.id,
      image_url: url,
      caption: photoCaption || null,
    });
    setPhotoCaption("");
    loadAll();
  }

  async function handleAddVideo(e: React.FormEvent) {
    e.preventDefault();
    if (!videoUrl.trim() || !tournament) return;
    await supabase.from("tournament_videos").insert({
      tournament_id: tournament.id,
      youtube_url: videoUrl.trim(),
      title: videoTitle.trim() || null,
    });
    setVideoUrl("");
    setVideoTitle("");
    loadAll();
  }

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (matchFilter === "live") return ["live", "innings_break"].includes(m.status);
      if (matchFilter === "upcoming") return m.status === "scheduled";
      return ["completed", "abandoned"].includes(m.status);
    });
  }, [matches, matchFilter]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <div className="h-12 animate-pulse rounded-xl bg-slate-900" />
        <div className="h-44 animate-pulse rounded-3xl bg-slate-900" />
        <div className="h-10 animate-pulse rounded-xl bg-slate-900" />
      </div>
    );
  }

  if (errorMsg || !tournament) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-center text-sm text-rose-400">
        {errorMsg || "Tournament not found."}
      </div>
    );
  }

  const isOwner = userId === tournament.owner_id;

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="truncate font-bold">{tournament.name}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
              aria-label="Share"
            >
              <Share2 className="h-4 w-4" />
            </button>
            {isOwner && (
              <button
                onClick={() => setEditing((v) => !v)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#10f473] text-neutral-950 hover:opacity-90"
                aria-label="Edit"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-xl">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        {/* Hero with 4:5 Poster */}
        <section className="flex gap-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-4 sm:gap-6 sm:p-6">
          <div className="relative w-28 shrink-0 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 aspect-[4/5] sm:w-44">
            {tournament.poster_url ? (
              <img
                src={tournament.poster_url}
                alt={tournament.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-2xl font-black text-slate-700">
                {tournament.short_name}
              </div>
            )}
            {isOwner && (
              <label className="absolute bottom-2 right-2 cursor-pointer rounded-full bg-black/75 p-2 text-white hover:bg-black">
                <Upload className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePosterUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="flex flex-col justify-center space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-400">
                {tournament.status}
              </span>
              <span className="text-xs text-slate-400">{tournament.city}</span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight sm:text-3xl">
              {tournament.name}
            </h1>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-300 sm:grid-cols-3">
              <span>Dates: {tournament.start_date} – {tournament.end_date}</span>
              <span>Format: {tournament.format_type.replace("_", " ")}</span>
              <span>Ball: {tournament.ball_type}</span>
              <span>Teams: {teams.length || tournament.team_count}</span>
              {tournament.organising_body && (
                <span>Organiser: {tournament.organising_body}</span>
              )}
            </div>
          </div>
        </section>

        {editing && isOwner && (
          <form
            onSubmit={handleSaveEdit}
            className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5"
          >
            <h2 className="text-sm font-semibold">Edit Tournament</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              />
              <input
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              />
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="draft">Draft</option>
                <option value="upcoming">Upcoming</option>
                <option value="live">Live</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              Save
            </button>
          </form>
        )}

        {/* URL-Synced Tabs */}
        <div className="flex gap-4 overflow-x-auto border-b border-slate-800 text-sm">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => switchTab(t.id)}
              className={`whitespace-nowrap border-b-2 pb-2.5 font-medium transition ${
                activeTab === t.id
                  ? "border-emerald-400 text-emerald-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        {activeTab === "info" && (
          <div className="space-y-4">
            {tournament.description && (
              <p className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-300">
                {tournament.description}
              </p>
            )}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm">
              <div className="font-semibold">Rules</div>
              <p className="mt-1 text-xs text-slate-400">
                {tournament.default_overs} overs per side • {tournament.ball_type} ball
              </p>
            </div>
            {officials.length > 0 && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="mb-2 text-sm font-semibold">Officials</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {officials.map((o) => (
                    <div key={o.id} className="text-xs text-slate-300">
                      {o.name} ({o.role})
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "matches" && (
          <div className="space-y-4">
            <div className="flex gap-2 text-xs">
              {(["live", "upcoming", "completed"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setMatchFilter(f)}
                  className={`rounded-full px-3 py-1 capitalize ${
                    matchFilter === f
                      ? "bg-emerald-500 font-semibold text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            {filteredMatches.length === 0 ? (
              <p className="text-sm text-slate-400">No {matchFilter} matches.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredMatches.map((m) => (
                  <Link
                    key={m.id}
                    href={`/match/${m.id}`}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm hover:border-emerald-500/50"
                  >
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>{m.match_date}</span>
                      <span className="uppercase text-emerald-400">{m.status}</span>
                    </div>
                    <div className="mt-2 font-semibold">{m.overs} Overs Match</div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "table" && (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">P</th>
                  <th className="px-4 py-3">W</th>
                  <th className="px-4 py-3">L</th>
                  <th className="px-4 py-3">Pts</th>
                  <th className="px-4 py-3">NRR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {teams.map((tm) => (
                  <tr key={tm.id}>
                    <td className="px-4 py-3 font-medium">{tm.name}</td>
                    <td className="px-4 py-3 font-mono">0</td>
                    <td className="px-4 py-3 font-mono">0</td>
                    <td className="px-4 py-3 font-mono">0</td>
                    <td className="px-4 py-3 font-mono font-bold">0</td>
                    <td className="px-4 py-3 font-mono">0.000</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "stats" && (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
            Top batters, bowlers, and fielders will appear as matches complete.
          </div>
        )}

        {activeTab === "squad" && (
          <div className="space-y-4">
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
            >
              {teams.map((tm) => (
                <option key={tm.id} value={tm.id}>
                  {tm.name}
                </option>
              ))}
            </select>
            <div className="grid gap-2 sm:grid-cols-2">
              {players
                .filter((p) => p.team_id === selectedTeamId)
                .map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-sm"
                  >
                    <span>{p.name}</span>
                    <span className="text-xs text-slate-400">{p.role}</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {activeTab === "venues" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {venues.length === 0 ? (
              <p className="text-sm text-slate-400">No venues added yet.</p>
            ) : (
              venues.map((v) => (
                <div key={v.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm">
                  <div className="font-semibold">{v.name}</div>
                  {v.city && <div className="text-xs text-slate-400">{v.city}</div>}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "sponsors" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {sponsors.length === 0 ? (
              <p className="text-sm text-slate-400">No sponsors added yet.</p>
            ) : (
              sponsors.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-xs text-slate-400">{s.tier}</span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "photos" && (
          <div className="space-y-4">
            {isOwner && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <input
                  placeholder="Caption (optional)"
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs"
                />
                <label className="cursor-pointer rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950">
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
            )}
            {photos.length === 0 ? (
              <p className="text-sm text-slate-400">No photos yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((ph) => (
                  <button
                    key={ph.id}
                    onClick={() => setLightboxPhoto(ph.image_url)}
                    className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 text-left"
                  >
                    <img src={ph.image_url} alt={ph.caption ?? ""} className="aspect-square w-full object-cover" />
                    {ph.caption && <div className="p-2 text-xs text-slate-300">{ph.caption}</div>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "videos" && (
          <div className="space-y-4">
            {isOwner && (
              <form onSubmit={handleAddVideo} className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <input
                  placeholder="YouTube URL *"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs"
                />
                <input
                  placeholder="Title (optional)"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs"
                />
                <button type="submit" className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950">
                  Add Video
                </button>
              </form>
            )}
            {videos.length === 0 ? (
              <p className="text-sm text-slate-400">No videos yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {videos.map((v) => {
                  const ytId = getYouTubeId(v.youtube_url);
                  return (
                    <button
                      key={v.id}
                      onClick={() => ytId && setModalVideoId(ytId)}
                      className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 text-left"
                    >
                      {ytId && (
                        <img
                          src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                          alt={v.title ?? "Video"}
                          className="aspect-video w-full object-cover"
                        />
                      )}
                      <div className="p-3 text-xs font-semibold">{v.title ?? v.youtube_url}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Lightbox & Video Modal */}
      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <img src={lightboxPhoto} alt="" className="max-h-[90vh] max-w-full rounded-xl" />
        </div>
      )}

      {modalVideoId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="relative w-full max-w-3xl">
            <button
              onClick={() => setModalVideoId(null)}
              className="absolute -top-10 right-0 text-white"
            >
              <X className="h-6 w-6" />
            </button>
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${modalVideoId}?autoplay=1`}
                className="h-full w-full"
                allow="autoplay; encrypted-media"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TournamentPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-400">Loading...</div>}>
      <TournamentContent />
    </Suspense>
  );
}
