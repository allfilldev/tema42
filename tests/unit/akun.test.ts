/** Akun, role, dan PIN (Milestone 1). */
import Dexie from 'dexie'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import { buatDb, db, gantiDb, NAMA_DB } from '@/lib/db'
import { AksiGagal, gantiPin, masukDenganPin, pastikanAkun, tambahAkun, ubahAkun } from '@/lib/aksi'
import { cocokPin, hashPin, sha256 } from '@/lib/pin'
import { bolehBuka } from '@/content/akses'

let pabrik: IDBFactory

beforeEach(async () => {
  pabrik = new IDBFactory()
  gantiDb(buatDb({ indexedDB: pabrik, IDBKeyRange }))
  await db().open()
})

describe('pin', () => {
  it('sha256 sesuai vektor uji standar', () => {
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(sha256('a'.repeat(1000))).toBe('41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3')
  })

  it('hash bergaram: PIN sama dengan garam berbeda menghasilkan hash berbeda', () => {
    expect(hashPin('1234', 'a')).not.toBe(hashPin('1234', 'b'))
    expect(cocokPin('1234', { garam: 'a', pinHash: hashPin('1234', 'a') })).toBe(true)
    expect(cocokPin('1235', { garam: 'a', pinHash: hashPin('1234', 'a') })).toBe(false)
  })
})

describe('akun', () => {
  it('akun bawaan: kasir 1234 dan owner 4321, sekali saja', async () => {
    await pastikanAkun()
    await pastikanAkun()
    expect(await db().akun.count()).toBe(2)
    expect(await masukDenganPin('1234')).toMatchObject({ nama: 'Wulan', role: 'kasir' })
    expect(await masukDenganPin('4321')).toMatchObject({ nama: 'Pemilik', role: 'owner' })
    expect(await masukDenganPin('0000')).toBeUndefined()
    // PIN tidak tersimpan apa adanya.
    expect(JSON.stringify(await db().akun.toArray())).not.toContain('1234')
  })

  it('PIN harus 4 angka dan unik di antara akun aktif', async () => {
    await pastikanAkun()
    await expect(tambahAkun({ nama: 'Rani', role: 'kasir', pin: '123' })).rejects.toThrow('PIN harus 4 angka.')
    await expect(tambahAkun({ nama: 'Rani', role: 'kasir', pin: '1234' })).rejects.toThrow('PIN ini sudah dipakai akun lain.')
    await expect(tambahAkun({ nama: 'wulan', role: 'kasir', pin: '5678' })).rejects.toThrow('Akun wulan sudah ada.')
    const rani = await tambahAkun({ nama: ' Rani  Putri ', role: 'kasir', pin: '5678' })
    expect(rani.nama).toBe('Rani Putri')
    expect((await masukDenganPin('5678'))?.id).toBe(rani.id)
  })

  it('minimal satu owner aktif, dan akun yang sedang dipakai tidak bisa dinonaktifkan atau diturunkan', async () => {
    await pastikanAkun()
    const owner = (await masukDenganPin('4321'))!
    const kasir = (await masukDenganPin('1234'))!
    await expect(ubahAkun({ id: owner.id, olehId: owner.id, aktif: false })).rejects.toThrow('sedang dipakai')
    await expect(ubahAkun({ id: owner.id, olehId: owner.id, role: 'kasir' })).rejects.toThrow('diturunkan')
    // Owner lain menurunkan satu-satunya owner: ditolak.
    await expect(ubahAkun({ id: owner.id, olehId: kasir.id, role: 'kasir' })).rejects.toThrow('minimal satu owner aktif')
    await expect(ubahAkun({ id: owner.id, olehId: kasir.id, role: 'kasir' })).rejects.toBeInstanceOf(AksiGagal)
  })

  it('akun nonaktif tidak bisa masuk; diaktifkan lagi wajib PIN baru yang unik', async () => {
    await pastikanAkun()
    const owner = (await masukDenganPin('4321'))!
    const kasir = (await masukDenganPin('1234'))!
    await ubahAkun({ id: kasir.id, olehId: owner.id, aktif: false })
    expect(await masukDenganPin('1234')).toBeUndefined()
    await expect(ubahAkun({ id: kasir.id, olehId: owner.id, aktif: true })).rejects.toThrow('PIN baru')
    await expect(ubahAkun({ id: kasir.id, olehId: owner.id, aktif: true, pin: '4321' })).rejects.toThrow('sudah dipakai')
    await ubahAkun({ id: kasir.id, olehId: owner.id, aktif: true, pin: '2468' })
    expect((await masukDenganPin('2468'))?.id).toBe(kasir.id)
  })

  it('ganti PIN', async () => {
    await pastikanAkun()
    const kasir = (await masukDenganPin('1234'))!
    await expect(gantiPin({ id: kasir.id, pin: '4321' })).rejects.toThrow('sudah dipakai')
    await gantiPin({ id: kasir.id, pin: '1111' })
    expect(await masukDenganPin('1234')).toBeUndefined()
    expect((await masukDenganPin('1111'))?.id).toBe(kasir.id)
  })

  it('upgrade data v1 ke versi terbaru (v3: akun, foto): data tetap ada, akun bawaan diisi', async () => {
    db().close()
    const lama = new Dexie(NAMA_DB, { indexedDB: pabrik, IDBKeyRange })
    lama.version(1).stores({ shift: '&id, tanggal, dibukaPada', transaksi: '&id, &[tanggal+nomor], tanggal, shiftId, antrian, dibayarPada', kas: '&id, tanggal, shiftId', stamp: '&hp', bahanHabis: '&bahan', meta: '&kunci' })
    await lama.open()
    await lama.table('shift').add({ id: 's-lama', tanggal: '2026-12-22', urutan: 1, kasir: 'Wulan', modalAwal: 200_000, dibukaPada: 1 })
    await lama.table('meta').add({ kunci: 'dibuka', nilai: true })
    lama.close()

    gantiDb(buatDb({ indexedDB: pabrik, IDBKeyRange }))
    await db().open()
    expect(db().verno).toBe(3)
    expect(await db().foto.count()).toBe(0)
    expect(await db().shift.get('s-lama')).toMatchObject({ kasir: 'Wulan' })
    await pastikanAkun()
    expect(await db().akun.count()).toBe(2)
  })
})

describe('akses', () => {
  it('kasir hanya halaman operasional, owner semua', () => {
    for (const p of ['/kasir', '/kasir/antrian', '/kasir/riwayat', '/kasir/kas', '/kasir/tutup-shift', '/kasir/info', '/kasir/bayar']) expect(bolehBuka(p, 'kasir')).toBe(true)
    for (const p of ['/kasir/laporan', '/owner', '/owner/akun']) expect(bolehBuka(p, 'kasir')).toBe(false)
    for (const p of ['/kasir/laporan', '/owner', '/owner/akun', '/kasir']) expect(bolehBuka(p, 'owner')).toBe(true)
    expect(bolehBuka('/ownerx', 'kasir')).toBe(true)
    expect(bolehBuka('/kasir', undefined)).toBe(false)
  })
})
