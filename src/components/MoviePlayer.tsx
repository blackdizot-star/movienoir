import { useState, useEffect, useRef } from "react";
import { RefreshCw, Maximize, WifiOff, CloudDownload, Plus, Check, Download, Share2, ChevronDown, CircleHelp, X } from "lucide-react";
import { Link } from "react-router-dom";
import { createPortal } from "react-dom";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { isDownloaded } from "@/lib/offlineDownloads";
import PlayerBrandLoader from "@/components/PlayerBrandLoader";
import { isInMyList, toggleMyList } from "@/hooks/useMyList";

export type ServerId =
  | "cinesrc" | "nova" | "vale" | "smashystreams" | "dumpo"
  | "vidbolt" | "vidcore" | "vidnest" | "vidlink" | "vidsrcme" | "filmu";

type ServerDef = {
  id: ServerId; label: string; protected?: boolean;
  url: (id: string, type: "movie" | "tv", s: number, e: number) => string;
};
type ScreenOrientationWithLock = ScreenOrientation & {
  lock?: (orientation: "landscape") => Promise<void>;
  unlock?: () => void;
};
const q = "?theme=9b5cff";
const path = (origin: string, theme = true) => (id: string, type: "movie" | "tv", s: number, e: number) =>
  (type === "tv" ? `${origin}/tv/${id}/${s}/${e}` : `${origin}/movie/${id}`) + (theme ? q : "");

export const PLAYER_SERVERS: ServerDef[] = [
  { id: "cinesrc", label: "CineSrc (Protected)", protected: true, url: path("https://cinesrc.st/embed") },
  { id: "nova", label: "Nova (Protected)", protected: true, url: path("https://moviesapi.to") },
  { id: "vale", label: "Vale (Protected)", protected: true, url: path("https://vidzen.fun") },
  { id: "smashystreams", label: "SmashyStreams (Protected)", protected: true,
    url: (id, t, s, e) => t === "tv" ? `https://embed.smashystream.com/tv/${id}?s=${s}&e=${e}` : `https://embed.smashystream.com/movie/${id}` },
  { id: "dumpo", label: "Dumpo (Protected)", protected: true, url: path("https://dulo.mov/watch", false) },
  { id: "vidbolt", label: "VidBolt", url: path("https://vidbolt.xyz") },
  { id: "vidcore", label: "Crimson", url: path("https://vidcore.io") },
  { id: "vidnest", label: "Helix", url: path("https://vidnest.fun") },
  { id: "vidlink", label: "Astra", url: path("https://vidlink.pro") },
  { id: "vidsrcme", label: "Ironclad", url: path("https://vidsrcme.ru/embed") },
  { id: "filmu", label: "Lumen", url: path("https://embed.filmu.in") },
];

const embedUrl = (server: ServerId, tmdbId: string, type: "movie" | "tv", season: number, episode: number) =>
  (PLAYER_SERVERS.find((s) => s.id === server) || PLAYER_SERVERS[0]).url(tmdbId, type, season, episode);

interface Props {
  tmdbId: string;
  type?: "movie" | "tv";
  season?: number;
  episode?: number;
  serverId?: ServerId;
  onServerChange?: (id: ServerId) => void;
  title?: string;
  year?: string;
  poster?: string | null;
  backdrop?: string | null;
  onPrev?: () => void;
  onNext?: () => void;
  nextItem?: { title: string; poster?: string | null; subtitle?: string } | null;
}

