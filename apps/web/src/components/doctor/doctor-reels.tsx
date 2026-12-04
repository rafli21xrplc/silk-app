'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import type { DemoReel } from '@/lib/demo-doctors';
import { t } from '@/messages/id';

/**
 * Reels dokter (USP "kenal dokternya"): baris kartu video tegak (9:16) yang bisa digeser, dengan pola
 * "ketuk untuk memutar" — sebelum diketuk hanya poster teks yang tampil, jadi video tidak diunduh dan
 * tidak memperlambat halaman (LCP).
 */
export function DoctorReels({ reels, name }: { reels: readonly DemoReel[]; name: string }) {
  if (reels.length === 0) return null;
  return (
    <ul className="m-0 flex list-none snap-x gap-4 overflow-x-auto p-0 pb-2 [scrollbar-width:thin]">
      {reels.map((reel, i) => (
        <li key={reel.url + i} className="shrink-0 snap-start">
          <ReelCard reel={reel} name={name} />
        </li>
      ))}
    </ul>
  );
}

function ReelCard({ reel, name }: { reel: DemoReel; name: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className="m-0 w-44 sm:w-48">
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-ink shadow-soft">
        {playing ? (
          <video controls autoPlay playsInline preload="auto" className="size-full object-contain" aria-label={reel.caption}>
            <source src={reel.url} type={reel.mime} />
          </video>
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group grid size-full cursor-pointer place-items-center outline-none focus-visible:shadow-[var(--shadow-focus)]"
            aria-label={t.doctors.playReel(name)}
          >
            <span className="absolute inset-0 bg-gradient-to-br from-primary-700 to-primary-900" aria-hidden="true" />
            <span className="relative grid size-14 place-items-center rounded-full bg-white/95 text-primary-800 shadow-lift transition-transform duration-300 group-hover:scale-105">
              <Play className="ml-1 size-6" fill="currentColor" aria-hidden="true" />
            </span>
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-left text-sm leading-snug font-medium text-white">
              {reel.caption}
            </span>
          </button>
        )}
      </div>
    </figure>
  );
}
