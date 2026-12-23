/** Akun dan role (kasir, owner). Satu transaksi Dexie per aksi. */
import { db } from '../db'
import { uid } from '../id'
import { cocokPin, garamBaru, hashPin, PIN_VALID } from '../pin'
import type { Akun, Role } from '../tipe'
import { AksiGagal, sekarang } from './umum'

/** Akun bawaan untuk data baru dan data dari sebelum ada akun. */
export const AKUN_BAWAAN: readonly { nama: string; role: Role; pin: string }[] = [
  { nama: 'Wulan', role: 'kasir', pin: '1234' },
  { nama: 'Pemilik', role: 'owner', pin: '4321' },
]

function buatAkun(o: { nama: string; role: Role; pin: string }): Akun {
  const garam = garamBaru()
  return { id: uid('a-'), nama: o.nama, role: o.role, pinHash: hashPin(o.pin, garam), garam, aktif: true, dibuatPada: sekarang() }
}

/** Isi akun bawaan bila belum ada akun sama sekali (data baru atau terupgrade dari v1). */
export async function pastikanAkun(): Promise<void> {
  const d = db()
  await d.transaction('rw', d.akun, async () => {
    if ((await d.akun.count()) > 0) return
    await d.akun.bulkAdd(AKUN_BAWAAN.map(buatAkun))
  })
}

/** Akun aktif yang PIN-nya cocok, atau undefined. */
export async function masukDenganPin(pin: string): Promise<Akun | undefined> {
  if (!PIN_VALID.test(pin)) return undefined
  return (await db().akun.toArray()).find((a) => a.aktif && cocokPin(pin, a))
}

const namaValid = (nama: string) => {
  const n = nama.trim().replace(/\s+/g, ' ')
  if (!n) throw new AksiGagal('Isi nama akun.')
  if (n.length > 24) throw new AksiGagal('Nama akun paling panjang 24 huruf.')
  return n
}

function pinValid(pin: string, lain: readonly Akun[]) {
  if (!PIN_VALID.test(pin)) throw new AksiGagal('PIN harus 4 angka.')
  if (lain.some((a) => a.aktif && cocokPin(pin, a))) throw new AksiGagal('PIN ini sudah dipakai akun lain.')
}

/** Minimal satu owner aktif supaya panel owner tidak terkunci. */
function wajibAdaOwner(semua: readonly Akun[]) {
  if (!semua.some((a) => a.aktif && a.role === 'owner')) throw new AksiGagal('Harus ada minimal satu owner aktif.')
}

export async function tambahAkun(o: { nama: string; role: Role; pin: string }): Promise<Akun> {
  const d = db()
  return d.transaction('rw', d.akun, async () => {
    const semua = await d.akun.toArray()
    const nama = namaValid(o.nama)
    if (semua.some((a) => a.aktif && a.nama.toLowerCase() === nama.toLowerCase())) throw new AksiGagal(`Akun ${nama} sudah ada.`)
    pinValid(o.pin, semua)
    const a = buatAkun({ ...o, nama })
    await d.akun.add(a)
    return a
  })
}

/**
 * Ubah nama, role, atau status aktif. `olehId` = akun yang sedang masuk.
 * Mengaktifkan lagi akun wajib dengan PIN baru, supaya tidak bentrok dengan PIN akun aktif lain.
 */
export async function ubahAkun(o: { id: string; olehId: string; nama?: string; role?: Role; aktif?: boolean; pin?: string }): Promise<Akun> {
  const d = db()
  return d.transaction('rw', d.akun, async () => {
    const semua = await d.akun.toArray()
    const lama = semua.find((a) => a.id === o.id)
    if (!lama) throw new AksiGagal('Akun tidak ditemukan.')
    if (o.id === o.olehId && o.aktif === false) throw new AksiGagal('Akun yang sedang dipakai tidak bisa dinonaktifkan.')
    if (o.id === o.olehId && o.role === 'kasir') throw new AksiGagal('Role akun yang sedang dipakai tidak bisa diturunkan ke kasir.')
    const nama = o.nama === undefined ? lama.nama : namaValid(o.nama)
    if (semua.some((a) => a.id !== o.id && a.aktif && a.nama.toLowerCase() === nama.toLowerCase())) throw new AksiGagal(`Akun ${nama} sudah ada.`)
    let baru: Akun = { ...lama, nama, role: o.role ?? lama.role, aktif: o.aktif ?? lama.aktif }
    if (baru.aktif && !lama.aktif) {
      if (!o.pin) throw new AksiGagal('Isi PIN baru untuk mengaktifkan lagi akun ini.')
      pinValid(o.pin, semua.filter((a) => a.id !== o.id))
      const garam = garamBaru()
      baru = { ...baru, garam, pinHash: hashPin(o.pin, garam) }
    }
    wajibAdaOwner(semua.map((a) => (a.id === o.id ? baru : a)))
    await d.akun.put(baru)
    return baru
  })
}

export async function gantiPin(o: { id: string; pin: string }): Promise<void> {
  const d = db()
  await d.transaction('rw', d.akun, async () => {
    const semua = await d.akun.toArray()
    const a = semua.find((x) => x.id === o.id)
    if (!a) throw new AksiGagal('Akun tidak ditemukan.')
    pinValid(o.pin, semua.filter((x) => x.id !== o.id))
    const garam = garamBaru()
    await d.akun.update(a.id, { garam, pinHash: hashPin(o.pin, garam) })
  })
}
