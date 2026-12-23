'use client'
import { usaha } from '@/lib/katalog'
import { useLiveQuery } from 'dexie-react-hooks'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { db } from '@/lib/db'
import { bacaMeta, batalkanKas, catatPengembalian } from '@/lib/aksi'
import { kembaliGanti, penjualan } from '@/lib/laporan'
import { judulGelas, ringkasKustom } from '@/lib/gelas'
import { labelPesanan, namaMetode } from '@/lib/label'
import { angka, nomor as fmtNomor, ribuan, rp } from '@/lib/format'
import { formatJam, formatTanggal, formatTanggalPendek } from '@/lib/waktu'
import { cetakStruk } from '@/lib/cetak'
import { DialogCetakStiker } from '@/components/cetak/DialogCetakStiker'
import { useAkunMasuk, useSekarang, useShiftTerbuka, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { toastGagal } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { TigaGelas, WARNA_KOSONG } from '@/components/GelasIlustrasi'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Pita } from '@/components/ui/Pita'
import { TautanTombol, Tombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'
import type { Kas, Pengembalian, Transaksi } from '@/lib/tipe'
import { DialogBatal } from './DialogBatal'

type Baris = { jenis: 'trx'; t: Transaksi; pada: number } | { jenis: 'kas'; k: Kas; pada: number }

const HARI = 24 * 60 * 60 * 1000
const LEWAT: Record<Pengembalian['lewat'], string> = { laci: 'tunai dari laci', transfer: 'transfer', belum: 'belum', aplikasi: 'lewat aplikasi' }

function subBaris(t: Transaksi): string {
  if (t.status === 'dibatalkan') {
    const p = t.pengembalian.find((x) => x.jenis === 'batal')
    return p?.lewat === 'belum' ? 'Belum dikembalikan' : (t.batal?.alasan ?? '')
  }
  const g = kembaliGanti(t)
  if (t.gelas.some((x) => x.menggantikan)) return g ? `Menu diganti, kembali ${angka(g)}` : 'Menu diganti'
  return ''
}

/** Satu baris rincian di detail. */
function Rinci({ kiri, kanan, tebal, garis, children }: { kiri: ReactNode; kanan?: ReactNode; tebal?: boolean; garis?: boolean; children?: ReactNode }) {
  return (
    <div className={cx('flex items-center justify-between gap-3 text-[17px] leading-[22px]', tebal && 'text-[22px] font-extrabold', garis && 'border-t border-garis pt-3.5')}>
      <span className="min-w-0">
        {kiri}
        {children}
      </span>
      {kanan !== undefined && <span className="font-bold whitespace-nowrap">{kanan}</span>}
    </div>
  )
}

/** Detail transaksi: gelas (yang diganti dicoret), pembayaran, pengembalian, penjualan (PRD 5.13). */
function DetailTransaksi({ t, tablet, onBatal, onCatat, onStiker }: { t: Transaksi; tablet: boolean; onBatal: () => void; onCatat: (p: Pengembalian) => void; onStiker: () => void }) {
  const batal = t.status === 'dibatalkan'
  const ganti = t.pengembalian.find((p) => p.jenis === 'ganti')
  const bayar: [string, number][] =
    t.bayar.metode === 'aplikasi'
      ? [['Lewat aplikasi', t.bayar.aplikasi]]
      : ([
          ...(t.bayar.qris ? [['QRIS', t.bayar.qris]] : []),
          ...(t.bayar.metode !== 'qris' ? [['Tunai diterima', t.bayar.tunai]] : []),
        ] as [string, number][])
  return (
    <>
      <div className="flex items-center gap-3.5">
        <span className="text-[56px] leading-14 font-black">{fmtNomor(t.nomor)}</span>
        <span className="min-w-0 text-lg leading-[22px] font-bold">
          {labelPesanan(t) || 'Tanpa nama'}
          <span className="block font-medium text-teks-kedua">
            {formatJam(t.dibayarPada)}, {namaMetode(t.bayar.metode).toLowerCase()}
          </span>
        </span>
      </div>
      <div className="flex flex-col gap-2 border-t border-garis pt-3.5">
        {t.gelas.map((g) =>
          g.digantiOleh ? (
            <Rinci key={g.id} kiri={<s className="text-teks-kedua">{judulGelas(g)}</s>} kanan={<s className="font-medium text-teks-kedua">{angka(g.dibayar)}</s>} />
          ) : (
            <Rinci key={g.id} kiri={judulGelas(g)} kanan={angka(g.dibayar)}>
              {ringkasKustom(g) && <span className="block font-bold text-es-gelap">{ringkasKustom(g)}</span>}
              {g.gratis && <span className="block font-bold text-siap">Gratis dari stamp</span>}
            </Rinci>
          ),
        )}
        {t.gelas.some((g) => g.menggantikan) && (
          <p className="text-base leading-[22px] text-teks-kedua">Diganti{ganti ? ` ${formatJam(ganti.pada)}` : ''} karena bahan habis.</p>
        )}
      </div>
      <div className="flex flex-col gap-2 border-t border-garis pt-3.5">
        {bayar.map(([k, v]) => (
          <Rinci key={k} kiri={k} kanan={angka(v)} />
        ))}
        {t.pengembalian.map((p) =>
          p.lewat === 'belum' ? (
            <div key={p.id} className="flex flex-col gap-2 rounded-tombol bg-ingat-latar p-3 text-ingat">
              <Rinci kiri="Belum dikembalikan" kanan={angka(p.nominal)} />
              <Tombol className="self-start" onClick={() => onCatat(p)}>
                Catat pengembalian
              </Tombol>
            </div>
          ) : (
            <Rinci key={p.id} kiri={p.jenis === 'ganti' ? 'Dikembalikan tunai' : `Dikembalikan, ${LEWAT[p.lewat]}`} kanan={ribuan(-p.nominal)} />
          ),
        )}
        <Rinci kiri="Penjualan" kanan={angka(penjualan(t))} tebal />
        {t.stamp?.hp && (
          <p className="text-base text-teks-kedua">
            Stamp {t.stamp.nama}: {t.stamp.pakai ? '1 gelas gratis, ' : ''}
            {t.stamp.masuk} masuk{batal ? ', sudah ditarik' : ''}
          </p>
        )}
        {batal && t.batal && (
          <p className="text-base font-bold text-batal">
            Dibatalkan {formatJam(t.batal.pada)}. {t.batal.alasan}
            {t.batal.catatan ? `: ${t.batal.catatan}` : ''}
          </p>
        )}
      </div>
      <div className="flex-1" />
      {/* Batalkan di baris sendiri: tiga tombol tidak muat sebaris di panel detail, dan Batalkan terpisah dari tombol cetak. */}
      <div className={cx('flex flex-wrap gap-2', !tablet && 'sticky -bottom-4 -mx-4 -mb-4 bg-white px-4 pt-2.5 pb-4')}>
        <Tombol className="h-14 flex-1 px-0 text-[17px]" onClick={onStiker}>
          Cetak stiker
        </Tombol>
        <Tombol className="h-14 flex-1 px-0 text-[17px]" onClick={() => cetakStruk(t)}>
          Cetak struk
        </Tombol>
        {!batal && (
          <Tombol varian="batal" ikon={<Ikon nama="tutup" />} className="h-14 basis-full text-[17px]" onClick={onBatal}>
            Batalkan
          </Tombol>
        )}
      </div>
    </>
  )
}

function DetailKas({ k, bisaBatal, onBatal }: { k: Kas; bisaBatal: boolean; onBatal: () => void }) {
  return (
    <>
      <div>
        <div className="text-[28px] leading-[34px] font-extrabold">{k.keterangan}</div>
        <div className="text-lg text-teks-kedua">
          {formatJam(k.pada)}, kas {k.jenis}
        </div>
      </div>
      <Rinci kiri={k.jenis === 'masuk' ? 'Kas masuk' : 'Kas keluar'} kanan={(k.jenis === 'masuk' ? '+' : '') + ribuan(k.jenis === 'masuk' ? k.nominal : -k.nominal)} tebal garis />
      <p className="text-base text-teks-kedua">Ikut dihitung saat tutup shift, tidak masuk penjualan.</p>
      {k.batal && <p className="text-base font-bold text-batal">Dibatalkan {formatJam(k.batal.pada)}. {k.batal.alasan}</p>}
      <div className="flex-1" />
      {!k.batal && bisaBatal && (
        <Tombol varian="batal" ikon={<Ikon nama="tutup" />} className="h-14 self-start text-[17px]" onClick={onBatal}>
          Batalkan catatan kas
        </Tombol>
      )}
    </>
  )
}

/** Alasan pembatalan kas yang salah catat. */
function DialogBatalKas({ k, tablet, onTutup }: { k: Kas; tablet: boolean; onTutup: () => void }) {
  const [alasan, setAlasan] = useState('')
  const isi = (
    <>
      <h2 className="text-[26px] leading-8 font-extrabold">Batalkan catatan {k.keterangan}?</h2>
      <input aria-label="Alasan" placeholder="Misalnya salah nominal" maxLength={60} value={alasan} onChange={(e) => setAlasan(e.target.value)} className="h-14 w-full rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold" />
      <div className="flex gap-2.5">
        <Tombol className="h-14" onClick={onTutup}>
          Tidak jadi
        </Tombol>
        <Tombol
          varian="batal"
          disabled={!alasan.trim()}
          className="h-14 flex-1"
          onClick={() =>
            batalkanKas({ id: k.id, alasan })
              .then(onTutup)
              .catch(toastGagal)
          }
        >
          Batalkan {rp(k.nominal)}
        </Tombol>
      </div>
    </>
  )
  return tablet ? (
    <Dialog label="Batalkan catatan kas" onTutup={onTutup} className="w-[520px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label="Batalkan catatan kas" onTutup={onTutup}>
      {isi}
    </Sheet>
  )
}

/** "Catat pengembalian" untuk pengembalian berstatus Belum (PRD 5.18). */
function DialogCatatKembali({ t, p, tablet, onTutup }: { t: Transaksi; p: Pengembalian; tablet: boolean; onTutup: () => void }) {
  const [lewat, setLewat] = useState<'laci' | 'transfer'>('laci')
  const isi = (
    <>
      <h2 className="text-[26px] leading-8 font-extrabold">
        Kembalikan {rp(p.nominal)} untuk {fmtNomor(t.nomor)}
      </h2>
      <div role="group" aria-label="Pengembalian" className="grid grid-cols-2 gap-2">
        {(['laci', 'transfer'] as const).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={lewat === l}
            onClick={() => setLewat(l)}
            className={cx('h-14 rounded-tombol border-[1.5px] text-[17px] font-bold', lewat === l ? 'border-tinta bg-tinta text-white' : 'border-tepi bg-white')}
          >
            {l === 'laci' ? 'Tunai dari laci' : 'Transfer'}
          </button>
        ))}
      </div>
      <p className="text-base text-teks-kedua">{lewat === 'laci' ? `${rp(p.nominal)} keluar dari laci shift ini.` : 'Laci tidak berubah.'}</p>
      <div className="flex gap-2.5">
        <Tombol className="h-14" onClick={onTutup}>
          Tidak jadi
        </Tombol>
        <Tombol
          varian="utama"
          className="h-14 flex-1"
          onClick={() =>
            catatPengembalian({ trxId: t.id, pengembalianId: p.id, lewat })
              .then(onTutup)
              .catch(toastGagal)
          }
        >
          Catat pengembalian
        </Tombol>
      </div>
    </>
  )
  return tablet ? (
    <Dialog label="Catat pengembalian" onTutup={onTutup} className="w-[520px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label="Catat pengembalian" onTutup={onTutup}>
      {isi}
    </Sheet>
  )
}

