'use client'
import { cariKanal, daftarKanal, usaha } from '@/lib/katalog'
import { nomor as fmtNomor, rp } from '@/lib/format'
import { cx } from '@/lib/cx'
import { Segmen } from '@/components/ui/Segmen'
import { TautanTombol, Tombol } from '@/components/ui/Tombol'
import { usePesanan } from './usePesanan'
import { BarisGelas } from './BarisGelas'

const INPUT = 'h-12 min-w-0 rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold'

/** Kolom kanal, nomor aplikasi, dan stamp (dipakai panel kanan tablet dan sheet keranjang HP). */
export function KanalDanStamp({ p, onStamp }: { p: ReturnType<typeof usePesanan>; onStamp?: () => void }) {
  // Segmen kanal hanya tampil bila ada kanal lain selain Ambil. Keranjang lama yang masih di kanal nonaktif
  // tetap melihat kanalnya, supaya kasir bisa pindah ke Ambil.
  const kanal = daftarKanal()
  const pilihan = kanal.some((k) => k.id === p.kanalId) ? kanal : [...kanal, cariKanal(p.kanalId)]
  return (
    <>
      {pilihan.length > 1 && <Segmen label="Kanal" pilihan={pilihan} nilai={p.kanalId} onPilih={p.setKanal} />}
      {p.ojol ? (
        <input
          aria-label="Nomor pesanan aplikasi"
          placeholder="Nomor pesanan aplikasi"
          inputMode="numeric"
          value={p.nomorAplikasi}
          onChange={(e) => p.aksi.setNomorAplikasi(e.target.value)}
          className={cx(INPUT, 'w-full')}
        />
      ) : (
        onStamp && (
          <button type="button" onClick={onStamp} className="flex h-12 items-center justify-between bg-transparent p-0 text-base font-bold text-es-gelap">
            <span>{p.stamp ? `${p.stamp.nama}, ${p.stamp.saldo} stamp` : 'Tambah stamp'}</span>
            {p.stamp && (
              <span className="text-siap">{p.info.some((x) => x.g.gratis) ? '1 gelas gratis dipakai' : p.stamp.saldo >= usaha().stamp.target ? '1 gratis siap dipakai' : ''}</span>
            )}
          </button>
        )
      )}
    </>
  )
}

/** Tombol Bayar, atau tombol nonaktif dengan alasannya. */
export function TombolBayar({ p, className }: { p: ReturnType<typeof usePesanan>; className?: string }) {
  return p.alasanTakBisa ? (
    <Tombol disabled className={cx('flex-1 text-xl font-bold', className)}>
      {p.alasanTakBisa}
    </Tombol>
  ) : (
    <TautanTombol href="/kasir/bayar" varian="utama" className={cx('flex-1 font-extrabold', className)}>
      Bayar
    </TautanTombol>
  )
}

/** Panel kanan tablet, 372 px, putih tanpa kartu (canvas Tuang-Pesanan). */
export function PanelPesanan({ nomor, sorot = true, onPilihGelas, onStamp }: { nomor?: number; sorot?: boolean; onPilihGelas: (i: number) => void; onStamp?: () => void }) {
  const p = usePesanan()
  return (
    <aside aria-label="Pesanan" className="flex w-[320px] shrink-0 flex-col gap-2.5 border-l border-garis px-4 pt-4 pb-5 xl:w-[372px]">
      <div className="flex items-center gap-3.5">
        <div className="text-5xl leading-12 font-extrabold" title="Perkiraan nomor, dikunci saat bayar selesai">
          {nomor ? fmtNomor(nomor) : '...'}
        </div>
        <input aria-label="Nama pembeli" placeholder="Nama pembeli" maxLength={24} value={p.nama} onChange={(e) => p.aksi.setNama(e.target.value)} className={cx(INPUT, 'flex-1 text-xl')} />
      </div>
      <KanalDanStamp p={p} onStamp={onStamp} />
      <div className="tanpa-scrollbar flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto border-t border-garis pt-2">
        {p.info.map((x) => (
          <BarisGelas key={x.g.id} x={x} aktif={sorot && x.i === p.iAktif} onPilih={() => onPilihGelas(x.i)} />
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-garis pt-3">
        <span className="text-[17px] text-teks-kedua">{p.gelas.length} gelas</span>
        <span aria-live="polite" className="text-[42px] leading-11 font-extrabold">
          {rp(p.total)}
        </span>
      </div>
      <div className="flex">
        <TombolBayar p={p} className="h-19 text-[26px]" />
      </div>
    </aside>
  )
}
