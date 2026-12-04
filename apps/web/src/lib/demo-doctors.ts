import type { PractitionerDetail, PractitionerListItem } from './types';

/**
 * Lapisan demo dokter (khusus data contoh "Contoh …" yang sudah ada di DB publik).
 *
 * Produk web mengambil nama/foto/video dokter dari API/DB. Untuk peragaan, beberapa slug dokter demo
 * diberi identitas, foto profil, dan "reels" (video pendek) dari berkas statis di `public/demo/`.
 * Ini murni tampilan: tidak ada perubahan skema, kontrak API, atau data produksi. Foto dari API
 * (media yang disetujui) selalu didahulukan; overlay hanya mengisi saat API belum punya media.
 */

export interface DemoReel {
  url: string;
  mime: string;
  caption: string;
  durationSec: number | null;
}

/** Biaya konsultasi peraga, bentuk sama seperti ringkasan tarif pada kartu daftar dokter. */
type DemoConsultation = NonNullable<PractitionerListItem['consultation']>;

interface DemoDoctor {
  /** Nama tampilan yang menggantikan nama data contoh. */
  name: string;
  photo: { square: string; wide: string; alt: string };
  reels: DemoReel[];
  /** Biaya konsultasi peraga (tipe rentang) — hanya mengisi saat API belum punya tarif. */
  consultation: DemoConsultation;
}

/**
 * Tiga prototipe reels edukasi, satu per jenis dokter: gigi (dokter gigi), jantung (penyakit dalam),
 * cuaca (dokter umum). Video dipakai ulang antar dokter demo sesuai spesialisasinya.
 */
const REELS = {
  gigi: { url: '/demo/reels/reel-gigi.mp4', mime: 'video/mp4', caption: 'Sikat 2x sehari saja belum cukup—ini cara merawat gigi yang benar.', durationSec: null },
  jantung: { url: '/demo/reels/reel-jantung.mp4', mime: 'video/mp4', caption: 'Kolesterol tinggi diam-diam membebani jantung—kenali gejalanya sejak dini.', durationSec: null },
  cuaca: { url: '/demo/reels/reel-cuaca.mp4', mime: 'video/mp4', caption: 'Pancaroba bikin gampang drop? Jaga daya tahan tubuh saat cuaca berubah.', durationSec: null },
} as const satisfies Record<string, DemoReel>;

const photo = (file: string, alt: string) => ({ square: `/demo/photos/${file}-sq.jpg`, wide: `/demo/photos/${file}-wide.jpg`, alt });

/** Tarif konsultasi peraga bertipe rentang; verifikasi paling lemah agar tidak tampak terverifikasi. */
const consult = (min: number, max: number): DemoConsultation => ({
  serviceName: 'Konsultasi',
  price: { type: 'rentang', min, max, currency: 'IDR' },
  trust: {
    effectiveFrom: '2026-01-01',
    effectiveTo: null,
    verifiedAt: null,
    verification: 'publik_belum_diverifikasi',
    stale: false,
    source: null,
  },
});

const DEMO_DOCTORS: Record<string, DemoDoctor> = {
  'dr-contoh-arif-nugroho-sp-pd': {
    name: 'dr. Haidar An Nuridy, Sp.PD',
    photo: photo('dr-haidar', 'Foto dr. Haidar An Nuridy'),
    reels: [REELS.jantung, REELS.cuaca],
    consultation: consult(150_000, 250_000),
  },
  'dr-contoh-bima-pratama': {
    name: 'dr. Kevin Mak',
    photo: photo('dr-kevin', 'Foto dr. Kevin Mak'),
    reels: [REELS.cuaca, REELS.jantung],
    consultation: consult(50_000, 90_000),
  },
  'drg-contoh-dewi-lestari': {
    name: 'drg. Gabriella Wu',
    photo: photo('drg-gabriella', 'Foto drg. Gabriella Wu'),
    reels: [REELS.gigi, REELS.cuaca],
    consultation: consult(120_000, 200_000),
  },
};

/** Nama tempat praktik yang menyandang nama lama dokter demo (praktik milik dokter itu sendiri). */
const DEMO_FACILITY_NAMES: Record<string, string> = {
  'praktik-dr-contoh-arif-nugroho-sp-pd': 'Praktik dr. Haidar An Nuridy, Sp.PD',
  'praktik-drg-contoh-dewi-lestari': 'Praktik drg. Gabriella Wu',
};

export function demoDoctor(slug: string): DemoDoctor | null {
  return DEMO_DOCTORS[slug] ?? null;
}

export function demoDoctorHasReels(slug: string): boolean {
  return (DEMO_DOCTORS[slug]?.reels.length ?? 0) > 0;
}

/** Detail dokter + reels overlay. Nama & foto demo hanya mengisi saat API belum menyediakannya. */
export type DoctorDetailView = PractitionerDetail & { reels: DemoReel[] };

export function applyDemoDoctorDetail(p: PractitionerDetail): DoctorDetailView {
  const demo = DEMO_DOCTORS[p.slug];
  if (!demo) return { ...p, reels: [] };
  return {
    ...p,
    name: p.photo ? p.name : demo.name,
    photo: p.photo ?? { url: demo.photo.square, caption: null },
    // Nama praktik milik dokter ini ikut diselaraskan dengan identitas barunya.
    practices: p.practices.map((pr) => {
      const renamed = DEMO_FACILITY_NAMES[pr.facility.slug];
      return renamed ? { ...pr, facility: { ...pr.facility, name: renamed } } : pr;
    }),
    reels: demo.reels,
  };
}

/** Item daftar dengan nama/foto demo bila API belum ada, plus penanda reels. */
export function applyDemoDoctorListItem<T extends PractitionerListItem>(d: T): T & { hasReels: boolean } {
  const demo = DEMO_DOCTORS[d.slug];
  if (!demo) return { ...d, hasReels: false };
  return {
    ...d,
    name: d.photoUrl ? d.name : demo.name,
    photoUrl: d.photoUrl ?? demo.photo.square,
    consultation: d.consultation ?? demo.consultation,
    hasReels: demo.reels.length > 0,
  };
}