const MoviePlayer = ({
  tmdbId,
  type = "movie",
  season = 1,
  episode = 1,
  serverId,
  onServerChange,
  title,
  year,
  poster,
  backdrop,
}: Props) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [serverPickerOpen, setServerPickerOpen] = useState(false);
  const [internalServer, setInternalServer] = useState<ServerId>("cinesrc");
  const server = serverId ?? internalServer;
  const containerRef = useRef<HTMLDivElement>(null);
  const online = useOnlineStatus();
  const [savedOffline, setSavedOffline] = useState(false);
  const adDone = true;
  const watchlistId = `${type}-${tmdbId}`;
  const [noAds, setNoAds] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(() => isInMyList(watchlistId));

  useEffect(() => {
    setInWatchlist(isInMyList(`${type}-${tmdbId}`));
  }, [tmdbId, type, season, episode]);

  useEffect(() => {
    if (!serverPickerOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setServerPickerOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [serverPickerOpen]);

  const isProtected = !!PLAYER_SERVERS.find((x) => x.id === server)?.protected;
  const sandboxed = noAds || isProtected;
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: title || "Watch", url });
      else await navigator.clipboard.writeText(url);
    } catch { /* ignore */ }
  };
  const goDownload = () => { window.location.href = `/download/${type}/${tmdbId}${type === "tv" ? `/${season}/${episode}` : ""}`; };
  const src = embedUrl(server, tmdbId, type, season, episode);

  const pickServer = (id: ServerId) => {
    setInternalServer(id);
    onServerChange?.(id);
  };

  const toggleWatchlist = () => {
    if (!title) return;
    const added = toggleMyList({
      id: watchlistId,
      title,
      thumbnail: poster || backdrop || "",
      channel: year || (type === "tv" ? "TV Show" : "Movie"),
      views: "",
      duration: "",
    });
    setInWatchlist(added);
  };

  useEffect(() => {
    let active = true;
    isDownloaded(`${type}-${tmdbId}`).then((d) => active && setSavedOffline(d));
    return () => {
      active = false;
    };
  }, [type, tmdbId]);

  useEffect(() => {
    setLoading(true);
    setError(false);
    const t = setTimeout(() => setLoading(false), 6000);
    return () => clearTimeout(t);
  }, [src, attempt]);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen?.();
        try {
          const o = screen.orientation as ScreenOrientationWithLock | undefined;
          if (o?.lock) await o.lock("landscape").catch(() => {});
        } catch {
          /* ignore */
        }
      } else {
        try {
          (screen.orientation as ScreenOrientationWithLock | undefined)?.unlock?.();
        } catch {
          /* ignore */
        }
        await document.exitFullscreen?.();
      }
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "Escape" && document.fullscreenElement) {
        document.exitFullscreen?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!online && !savedOffline) {
    return (
      <div className="w-full bg-background">
        <div className="relative w-full aspect-video overflow-hidden flex flex-col items-center justify-center gap-3 px-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-foreground/5">
            <WifiOff className="h-6 w-6 text-foreground/70" />
          </div>
          <p className="text-foreground text-sm font-semibold">You're offline</p>
          <p className="text-muted-foreground text-xs max-w-xs leading-relaxed">
            Connect to the internet to stream this title — or download titles while
            online to watch them anytime.
          </p>
          <Link
            to="/my-downloads"
            className="mt-1 inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[11px] font-semibold text-primary-foreground bg-primary"
          >
            <CloudDownload className="h-3.5 w-3.5" /> Go to Downloads
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-background">
      <div
        ref={containerRef}
        tabIndex={-1}
        className="relative w-full aspect-video overflow-hidden bb-player-shell outline-none bg-black"
      >
        {adDone && (
          <iframe
            key={`${src}-${attempt}`}
            src={src}
            title={title || "Player"}
            className="absolute inset-0 w-full h-full border-0 bg-black"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            {...(sandboxed ? { sandbox: "allow-scripts allow-same-origin allow-forms allow-presentation allow-storage-access-by-user-activation" } : {})}
            allowFullScreen
            referrerPolicy="origin"
            onLoad={() => setLoading(false)}
            onError={() => setError(true)}
          />
        )}


        {adDone && loading && !error && <PlayerBrandLoader variant="loading" label="Loading stream…" />}

        {error && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center bg-black">
            <img src={`${import.meta.env.BASE_URL}logo-compact.png`} alt="MovieNoir" className="h-14 w-14 rounded-xl" />
            <p className="text-white text-sm font-semibold tracking-wide">Stream unavailable</p>
            <p className="text-white/55 text-[10.5px] max-w-xs leading-relaxed">
              Try another source below.
            </p>
            <button
              onClick={() => setAttempt((a) => a + 1)}
              className="flex items-center gap-1.5 text-white text-[11px] px-3 py-1.5 rounded-md font-semibold bg-primary"
            >
              <RefreshCw className="w-3 h-3" /> Try again
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 bg-card px-2 py-2 sm:gap-2 sm:px-3">
        <button
          type="button"
          aria-pressed={noAds}
          onClick={() => setNoAds((v) => !v)}
          className={`h-8 shrink-0 whitespace-nowrap rounded-full px-2.5 sm:px-3 text-[11px] font-semibold transition ${noAds ? "bg-primary text-primary-foreground" : "bg-primary/15 text-primary ring-1 ring-primary/50 animate-pulse shadow-[0_0_14px_hsl(var(--primary)/0.7)]"}`}
        >
          {noAds ? "Ads off" : "Turn off ads"}
        </button>
        <div className="order-2 flex w-full items-center gap-1.5 border-t border-border/50 pt-2 sm:order-none sm:ml-1 sm:w-auto sm:border-0 sm:pt-0">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={serverPickerOpen}
            aria-controls="bb-server-picker"
            onClick={() => setServerPickerOpen((open) => !open)}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-[#47383a] bg-[#21191a] px-2.5 text-[10px] font-semibold text-[#f4e9e7] transition hover:border-[#d65a7a]/70 hover:bg-[#2b2022] sm:px-3 sm:text-xs"
          >
            <CircleHelp className="h-3.5 w-3.5 text-[#e78aa0]" />
            Not playing?
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={serverPickerOpen}
            aria-controls="bb-server-picker"
            onClick={() => setServerPickerOpen((open) => !open)}
            className="inline-flex h-8 max-w-[55%] items-center gap-1 rounded-full border border-[#47383a] bg-[#21191a] px-2.5 text-[10px] font-semibold text-[#f4e9e7] transition hover:border-[#d65a7a]/70 hover:bg-[#2b2022] sm:px-3 sm:text-xs"
          >
            <span className="truncate">{PLAYER_SERVERS.find((source) => source.id === server)?.label || "Server"}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#c2adaf]" />
          </button>
        </div>
        <div className="order-3 ml-auto flex shrink-0 items-center gap-1 sm:order-none sm:gap-1.5">
          <button type="button" title="Download" aria-label="Download" onClick={goDownload} className="group flex shrink-0 flex-row items-center text-[10px] font-medium text-muted-foreground transition active:scale-95 sm:w-auto sm:h-9 sm:flex-row sm:gap-1.5 sm:rounded-full sm:bg-secondary sm:px-3 sm:text-[12px] sm:font-semibold sm:text-foreground sm:ring-1 sm:ring-border/60 sm:hover:bg-primary sm:hover:text-primary-foreground sm:hover:ring-primary">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30 group-active:bg-primary group-active:text-primary-foreground sm:h-auto sm:w-auto sm:rounded-none sm:bg-transparent sm:text-current sm:ring-0"><Download className="h-4 w-4" /></span>
            <span className="hidden sm:inline">Download</span>
          </button>
          <button type="button" title="Full screen" aria-label="Full screen" onClick={toggleFullscreen} className="group flex shrink-0 flex-row items-center text-[10px] font-medium text-muted-foreground transition active:scale-95 sm:w-auto sm:h-9 sm:flex-row sm:gap-1.5 sm:rounded-full sm:bg-secondary sm:px-3 sm:text-[12px] sm:font-semibold sm:text-foreground sm:ring-1 sm:ring-border/60 sm:hover:bg-primary sm:hover:text-primary-foreground sm:hover:ring-primary">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30 group-active:bg-primary group-active:text-primary-foreground sm:h-auto sm:w-auto sm:rounded-none sm:bg-transparent sm:text-current sm:ring-0"><Maximize className="h-4 w-4" /></span>
            <span className="hidden sm:inline">Fullscreen</span>
          </button>
          <button type="button" title="Share" aria-label="Share" onClick={share} className="group flex shrink-0 flex-row items-center text-[10px] font-medium text-muted-foreground transition active:scale-95 sm:w-auto sm:h-9 sm:flex-row sm:gap-1.5 sm:rounded-full sm:bg-secondary sm:px-3 sm:text-[12px] sm:font-semibold sm:text-foreground sm:ring-1 sm:ring-border/60 sm:hover:bg-primary sm:hover:text-primary-foreground sm:hover:ring-primary">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30 group-active:bg-primary group-active:text-primary-foreground sm:h-auto sm:w-auto sm:rounded-none sm:bg-transparent sm:text-current sm:ring-0"><Share2 className="h-4 w-4" /></span>
            <span className="hidden sm:inline">Share</span>
          </button>
          <button type="button" title={inWatchlist ? "Remove from watchlist" : "Add to watchlist"} aria-label={inWatchlist ? "Remove from watchlist" : "Add to watchlist"} onClick={toggleWatchlist} className="group flex shrink-0 flex-row items-center text-[10px] font-medium text-muted-foreground transition active:scale-95 sm:w-auto sm:h-9 sm:flex-row sm:gap-1.5 sm:rounded-full sm:bg-secondary sm:px-3 sm:text-[12px] sm:font-semibold sm:text-foreground sm:ring-1 sm:ring-border/60 sm:hover:bg-primary sm:hover:text-primary-foreground sm:hover:ring-primary">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30 group-active:bg-primary group-active:text-primary-foreground sm:h-auto sm:w-auto sm:rounded-none sm:bg-transparent sm:text-current sm:ring-0">{inWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</span>
            <span className="hidden sm:inline">Watchlist</span>
          </button>
        </div>
      </div>
      <p className="bg-[#171314] px-3 pb-3 text-[10.5px] leading-snug text-[#b8a8a8] sm:px-4">For no redirects, turn on "Turn off ads". If the video doesn't play, turn it off to keep enjoying your show.</p>
      {serverPickerOpen && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setServerPickerOpen(false);
          }}
        >
          <section
            id="bb-server-picker"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bb-server-picker-title"
            className="relative my-auto w-full max-w-[560px] overflow-hidden rounded-[24px] border border-[#493a3d] bg-[#111018] text-white shadow-[0_24px_100px_rgba(0,0,0,0.65)]"
          >
            <div className="absolute inset-0 pointer-events-none opacity-40" aria-hidden="true">
              <span className="absolute left-[12%] top-8 h-1 w-1 rounded-full bg-white shadow-[0_0_10px_3px_rgba(255,255,255,.55)]" />
              <span className="absolute right-[19%] top-[28%] h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_12px_4px_rgba(255,255,255,.5)]" />
              <span className="absolute bottom-[18%] left-[34%] h-1 w-1 rounded-full bg-white shadow-[0_0_10px_3px_rgba(255,255,255,.45)]" />
            </div>
            <div className="relative p-4 sm:p-6">
              <div className="flex justify-end">
                <button
                  type="button"
                  aria-label="Close server list"
                  onClick={() => setServerPickerOpen(false)}
                  className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.07] text-white/70 transition hover:bg-white/[0.13] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mx-auto max-w-xl text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-sky-300">Playback help</p>
                <h2 id="bb-server-picker-title" className="mt-2 text-lg font-bold tracking-tight sm:text-xl">
                  {title ? `${title} isn't playing?` : "Having trouble playing?"}
                </h2>
                <p className="mt-2 text-sm text-slate-300 sm:text-base">Wait a little longer, or switch servers and try again.</p>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(() => {
                  const suggested = PLAYER_SERVERS.find((source) => source.id !== server) || PLAYER_SERVERS[0];
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          pickServer(suggested.id);
                          setServerPickerOpen(false);
                        }}
                        className="min-h-[64px] rounded-2xl border border-sky-300/50 bg-blue-500 px-3.5 py-2.5 text-left transition hover:bg-blue-400"
                      >
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-white/80">Recommended</span>
                        <span className="mt-1 block text-base font-bold">Try {suggested.label.replace(/ \(Protected\)/, "")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setServerPickerOpen(false)}
                        className="min-h-[64px] rounded-2xl border border-white/10 bg-white/[0.045] px-3.5 py-2.5 text-left transition hover:bg-white/[0.08]"
                      >
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Continue</span>
                        <span className="mt-1 block text-base font-bold">Keep waiting</span>
                      </button>
                    </>
                  );
                })()}
              </div>

              <div className="mt-3.5 grid max-h-[min(38vh,300px)] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                {PLAYER_SERVERS.map((source) => {
                  const isCurrent = server === source.id;
                  return (
                    <button
                      key={source.id}
                      type="button"
                      aria-pressed={isCurrent}
                      onClick={() => {
                        pickServer(source.id);
                        setServerPickerOpen(false);
                      }}
                      className={`min-h-[60px] rounded-2xl border px-3 py-2.5 text-left transition sm:px-3.5 ${
                        isCurrent
                          ? "border-blue-400/70 bg-blue-500/15 text-white"
                          : "border-white/10 bg-white/[0.035] text-slate-200 hover:border-white/20 hover:bg-white/[0.075]"
                      }`}
                    >
                      <span className="block truncate text-[13px] font-bold sm:text-sm">{source.label.replace(/ \(Protected\)/, "")}</span>
                      <span className={`mt-1 block text-[11px] ${isCurrent ? "text-blue-200" : "text-slate-400"}`}>
                        {isCurrent ? "Current server" : "Switch server"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </div>
  );
};

export default MoviePlayer;