/** Pita pengingat cadangan bila belum dicadangkan lebih dari 7 hari (PRD 5.13). */
function PitaCadangan({ tablet }: { tablet: boolean }) {
  const kini = useSekarang(60_000)
  const akun = useAkunMasuk()
  const terakhir = useLiveQuery(() => bacaMeta<number>('terakhirCadang'), [], null as never) as number | undefined | null
  // Cadangan khusus owner, jadi pengingatnya juga hanya untuk owner.
  if (terakhir === null || !akun || akun === 'memuat' || akun.role !== 'owner') return null
  const hari = terakhir ? Math.floor((kini - terakhir) / HARI) : undefined
  if (hari !== undefined && hari <= usaha().ingatkanCadanganHari) return null
  return (
    <Pita
      className={tablet ? '' : 'px-3 text-base'}
      aksi={
        <TautanTombol href="/owner/data" className={tablet ? '' : 'px-3.5'}>
          Cadangkan
        </TautanTombol>
      }
    >
      {hari === undefined ? 'Belum pernah dicadangkan.' : `Belum dicadangkan ${hari} hari.`}
      {tablet ? ' Data hanya ada di browser ini.' : ''}
    </Pita>
  )
}

/** Riwayat (PRD 5.13, canvas Tuang-Riwayat, Tuang-HP-Riwayat, Tuang-HP-Riwayat-Detail). */
export function LayarRiwayat() {
  const tablet = useTablet()
  const router = useRouter()
  const cari = useSearchParams()
  const pilihUrl = cari.get('trx')
  const batalUrl = cari.get('batal')
  const shift = useShiftTerbuka()
  const s = shift && shift !== 'memuat' ? shift : undefined
  const [pilihan, setPilihan] = useState<string | null>(null)
  const [sheet, setSheet] = useState(!!pilihUrl)
  const [dialog, setDialog] = useState<'batal' | 'batalKas' | 'stiker' | { catat: Pengembalian } | null>(batalUrl ? 'batal' : null)

  const data = useLiveQuery(async () => {
    const tanggal = s?.tanggal ?? (await db().shift.orderBy('tanggal').last())?.tanggal
    if (!tanggal) return { tanggal: undefined, baris: [] as Baris[] }
    const [ts, ks] = await Promise.all([db().transaksi.where('tanggal').equals(tanggal).toArray(), db().kas.where('tanggal').equals(tanggal).toArray()])
    const baris: Baris[] = [...ts.map((t) => ({ jenis: 'trx' as const, t, pada: t.dibayarPada })), ...ks.map((k) => ({ jenis: 'kas' as const, k, pada: k.pada }))]
    baris.sort((a, b) => b.pada - a.pada)
    return { tanggal, baris }
  }, [s?.tanggal])

  if (tablet === null || !data) return null
  const idPilih = pilihan ?? pilihUrl
  const terpilih = data.baris.find((b) => (b.jenis === 'trx' ? b.t.id : b.k.id) === idPilih) ?? (tablet ? data.baris.find((b) => b.jenis === 'trx') : undefined)
  const judul = data.tanggal && data.tanggal === s?.tanggal ? 'Hari ini' : data.tanggal ? formatTanggal(data.tanggal) : 'Riwayat'

  const pilih = (b: Baris) => {
    setPilihan(b.jenis === 'trx' ? b.t.id : b.k.id)
    if (!tablet) setSheet(true)
  }
  const tutupDialog = () => {
    setDialog(null)
    if (batalUrl) router.replace(`/kasir/riwayat${terpilih?.jenis === 'trx' ? `?trx=${encodeURIComponent(terpilih.t.id)}` : ''}`)
  }

  const kosong = data.baris.length === 0 && (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <TigaGelas lebar={tablet ? 330 : 250} warna={WARNA_KOSONG} />
      <h2 className={tablet ? 'mt-4 text-[34px] font-extrabold' : 'mt-5 text-[27px] leading-[33px] font-extrabold text-balance'}>Belum ada transaksi di shift ini.</h2>
      <p className="mb-3 text-[19px] text-teks-kedua">Gelas pertama hari ini menunggu.</p>
      {s && (
        <TautanTombol href="/kasir" varian="utama" className="h-17 px-8 text-xl">
          Ke layar pesanan
        </TautanTombol>
      )}
    </div>
  )

  const detail = terpilih && (terpilih.jenis === 'trx' ? (
    <DetailTransaksi t={terpilih.t} tablet={tablet} onBatal={() => setDialog('batal')} onCatat={(p) => setDialog({ catat: p })} onStiker={() => setDialog('stiker')} />
  ) : (
    <DetailKas k={terpilih.k} bisaBatal={!!s && terpilih.k.shiftId === s.id} onBatal={() => setDialog('batalKas')} />
  ))

  const dialogEl =
    terpilih?.jenis === 'trx' && dialog === 'stiker' ? (
      <DialogCetakStiker t={terpilih.t} tablet={tablet} onTutup={() => setDialog(null)} />
    ) : terpilih?.jenis === 'trx' && dialog === 'batal' ? (
      <DialogBatal t={terpilih.t} tablet={tablet} alasanAwal={batalUrl === 'bahan-habis' ? 'Bahan habis' : undefined} onTutup={tutupDialog} />
    ) : terpilih?.jenis === 'kas' && dialog === 'batalKas' ? (
      <DialogBatalKas k={terpilih.k} tablet={tablet} onTutup={tutupDialog} />
    ) : terpilih?.jenis === 'trx' && dialog && typeof dialog === 'object' ? (
      <DialogCatatKembali t={terpilih.t} p={dialog.catat} tablet={tablet} onTutup={tutupDialog} />
    ) : null

  if (tablet)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <PitaCadangan tablet />
        {kosong || (
          <div className="flex min-h-0 flex-1">
            <main className="flex min-w-0 flex-1 flex-col px-5 pt-4">
              <h1 className="mb-2 text-[26px] leading-[34px] font-extrabold">{judul}</h1>
              <div className="min-h-0 overflow-y-auto border-t border-garis">
                {data.baris.map((b) => {
                  const id = b.jenis === 'trx' ? b.t.id : b.k.id
                  const aktif = terpilih && (terpilih.jenis === 'trx' ? terpilih.t.id : terpilih.k.id) === id
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-current={aktif ? 'true' : undefined}
                      onClick={() => pilih(b)}
                      className={cx(
                        'grid min-h-[62px] w-full grid-cols-[48px_52px_minmax(0,1fr)_112px_84px_84px] items-center gap-2 xl:grid-cols-[64px_64px_minmax(0,1fr)_130px_100px_110px] xl:gap-2.5 border-b border-garis px-3 py-1.5 text-left text-[17px]',
                        aktif ? 'bg-permukaan' : 'bg-transparent',
                      )}
                    >
                      {b.jenis === 'trx' ? (
                        <>
                          <span className="text-xl font-extrabold">{fmtNomor(b.t.nomor)}</span>
                          <span className="text-teks-kedua">{formatJam(b.pada)}</span>
                          <span className="min-w-0 truncate leading-5 font-bold">
                            {labelPesanan(b.t) || 'Tanpa nama'}
                            {subBaris(b.t) && <span className="block truncate text-[15px] leading-[18px] font-medium text-teks-kedua">{subBaris(b.t)}</span>}
                          </span>
                          <span>{namaMetode(b.t.bayar.metode)}</span>
                          <span className={cx('text-right font-bold', b.t.status === 'dibatalkan' && 'text-teks-kedua line-through')}>
                            {angka(b.t.status === 'dibatalkan' ? b.t.total : penjualan(b.t))}
                          </span>
                          <span className={cx('text-right font-bold', b.t.status === 'dibatalkan' ? 'text-batal' : 'text-siap')}>{b.t.status === 'dibatalkan' ? 'Dibatalkan' : 'Lunas'}</span>
                        </>
                      ) : (
                        <>
                          <span />
                          <span className="text-teks-kedua">{formatJam(b.pada)}</span>
                          <span className="min-w-0 truncate leading-5 font-bold">{b.k.keterangan}</span>
                          <span>Kas {b.k.jenis}</span>
                          <span className={cx('text-right font-bold', b.k.batal && 'text-teks-kedua line-through')}>
                            {b.k.jenis === 'masuk' ? '+' : ''}
                            {ribuan(b.k.jenis === 'masuk' ? b.k.nominal : -b.k.nominal)}
                          </span>
                          <span className={cx('text-right font-bold', b.k.batal ? 'text-batal' : 'text-teks-kedua')}>{b.k.batal ? 'Dibatalkan' : 'Kas'}</span>
                        </>
                      )}
                    </button>
                  )
                })}
              </div>
            </main>
            <aside aria-label="Detail" className="flex w-[340px] shrink-0 flex-col gap-3.5 overflow-y-auto border-l border-garis p-5 xl:w-[400px]">
              {detail}
            </aside>
          </div>
        )}
        {dialogEl}
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul={judul === 'Hari ini' || !data.tanggal ? 'Riwayat' : `Riwayat ${formatTanggalPendek(data.tanggal)}`} />
      <PitaCadangan tablet={false} />
      {kosong || (
        <main className="min-h-0 flex-1 overflow-y-auto px-4">
          {data.baris.map((b) => {
            const id = b.jenis === 'trx' ? b.t.id : b.k.id
            const batal = b.jenis === 'trx' ? b.t.status === 'dibatalkan' : !!b.k.batal
            return (
              <button
                key={id}
                type="button"
                onClick={() => pilih(b)}
                className="grid min-h-[68px] w-full grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-2.5 border-b border-garis py-2 text-left text-[17px] leading-[21px]"
              >
                <span className="text-[22px] font-extrabold">{b.jenis === 'trx' ? fmtNomor(b.t.nomor) : ''}</span>
                <span className="min-w-0 truncate font-bold">
                  {b.jenis === 'trx' ? labelPesanan(b.t) || 'Tanpa nama' : b.k.keterangan}
                  <span className="block truncate text-[15px] leading-[19px] font-medium text-teks-kedua">
                    {formatJam(b.pada)}, {b.jenis === 'trx' ? subBaris(b.t) || namaMetode(b.t.bayar.metode) : `kas ${b.k.jenis}`}
                  </span>
                </span>
                <span className="text-right">
                  <span className={cx('block text-lg font-bold', batal && 'text-teks-kedua line-through')}>
                    {b.jenis === 'trx'
                      ? angka(batal ? b.t.total : penjualan(b.t))
                      : (b.k.jenis === 'masuk' ? '+' : '') + ribuan(b.k.jenis === 'masuk' ? b.k.nominal : -b.k.nominal)}
                  </span>
                  <span className={cx('block text-[15px] leading-[19px] font-bold', batal ? 'text-batal' : b.jenis === 'trx' ? 'text-siap' : 'text-teks-kedua')}>
                    {batal ? 'Dibatalkan' : b.jenis === 'trx' ? 'Lunas' : 'Kas'}
                  </span>
                </span>
              </button>
            )
          })}
        </main>
      )}
      {sheet && terpilih && !dialogEl && (
        <Sheet label="Detail transaksi" onTutup={() => setSheet(false)} className="gap-3.5">
          {detail}
        </Sheet>
      )}
      {dialogEl}
    </div>
  )
}
