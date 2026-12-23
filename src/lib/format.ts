/** Format angka dan rupiah. Uang selalu bilangan bulat rupiah (PRD 4.2). */
export const angka = (n: number) => String(Math.abs(Math.trunc(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** Rp88.000, minus memakai tanda minus (U+2212), bukan strip. */
export const rp = (n: number) => (n < 0 ? '−' : '') + 'Rp' + angka(n)

/** 88.000 tanpa Rp, dengan minus bila negatif. */
export const ribuan = (n: number) => (n < 0 ? '−' : '') + angka(n)

/** Nomor antrian tiga digit: 7 menjadi 007. */
export const nomor = (n: number) => String(n).padStart(3, '0')
