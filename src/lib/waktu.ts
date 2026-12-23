/** Waktu dan tanggal usaha di zona Asia/Jakarta (UTC+7, tanpa DST). Waktu disimpan epoch ms. */

const OFFSET = 7 * 60 * 60 * 1000
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

const geser = (epoch: number) => new Date(epoch + OFFSET)
const dua = (n: number) => String(n).padStart(2, '0')

/** YYYY-MM-DD di Jakarta. */
export const tanggalJakarta = (epoch: number) => geser(epoch).toISOString().slice(0, 10)

/** Jam 0 sampai 23 di Jakarta. */
export const jamJakarta = (epoch: number) => geser(epoch).getUTCHours()

/** "09.52" */
export const formatJam = (epoch: number) => {
  const d = geser(epoch)
  return `${dua(d.getUTCHours())}.${dua(d.getUTCMinutes())}`
}

/** Epoch ms untuk tanggal Jakarta dan jam:menit tertentu. */
export function epochJakarta(tanggal: string, jam = 0, menit = 0): number {
  return Date.parse(`${tanggal}T${dua(jam)}:${dua(menit)}:00+07:00`)
}

export function tambahHari(tanggal: string, n: number): string {
  const d = new Date(`${tanggal}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

const dariTanggal = (tanggal: string) => new Date(`${tanggal}T00:00:00Z`)

/** "Rabu, 23 Desember 2026" */
export function formatTanggal(tanggal: string): string {
  const d = dariTanggal(tanggal)
  return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/** "23 Des" */
export function formatTanggalPendek(tanggal: string): string {
  const d = dariTanggal(tanggal)
  return `${d.getUTCDate()} ${BULAN_PENDEK[d.getUTCMonth()]}`
}

/** "Rabu, 23 Desember 2026, 09.52" */
export const formatWaktuPanjang = (epoch: number) => `${formatTanggal(tanggalJakarta(epoch))}, ${formatJam(epoch)}`

/** Menit sejak `dari` (dibulatkan ke bawah). */
export const menitSejak = (dari: number, sekarang: number) => Math.max(0, Math.floor((sekarang - dari) / 60_000))

/** "Rabu, 23 Desember" */
export function formatTanggalTanpaTahun(tanggal: string): string {
  const d = dariTanggal(tanggal)
  return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]}`
}

/** "20 Desember" */
export function formatTanggalBulan(tanggal: string): string {
  const d = dariTanggal(tanggal)
  return `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]}`
}

/** "17 sampai 23 Desember 2026", bulan dan tahun ditulis sekali bila sama. */
export function formatRentang(awal: string, akhir: string): string {
  const a = dariTanggal(awal)
  const b = dariTanggal(akhir)
  const ekor = `${BULAN[b.getUTCMonth()]} ${b.getUTCFullYear()}`
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${a.getUTCDate()} ${BULAN[a.getUTCMonth()]} ${a.getUTCFullYear()} sampai ${b.getUTCDate()} ${ekor}`
  if (a.getUTCMonth() !== b.getUTCMonth()) return `${a.getUTCDate()} ${BULAN[a.getUTCMonth()]} sampai ${b.getUTCDate()} ${ekor}`
  return `${a.getUTCDate()} sampai ${b.getUTCDate()} ${ekor}`
}
