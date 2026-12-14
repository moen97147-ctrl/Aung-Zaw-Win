import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ASSETS, SEED_PROJECTS } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { listProjects } from '../services/api';
import type { Project, ProjectCategory } from '../types/models';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

const CATEGORIES: ('all' | ProjectCategory)[] = [
  'all',
  'residential',
  'commercial',
  'industrial',
  'off_grid',
  'hybrid',
  'backup',
];

export function ProjectsPage() {
  const { lang, t } = useApp();
  const [projects, setProjects] = useState<Project[]>(
    SEED_PROJECTS.map((p) => ({ ...p, createdAt: null, updatedAt: null }))
  );
  const [filter, setFilter] = useState<'all' | ProjectCategory>('all');
  const [selected, setSelected] = useState<Project | null>(null);
  const [galleryIdx, setGalleryIdx] = useState(0);

  useEffect(() => {
    listProjects(true)
      .then((rows) => {
        if (rows.length > 0) setProjects(rows);
      })
      .catch(() => {});
  }, []);

  const visible = filter === 'all' ? projects : projects.filter((p) => p.category === filter);

  return (
    <>
      <SeoHead
        title={`${t.home.projectsTitle} | XING TAI Solar Service Center`}
        description={t.home.projectsSubtitle}
      />

      <section className="bg-[#F5F7FA] border-b border-[#102D50]/10 py-10 sm:py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-[#2391FF]">{t.home.projectsKicker}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold text-[#102D50] tracking-tight">
            {t.home.projectsTitle}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#102D50]/70 max-w-2xl leading-relaxed">
            {t.home.projectsSubtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 border-b border-[#102D50]/10">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === cat
                  ? 'bg-[#102D50] text-white'
                  : 'bg-[#F5F7FA] text-[#102D50]/75 hover:bg-[#EDF2F7]'
              }`}
            >
              {cat === 'all' ? t.common.all : t.projectCategory[cat]}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="mt-10 p-10 bg-[#F5F7FA] rounded-xl text-center text-sm text-[#102D50]/70">
            {t.common.noResults}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-7">
            {visible.map((proj) => (
              <article
                key={proj.id}
                onClick={() => {
                  setSelected(proj);
                  setGalleryIdx(0);
                }}
                className="group cursor-pointer bg-white border border-[#102D50]/12 rounded-xl overflow-hidden hover:border-[#2391FF]/50 transition-all"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <ResilientImage
                    src={proj.coverImage}
                    alt={getLocalized(proj.title, lang)}
                    fit={
                      proj.coverImage === ASSETS.projectHteewunWall ||
                      proj.coverImage === ASSETS.projectTanaiRoom ||
                      proj.coverImage === ASSETS.projectShadawngBocRoom
                        ? 'contain'
                        : 'cover'
                    }
                    containerClassName="w-full h-full"
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 sm:p-6">
                  <p className="text-xs text-[#102D50]/60">
                    {t.projectCategory[proj.category]} ·{' '}
                    <span className="font-mono tabular-nums text-[#2391FF] font-semibold">
                      {proj.capacity}
                    </span>{' '}
                    · <span className="font-mono">{proj.installationDate}</span>
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-[#102D50] group-hover:text-[#2391FF] transition-colors">
                    {getLocalized(proj.title, lang)}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#102D50]/65 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#2391FF]" />
                    {getLocalized(proj.location, lang)}
                  </p>
                  <p className="mt-3 text-sm text-[#102D50]/75 leading-relaxed line-clamp-3">
                    {getLocalized(proj.description, lang)}
                  </p>
                  <p className="mt-4 pt-4 border-t border-[#102D50]/10 text-xs font-semibold text-[#102D50]">
                    {getLocalized(proj.metrics, lang)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Project Lightbox Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B203A]/75 backdrop-blur-xs"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white border-b border-[#102D50]/10 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4">
              <h3 className="text-sm sm:text-base font-bold text-[#102D50] truncate">
                {getLocalized(selected.title, lang)}
              </h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t.common.close}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F5F7FA] shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-5">
              {(() => {
                const imgs = selected.gallery?.length ? selected.gallery : [selected.coverImage];
                const cur = imgs[galleryIdx] || selected.coverImage;
                return (
                  <>
                    <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[#102D50]/10">
                      <ResilientImage
                        src={cur}
                        alt={getLocalized(selected.title, lang)}
                        fit={cur.includes('/assets/aistudio/') ? 'contain' : 'cover'}
                        containerClassName="w-full h-full"
                      />
                    </div>
                    {imgs.length > 1 && (
                      <div className="flex gap-2.5 overflow-x-auto pb-1">
                        {imgs.map((img, i) => (
                          <button
                            key={`${img}-${i}`}
                            type="button"
                            onClick={() => setGalleryIdx(i)}
                            className={`w-24 aspect-[4/3] rounded-lg overflow-hidden border shrink-0 cursor-pointer ${
                              galleryIdx === i ? 'border-[#2391FF] ring-2 ring-[#2391FF]/25' : 'border-[#102D50]/15'
                            }`}
                          >
                            <ResilientImage
                              src={img}
                              alt={`Gallery ${i + 1}`}
                              fit={img.includes('/assets/aistudio/') ? 'contain' : 'cover'}
                              containerClassName="w-full h-full"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}

              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#102D50]/70">
                <span>
                  {t.common.category}: <strong className="text-[#102D50]">{t.projectCategory[selected.category]}</strong>
                </span>
                <span>
                  {t.common.capacity}: <strong className="font-mono text-[#2391FF]">{selected.capacity}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#2391FF]" />
                  {getLocalized(selected.location, lang)}
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-[#2391FF]" />
                  {selected.installationDate}
                </span>
              </div>

              <p className="text-sm text-[#102D50]/80 leading-relaxed whitespace-pre-line">
                {getLocalized(selected.description, lang)}
              </p>

              <div className="p-4 bg-[#F5F7FA] rounded-lg text-sm font-medium text-[#102D50]">
                {getLocalized(selected.metrics, lang)}
              </div>

              <div className="flex justify-end">
                <Link
                  to={`/quote?type=system_quote&capacity=${encodeURIComponent(
                    selected.capacity
                  )}&message=${encodeURIComponent(`Similar project to: ${selected.title.en}`)}`}
                  className="w-full sm:w-auto h-10 px-5 inline-flex items-center justify-center text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
                >
                  {t.common.requestQuote}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
