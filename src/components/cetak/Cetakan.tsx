/**
 * Isi cetakan: stiker 40 × 30 mm, struk dan ringkasan shift 58 mm (PRD 5.10).
 * Hitam putih, tanpa gambar, ukuran dalam mm dan pt supaya sama di semua printer.
 * Komponen yang sama dipakai untuk pratinjau struk di layar.
 */
import { usaha } from '@/lib/katalog'
import type { CSSProperties, ReactNode } from 'react'
import { kanalById } from '@/lib/harga'
import { gelasAktif, kembaliGanti } from '@/lib/laporan'
import { judulGelas, ringkasKustom } from '@/lib/gelas'
import { labelPesanan } from '@/lib/label'
import { angka, nomor as fmtNomor, ribuan } from '@/lib/format'
import { formatJam, formatTanggal, tanggalJakarta } from '@/lib/waktu'
import type { HalamanStiker } from '@/lib/stiker'
import type { DataRingkasan } from '@/lib/cetak'
import type { Transaksi } from '@/lib/tipe'

const satuBaris: CSSProperties = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }

/** Satu stiker 40 × 30 mm. */
export function Stiker({ h }: { h: HalamanStiker }) {
  return (
    <div
      style={{
        width: '40mm',
        height: '30mm',
        boxSizing: 'border-box',
        padding: '2mm 2.5mm',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        color: '#000',
        background: '#fff',
        breakAfter: 'page',
        pageBreakAfter: 'always',
        fontFamily: 'var(--font-gabarito), system-ui, sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '1mm' }}>
        <span style={{ fontSize: '20pt', lineHeight: 1, fontWeight: 900 }}>{fmtNomor(h.nomor)}</span>
        <span style={{ fontSize: '7.5pt', whiteSpace: 'nowrap' }}>
          {h.ke} dari {h.dari}
        </span>
      </div>
      <div style={{ ...satuBaris, fontSize: '8.5pt', lineHeight: 1.2, fontWeight: 600 }}>{h.lanjutan ? 'lanjutan' : h.label || ' '}</div>
      <div style={{ flex: 1 }} />
      <div style={{ ...satuBaris, fontSize: '9.5pt', lineHeight: 1.15, fontWeight: 800 }}>{h.menu}</div>
      <div style={{ fontSize: `${h.pt}pt`, lineHeight: 1.12, fontWeight: 800, textTransform: 'uppercase', overflowWrap: 'anywhere' }}>{h.kustom}</div>
    </div>
  )
}

function Baris({ kiri, kanan, tebal, garis }: { kiri: ReactNode; kanan?: ReactNode; tebal?: boolean; garis?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: '2mm',
        paddingTop: garis ? '1.5mm' : '0.8mm',
        marginTop: garis ? '1.5mm' : 0,
        borderTop: garis ? '1px dashed #000' : undefined,
        fontWeight: tebal ? 800 : undefined,
        fontSize: tebal ? '11pt' : undefined,
      }}
    >
      <span style={{ minWidth: 0 }}>{kiri}</span>
      {kanan !== undefined && <span style={{ whiteSpace: 'nowrap' }}>{kanan}</span>}
    </div>
  )
}

const kertas: CSSProperties = {
  width: '58mm',
  boxSizing: 'border-box',
  padding: '4mm 5mm 6mm',
  color: '#000',
  background: '#fff',
  fontSize: '8.5pt',
  lineHeight: 1.35,
  fontFamily: 'var(--font-gabarito), system-ui, sans-serif',
}
const tengah: CSSProperties = { textAlign: 'center' }

function Kepala() {
  return (
    <>
      <div style={{ ...tengah, fontSize: '11pt', fontWeight: 800 }}>{usaha().nama.toUpperCase()}</div>
      <div style={tengah}>{usaha().alamat}</div>
    </>
  )
}

const tglPendek = (epoch: number) => {
  const [y, m, d] = tanggalJakarta(epoch).split('-')
  return `${d}/${m}/${y.slice(2)}`
}

