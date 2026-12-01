import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Copy, Download, ShieldCheck, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import SEO from "@/components/SEO";

const STORAGE_KEY = "movienoir-apk-share-progress";
const SHARE_MESSAGE = "Hey! 👋 I've been using this site for a while to watch and download movies free and I thought I'd share it with you today, it's called Movienoir and you can watch movies, series, anime and even live TV there and download to watch offline too with no annoying pop-ups, thought you might enjoy it too 😊 here is the\nOfficial Link: https://movienoir.site/";

const platforms = [
  { name: "WhatsApp", url: `https://wa.me/?text=${encodeURIComponent(SHARE_MESSAGE)}` },
  { name: "Instagram", url: "https://www.instagram.com/direct/inbox/", pasteMessage: true },
  { name: "Facebook", url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent("https://movienoir.site")}&quote=${encodeURIComponent(SHARE_MESSAGE)}` },
  { name: "X", url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(SHARE_MESSAGE)}` },
  { name: "Threads", url: `https://www.threads.net/intent/post?text=${encodeURIComponent(SHARE_MESSAGE)}` },
  { name: "Telegram", url: `https://t.me/share/url?url=${encodeURIComponent("https://movienoir.site")}&text=${encodeURIComponent(SHARE_MESSAGE)}` },
  { name: "Discord", url: "https://discord.com/channels/@me", pasteMessage: true },
];

const getSavedProgress = () => {
  if (typeof window === "undefined") return 0;
  const saved = Number(window.localStorage.getItem(STORAGE_KEY));
  return Number.isFinite(saved) ? Math.min(5, Math.max(0, saved)) : 0;
};

const DownloadApkPage = () => {
  const [shareCount, setShareCount] = useState(getSavedProgress);
  const [copied, setCopied] = useState(false);
  const pendingShare = useRef(false);
  const leftPage = useRef(false);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, String(shareCount));
  }, [shareCount]);

  useEffect(() => {
    const completeShareOnReturn = () => {
      if (!pendingShare.current || !leftPage.current) return;
      pendingShare.current = false;
      leftPage.current = false;
      setShareCount((current) => Math.min(5, current + 1));
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") leftPage.current = true;
      else completeShareOnReturn();
    };
    const handleBlur = () => {
      if (pendingShare.current) leftPage.current = true;
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", completeShareOnReturn);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", completeShareOnReturn);
    };
  }, []);

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_MESSAGE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const openPlatform = (url: string) => {
    if (shareCount >= 5) return;
    pendingShare.current = true;
    leftPage.current = false;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <AppLayout>
      <SEO title="Download MovieNoir APK" description="Invite five friends to MovieNoir and unlock the Android app download." />

      <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-16">
        <section className="rounded-3xl border border-border/60 bg-card/90 p-6 shadow-2xl shadow-black/20 backdrop-blur sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl bg-primary/15 p-3 text-primary">
              <Smartphone className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">MovieNoir Android APK</p>
              <p className="text-xs text-muted-foreground">Direct installer for supported Android devices</p>
            </div>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Invite five friends to MovieNoir</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Invite five people to check out the site using the platform you prefer. Your app download unlocks here.</p>

          <div className="mt-6 rounded-2xl border border-border/50 bg-background/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-foreground">Invite progress</p>
              <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">{shareCount} / 5</p>
            </div>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Share progress"
              aria-valuemin={0}
              aria-valuemax={5}
              aria-valuenow={shareCount}
            >
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${shareCount * 20}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-muted-foreground" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => <span key={index}>{index + 1}</span>)}
            </div>
          </div>

          {shareCount < 5 ? (
            <>
              <div className="mt-6 rounded-2xl border border-border/50 bg-background/50 p-4">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Your invite</p>
                <p className="mt-2 text-sm leading-6 text-foreground">{SHARE_MESSAGE}</p>
                <button
                  type="button"
                  onClick={copyMessage}
                  className="mt-3 inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy invite"}
                </button>
              </div>

              <div className="mt-6">
                <p className="mb-3 text-sm font-semibold text-foreground">Choose where to invite</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {platforms.map((platform) => (
                    <button
                      key={platform.name}
                      type="button"
                      onClick={() => openPlatform(platform.url)}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition hover:border-primary/60 hover:bg-muted"
                    >
                      {platform.name}
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">When you return from a platform, invite progress advances by one. Instagram and Discord open their official inboxes; paste the copied invite there. This page can’t verify whether a message was sent.</p>
              </div>
            </>
          ) : (
            <div className="mt-6 rounded-2xl border border-primary/30 bg-primary/10 p-5">
              <h2 className="text-lg font-semibold text-foreground">Your five invites are complete</h2>
              <p className="mt-1 text-sm text-muted-foreground">Download the Android installer below.</p>
              <a
                href={`${import.meta.env.BASE_URL}apk/movienoir%20%282%29.apk`}
                download
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 sm:w-auto"
              >
                <Download className="h-4 w-4" />
                Download APK
              </a>
            </div>
          )}

          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0" />
            <span>Install from Settings &gt; Security &gt; Unknown sources if your device blocks APK installs.</span>
          </div>

          <div className="mt-6 text-sm text-muted-foreground">
            <Link to="/install" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              Open the install guide <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
    </AppLayout>
  );
};

export default DownloadApkPage;
