import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Play } from "lucide-react";
import { useEffect, useLayoutEffect, useState } from "react";
import MoviePlayer, { ServerId } from "@/components/MoviePlayer";
import SEO from "@/components/SEO";
import InlineAdRow from "@/components/InlineAdRow";
import NativeAd from "@/components/NativeAd";
import ResponsiveScriptAd from "@/components/ResponsiveScriptAd";
import ScaledBannerAd from "@/components/ScaledBannerAd";


import TmdbRow from "@/components/TmdbRow";
import Footer from "@/components/Footer";
import {
  useMovieDetail,
  useMovieSimilar,
  useMovieRecommendations,
  useTrendingMovies,
  usePopularMovies,
  useTopRatedMovies,
} from "@/hooks/useTmdb";
import { img } from "@/lib/tmdb";
import { recordContinue } from "@/components/TmdbContinueRow";
import { recordPersonalizedWatch } from "@/lib/personalization";
import { TmdbItem } from "@/lib/tmdb";

interface CastCredit {
  id: number;
  credit_id?: string;
  name: string;
  profile_path: string | null;
}

const MovieWatchPage = () => {
  const { tmdbId } = useParams<{ tmdbId: string }>();
  const { data } = useMovieDetail(tmdbId);
  const similar = useMovieSimilar(tmdbId);
  const recommended = useMovieRecommendations(tmdbId);
  const trending = useTrendingMovies();
  const popular = usePopularMovies();
  const topRated = useTopRatedMovies();
  const suggestions = ((similar.data && similar.data.length > 0 ? similar.data : recommended.data) || []) as TmdbItem[];
  const cast = ((data?.credits?.cast || []) as CastCredit[]).slice(0, 15);
  const [server, setServer] = useState<ServerId>("cinesrc");

  useLayoutEffect(() => { window.scrollTo(0, 0); }, []);

  useEffect(() => {
    if (data) {
      recordPersonalizedWatch({ id: data.id, type: "movie", title: data.title });
      recordContinue({
        id: data.id, type: "movie", title: data.title,
        poster_path: data.poster_path, backdrop_path: data.backdrop_path, progress: 5,
      });
    }
  }, [data]);

  const year = (data?.release_date || "").slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-[#0d0a0b]">
      <SEO
        title={data ? `Watch ${data.title} – MovieNoir` : "Watch Movie – MovieNoir"}
        description={data?.overview?.slice(0, 160) || "Stream movies in HD on MovieNoir."}
        type="video.movie"
      />
      <div className="mx-auto w-full max-w-[1480px] flex-1">
        <header className="sticky top-0 z-30 mx-2 flex h-12 items-center gap-3 rounded-b-2xl border border-t-0 border-white/[0.07] bg-[#171213]/95 px-3 backdrop-blur-xl md:mx-4 md:rounded-2xl md:border-t">
          <Link to={tmdbId ? `/movie/${tmdbId}` : "/home"} className="-ml-1 rounded-full p-2 transition hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 text-white" />
          </Link>
          <h1 className="truncate text-sm font-semibold tracking-wide text-[#f5e9e7]">{data?.title || "Watch"}</h1>
        </header>

        <div className="mx-auto max-w-[1480px] px-2 pt-3 md:grid md:grid-cols-[150px_minmax(0,1fr)_220px] md:gap-4 md:px-4 md:pt-5 xl:grid-cols-[190px_minmax(0,1fr)_300px] xl:gap-6">
          <aside className="hidden md:block min-w-0">
            <div className="sticky top-16">
              <p className="mb-2 text-[9px] uppercase text-muted-foreground">Sponsored</p>
              <div className="space-y-3 overflow-hidden">
                <NativeAd height={180} desktopHeight={240} />
                <ScaledBannerAd unit="rect" width={190} />
                <NativeAd height={180} desktopHeight={240} />
                <ScaledBannerAd unit="rect" width={190} />
                <NativeAd height={180} desktopHeight={240} />
                <ScaledBannerAd unit="rect" width={190} />
              </div>
            </div>
          </aside>
          <div className="min-w-0">
            <div className="px-3 pt-2 pb-1 md:hidden">
              <ResponsiveScriptAd className="!p-0" />
            </div>
            <div className="w-full overflow-hidden rounded-2xl border border-[#4a3438]/60 bg-[#171213] shadow-[0_16px_50px_rgba(0,0,0,.24)] md:mx-0 md:max-w-none">
              <MoviePlayer
                tmdbId={tmdbId || ""}
                type="movie"
                serverId={server}
                onServerChange={setServer}
                title={data?.title}
                year={year}
                poster={data?.poster_path ? img(data.poster_path, "w500") : null}
                backdrop={data?.backdrop_path ? img(data.backdrop_path, "w780") : null}
                onNext={suggestions[0] ? () => { window.location.href = `/watch/movie/${suggestions[0].id}`; } : undefined}
                nextItem={suggestions[0] ? { title: suggestions[0].title, poster: suggestions[0].poster_path ? img(suggestions[0].poster_path, "w200") : null, subtitle: (suggestions[0].release_date || "").slice(0,4) } : null}
              />
            </div>


            {data && (
              <div className="px-2 pb-5 md:px-0">
                <div className="mt-4 rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#1b1416] to-[#131011] px-4 py-4 shadow-sm md:px-5">
                  <h2 className="text-lg font-bold tracking-tight text-[#fff4f1] sm:text-xl">{data.title}</h2>
                  <p className="mt-1 text-xs text-[#bba9a9]">
                    {year}{data.runtime ? ` · ${data.runtime} min` : ""}
                  </p>
                </div>

                <div className="mt-4 overflow-hidden rounded-2xl"><InlineAdRow count={4} /></div>

                {/* Mobile/tablet: horizontal suggestions. Desktop shows list in sidebar. */}
                <section className="mt-5 rounded-2xl border border-white/[0.06] bg-[#151112] p-4 md:hidden">
                  <h3 className="mb-3 text-sm font-semibold tracking-wide text-[#f7e9e7]">You May Also Like</h3>
                  <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 scrollbar-hide">
                    {suggestions.slice(0, 20).map((m) => (
                      <Link
                        key={m.id}
                        to={`/watch/movie/${m.id}`}
                        className="relative aspect-video w-[140px] flex-shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/5 sm:w-[165px]"
                      >
                        {(m.backdrop_path || m.poster_path) && (
                          <img src={img(m.backdrop_path || m.poster_path, "w300")} alt={m.title} loading="lazy" className="w-full h-full object-cover" />
                        )}
                        <span className="absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-[#d65a7a] shadow-lg">
                          <Play className="w-2.5 h-2.5 text-white fill-white" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>

                {data.overview && (
                  <section className="mt-4 rounded-2xl border border-white/[0.06] bg-[#151112] p-4 sm:p-5">
                    <h3 className="mb-2 text-sm font-semibold tracking-wide text-[#f7e9e7]">Synopsis</h3>
                    <p className="line-clamp-4 text-xs leading-relaxed text-[#c2b2b1] sm:text-[13px]">{data.overview}</p>
                  </section>
                )}

                {cast.length > 0 && (
                  <div className="mt-4 rounded-2xl border border-white/[0.06] bg-[#151112] p-4">
                    <h3 className="mb-3 text-sm font-semibold tracking-wide text-[#f7e9e7]">Cast</h3>
                    <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
                      {cast.map((c) => (
                        <div key={c.credit_id || c.id} className="w-14 flex-shrink-0 text-center">
                          <div className="mx-auto h-12 w-12 overflow-hidden rounded-full bg-white/5 ring-1 ring-white/10">
                            <img src={img(c.profile_path, "w200") || "/placeholder.svg"} alt={c.name} loading="lazy" className="w-full h-full object-cover" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 overflow-hidden rounded-2xl">
                  <InlineAdRow count={4} />
                </div>

                <div className="mt-4 space-y-1">
                  <TmdbRow title="Trending Now" items={trending.data} isLoading={trending.isLoading} type="movie" />
                  <TmdbRow title="Popular Movies" items={popular.data} isLoading={popular.isLoading} type="movie" />
                  <TmdbRow title="Top Rated" items={topRated.data} isLoading={topRated.isLoading} type="movie" ranked />
                </div>

                <div className="mt-4 overflow-hidden rounded-2xl">
                  <InlineAdRow count={4} />
                </div>
              </div>
            )}
          </div>

          {/* Desktop sidebar — YouTube-style suggestions column */}
          <aside className="hidden w-[220px] shrink-0 pt-1 md:block xl:w-[300px]">
            <div className="sticky top-14 space-y-4">
              <div className="overflow-hidden"><ScaledBannerAd unit="banner" width={300} /></div>
              <div className="rounded-2xl border border-white/[0.06] bg-[#151112] p-3">
                <h3 className="mb-3 px-1 text-sm font-semibold tracking-wide text-[#f7e9e7]">Up Next</h3>
                <div className="space-y-2.5">
                  {suggestions.slice(0, 12).map((m) => (
                    <Link
                      key={m.id}
                      to={`/watch/movie/${m.id}`}
                      className="group flex gap-2 rounded-xl p-1.5 transition hover:bg-white/[0.05]"
                    >
                      <div className="relative aspect-video w-[160px] shrink-0 overflow-hidden rounded-xl border border-white/[0.07] bg-white/5">
                        {(m.backdrop_path || m.poster_path) && (
                          <img src={img(m.backdrop_path || m.poster_path, "w300")} alt={m.title} loading="lazy" className="w-full h-full object-cover" />
                        )}
                        <span className="absolute bottom-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-[#d65a7a] opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                          <Play className="w-2.5 h-2.5 text-white fill-white" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs font-semibold leading-snug text-[#f5e9e7] group-hover:text-[#ed91a7]">
                          {m.title}
                        </p>
                        <p className="mt-1 text-[10px] text-[#b5a4a4]">
                          {(m.release_date || "").slice(0, 4)}
                          {m.vote_average ? ` · ★ ${m.vote_average.toFixed(1)}` : ""}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default MovieWatchPage;
