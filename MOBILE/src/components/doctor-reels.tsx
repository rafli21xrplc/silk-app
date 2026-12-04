'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import type { Reel } from '@/lib/photos';
import { t } from '@/messages/id';

/**
 * Reels dokter: baris kartu video tegak (9:16) yang bisa digeser. "Ketuk untuk memutar" — sebelum
 * diketuk hanya poster teks yang tampil, jadi video tidak diunduh dan tidak memperlambat halaman.
 */
export function DoctorReels({ reels, name }: { reels: readonly Reel[]; name: string }) {
  if (reels.length === 0) return null;
  return (
    <ul className="m-0 flex list-none snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {reels.map((reel, i) => (
        <li key={reel.url + i} className="shrink-0 snap-start">
          <ReelCard reel={reel} name={name} />
        </li>
      ))}
    </ul>
  );
}

function ReelCard({ reel, name }: { reel: Reel; name: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className="m-0 w-40">
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-ink">
        {playing ? (
          <video controls autoPlay playsInline preload="auto" className="size-full object-contain" aria-label={reel.caption}>
            <source src={reel.url} type={reel.mime} />
          </video>
        ) : (
          <button type="button" onClick={() => setPlaying(true)} aria-label={t.doctors.playReel(name)} className="group grid size-full place-items-center">
            <span className="absolute inset-0 bg-gradient-to-b from-primary-700 to-primary-900" aria-hidden="true" />
            <span className="relative grid size-12 place-items-center rounded-full bg-white/95 text-primary-700 shadow-lift transition-transform group-active:scale-95">
              <Play className="ml-0.5 size-6 fill-current" aria-hidden="true" />
            </span>
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2.5 text-left text-xs leading-snug font-medium text-white">
              {reel.caption}
            </span>
          </button>
        )}
      </div>
    </figure>
  );
}