/** Struk 58 mm, lebar isi 48 mm (canvas Tuang-Struk). */
export function Struk({ t }: { t: Transaksi }) {
  const label = labelPesanan(t)
  const b = t.bayar
  const diterima = b.uang.reduce((a, x) => a + x, 0)
  const kembali = kembaliGanti(t)
  const info = [label, `${tglPendek(t.dibayarPada)} ${formatJam(t.dibayarPada)}`, t.kasir].filter(Boolean).join(' · ')
  return (
    <div style={kertas}>
      <Kepala />
      <div style={{ ...tengah, fontSize: '26pt', lineHeight: 1.1, fontWeight: 900 }}>{fmtNomor(t.nomor)}</div>
      <div style={{ ...tengah, borderBottom: '1px dashed #000', paddingBottom: '1.5mm' }}>{info}</div>
      {t.status === 'dibatalkan' && <div style={{ ...tengah, fontWeight: 800, paddingTop: '1mm' }}>DIBATALKAN</div>}
      {gelasAktif(t).map((g) => {
        const k = ringkasKustom(g)
        return (
          <Baris
            key={g.id}
            kiri={
              <>
                {judulGelas(g)}
                {k && <br />}
                {k}
                {g.gratis && (
                  <>
                    <br />
                    gratis dari stamp
                  </>
                )}
              </>
            }
            kanan={g.gratis ? '0' : angka(g.dibayar)}
          />
        )
      })}
      <Baris kiri="TOTAL" kanan={angka(t.total)} tebal garis />
      {b.metode === 'aplikasi' && <Baris kiri={`Lewat aplikasi ${kanalById(t.kanal).nama}`} kanan={angka(b.aplikasi)} />}
      {b.qris > 0 && <Baris kiri="QRIS" kanan={angka(b.qris)} />}
      {(b.metode === 'tunai' || b.metode === 'campur') && (
        <>
          <Baris kiri="Tunai" kanan={angka(diterima || b.tunai + b.kembalian)} />
          <Baris kiri="Kembalian" kanan={angka(b.kembalian)} />
        </>
      )}
      {kembali > 0 && <Baris kiri="Dikembalikan, ganti menu" kanan={ribuan(-kembali)} />}
      {t.nomorAplikasi && <Baris kiri={`No. pesanan ${t.nomorAplikasi}`} />}
      {t.stamp && (
        <Baris
          garis
          kiri={
            <>
              Stamp {t.stamp.nama}: +{t.stamp.masuk}
              {t.stamp.pakai && (
                <>
                  <br />1 gelas gratis dipakai
                </>
              )}
            </>
          }
        />
      )}
      <div style={{ ...tengah, paddingTop: '2mm' }}>Terima kasih, sampai ketemu lagi.</div>
    </div>
  )
}

/** Ringkasan shift 58 mm setelah tutup shift. */
export function RingkasanShift({ data }: { data: DataRingkasan }) {
  const { shift: s, rincian: r, laporan: l } = data
  const sel = s.selisih ?? 0
  return (
    <div style={kertas}>
      <Kepala />
      <div style={{ ...tengah, fontWeight: 800, paddingTop: '1.5mm' }}>RINGKASAN SHIFT</div>
      <div style={{ ...tengah, borderBottom: '1px dashed #000', paddingBottom: '1.5mm' }}>
        {s.kasir}, shift {s.urutan}
        <br />
        {formatTanggal(s.tanggal)}
        <br />
        {formatJam(s.dibukaPada)} sampai {s.ditutupPada ? formatJam(s.ditutupPada) : ''}
      </div>
      <Baris kiri="Modal awal" kanan={ribuan(r.modalAwal)} />
      <Baris kiri="Tunai dari pembayaran" kanan={ribuan(r.tunai)} />
      {r.kembali.map((k, i) => (
        <Baris key={i} kiri={`Dikembalikan, ${k.label}`} kanan={ribuan(-k.nominal)} />
      ))}
      <Baris kiri="Kas masuk" kanan={ribuan(r.kasMasuk)} />
      <Baris kiri="Kas keluar" kanan={ribuan(-r.kasKeluar)} />
      <Baris kiri="Seharusnya" kanan={ribuan(r.seharusnya)} tebal garis />
      <Baris kiri="Dihitung" kanan={ribuan(s.dihitung ?? 0)} />
      <Baris kiri={sel < 0 ? 'Selisih kurang' : sel > 0 ? 'Selisih lebih' : 'Selisih'} kanan={angka(sel)} tebal />
      {s.catatan && <Baris kiri={`Catatan: ${s.catatan}`} />}
      <Baris kiri="Penjualan" kanan={angka(l.penjualan)} tebal garis />
      <Baris kiri="Transaksi" kanan={String(l.transaksi)} />
      <Baris kiri="Gelas" kanan={String(l.gelas)} />
      {l.dibatalkan.jumlah > 0 && <Baris kiri={`Dibatalkan ${l.dibatalkan.jumlah}`} kanan={angka(l.dibatalkan.nominal)} />}
      <Baris kiri="Tunai bersih" kanan={ribuan(l.bayar.tunai)} />
      <Baris kiri="QRIS" kanan={angka(l.bayar.qris)} />
      <Baris kiri="Lewat aplikasi" kanan={angka(l.bayar.aplikasi)} />
      <div style={{ ...tengah, paddingTop: '2mm' }}>Blender istirahat. Sampai besok.</div>
    </div>
  )
}
