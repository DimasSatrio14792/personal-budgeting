import React, { useEffect, useState } from 'react';
import { Bike, Car, CheckCircle2, Plus, Wrench } from 'lucide-react';
import { AnimatedMoney, GlassPanel, RippleButton } from '../components/ui/GlassPrimitives';
import { TxType, VehicleItem, VehicleServiceRecord } from '../types';
import { apiFetch } from '../lib/api';
import { formatIDR, formatIndonesianDate } from '../lib/format';

interface GaragePageProps {
  vehicleMode?: 'motor' | 'mobil' | 'all';
  onOpenTxModal: (type?: TxType) => void;
  refreshTrigger: number;
  onDataChanged: () => Promise<void>;
}

const MOTOR_PRESETS = [
  'Ganti Oli Mesin MPX2',
  'Servis CVT & V-Belt',
  'Kampas Rem Depan / Belakang',
  'Ganti Oli Gardan',
  'Busi & Filter Udara',
  'Ganti Ban / Aki',
];

const MOBIL_PRESETS = [
  'Servis Berkala Daihatsu Sigra',
  'Ganti Oli 0W-20 & Filter Oli',
  'Spooring & Balancing',
  'Servis AC & Filter Kabin',
  'Kampas & Minyak Rem',
  'Tune Up & Busi',
];

export function GaragePage({
  vehicleMode = 'all',
  onOpenTxModal,
  refreshTrigger,
  onDataChanged,
}: GaragePageProps) {
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [services, setServices] = useState<VehicleServiceRecord[]>([]);
  const [summary, setSummary] = useState({ motorTotal: 0, mobilTotal: 0, totalServicesCount: 0 });
  const [showAddVehicle, setShowAddVehicle] = useState(false);

  const defaultType: 'motor' | 'mobil' = vehicleMode === 'mobil' ? 'mobil' : 'motor';
  const [vType, setVType] = useState<'motor' | 'mobil'>(defaultType);
  const [vName, setVName] = useState('');
  const [vPlate, setVPlate] = useState('');
  const [vOdo, setVOdo] = useState('');
  const [vNextOdo, setVNextOdo] = useState('');

  useEffect(() => {
    setVType(vehicleMode === 'mobil' ? 'mobil' : 'motor');
  }, [vehicleMode]);

  const loadGarage = async () => {
    const res = await apiFetch('/api/vehicles');
    setVehicles(res.vehicles || []);
    setServices(res.services || []);
    setSummary(res.summary || { motorTotal: 0, mobilTotal: 0, totalServicesCount: 0 });
  };

  useEffect(() => {
    loadGarage();
  }, [refreshTrigger]);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    await apiFetch('/api/vehicles', {
      method: 'POST',
      body: JSON.stringify({
        type: vType,
        name: vName,
        plateNumber: vPlate,
        currentOdometer: Number(vOdo || 0),
        nextServiceOdometer: Number(vNextOdo || 0),
      }),
    });
    setVName('');
    setVPlate('');
    setVOdo('');
    setVNextOdo('');
    setShowAddVehicle(false);
    await Promise.all([loadGarage(), onDataChanged()]);
  };

  const filteredVehicles =
    vehicleMode === 'all' ? vehicles : vehicles.filter((v) => v.type === vehicleMode);
  const filteredServices =
    vehicleMode === 'all' ? services : services.filter((s) => s.vehicle_type === vehicleMode);

  const isMotor = vehicleMode === 'motor';
  const isMobil = vehicleMode === 'mobil';
  const presets = isMobil ? MOBIL_PRESETS : MOTOR_PRESETS;
  const activeModalType: TxType = isMobil ? 'service_mobil' : 'service_motor';

  const headingTitle = isMotor
    ? 'Servis Motor · Honda Beat'
    : isMobil
      ? 'Servis Mobil · Daihatsu Sigra'
      : 'Garasi & Perawatan Kendaraan';

  const headingSubtitle = isMotor
    ? 'Catatan perawatan lengkap Honda Beat: kilometer, bengkel, sparepart, biaya jasa, dan jadwal servis.'
    : isMobil
      ? 'Catatan perawatan lengkap Daihatsu Sigra: kilometer, bengkel, sparepart, biaya jasa, dan servis berkala.'
      : 'Riwayat servis motor dan mobil lengkap dengan kilometer, nama bengkel, serta rincian biaya.';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#081F3D] dark:text-white">
            {headingTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#4B6584] dark:text-zinc-300 mt-0.5">{headingSubtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <RippleButton variant="glass" size="sm" onClick={() => setShowAddVehicle((s) => !s)}>
            <Plus className="w-4 h-4" />
            Tambah {isMotor ? 'Motor' : isMobil ? 'Mobil' : 'Kendaraan'}
          </RippleButton>
          {vehicleMode === 'all' ? (
            <>
              <RippleButton variant="glass" size="sm" onClick={() => onOpenTxModal('service_motor')}>
                <Bike className="w-4 h-4" />
                Servis Motor
              </RippleButton>
              <RippleButton variant="primary" size="sm" onClick={() => onOpenTxModal('service_mobil')}>
                <Car className="w-4 h-4" />
                Servis Mobil
              </RippleButton>
            </>
          ) : (
            <RippleButton variant="primary" size="sm" onClick={() => onOpenTxModal(activeModalType)}>
              {isMobil ? <Car className="w-4 h-4" /> : <Bike className="w-4 h-4" />}
              Catat Servis {isMobil ? 'Sigra' : 'Beat'}
            </RippleButton>
          )}
        </div>
      </div>

      {showAddVehicle && (
        <GlassPanel strong className="p-4 sm:p-5">
          <form onSubmit={handleAddVehicle} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs font-bold mb-1">Jenis</label>
              <select
                value={vType}
                onChange={(e) => setVType(e.target.value as 'motor' | 'mobil')}
                className="w-full px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm"
              >
                <option value="motor" className="text-slate-900">Motor</option>
                <option value="mobil" className="text-slate-900">Mobil</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Nama Kendaraan</label>
              <input
                type="text"
                required
                value={vName}
                onChange={(e) => setVName(e.target.value)}
                placeholder={vType === 'mobil' ? 'Daihatsu Sigra' : 'Honda Beat'}
                className="w-full px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Plat Nomor</label>
              <input
                type="text"
                value={vPlate}
                onChange={(e) => setVPlate(e.target.value)}
                placeholder="B 1234 ABC"
                className="w-full px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Kilometer Saat Ini</label>
              <input
                type="number"
                value={vOdo}
                onChange={(e) => setVOdo(e.target.value)}
                placeholder="15000"
                className="w-full px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm font-num"
              />
            </div>
            <RippleButton type="submit" variant="primary" size="md">
              Simpan
            </RippleButton>
          </form>
        </GlassPanel>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {(vehicleMode === 'all' || isMotor) && (
          <GlassPanel strong className="p-4 sm:p-5">
            <p className="text-xs text-[#4B6584] dark:text-zinc-400 font-semibold">Total Biaya Servis Motor</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#005BAE] dark:text-white mt-1">
              <AnimatedMoney value={summary.motorTotal} />
            </p>
          </GlassPanel>
        )}
        {(vehicleMode === 'all' || isMobil) && (
          <GlassPanel strong className="p-4 sm:p-5">
            <p className="text-xs text-[#4B6584] dark:text-zinc-400 font-semibold">Total Biaya Servis Mobil</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#005BAE] dark:text-white mt-1">
              <AnimatedMoney value={summary.mobilTotal} />
            </p>
          </GlassPanel>
        )}
        <GlassPanel strong className="p-4 sm:p-5">
          <p className="text-xs text-[#4B6584] dark:text-zinc-400 font-semibold">
            {isMotor ? 'Kunjungan Servis Motor' : isMobil ? 'Kunjungan Servis Mobil' : 'Total Kunjungan Servis'}
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#081F3D] dark:text-white mt-1 font-num">
            {filteredServices.length} Kali
          </p>
        </GlassPanel>
        {vehicleMode !== 'all' && (
          <GlassPanel strong className="p-4 sm:p-5">
            <p className="text-xs text-[#4B6584] dark:text-zinc-400 font-semibold">Kendaraan Utama</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#081F3D] dark:text-white mt-1">
              {filteredVehicles[0]?.name || (isMobil ? 'Daihatsu Sigra' : 'Honda Beat')}
            </p>
          </GlassPanel>
        )}
      </div>

      {/* Vehicle Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredVehicles.map((v) => {
          const remainingKm = Math.max(0, Number(v.next_service_odometer || 0) - Number(v.current_odometer || 0));
          return (
            <GlassPanel key={v.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-display font-bold text-base">
                  {v.type === 'mobil' ? (
                    <Car className="w-5 h-5 text-[#0060AF] dark:text-white" />
                  ) : (
                    <Bike className="w-5 h-5 text-[#0060AF] dark:text-white" />
                  )}
                  {v.name}
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 dark:bg-white/10 text-[#005BAE] dark:text-white text-xs font-num font-bold">
                  {v.plate_number || (v.type === 'mobil' ? 'Mobil' : 'Motor')}
                </span>
              </div>
              {v.notes && <p className="text-xs text-[#4B6584] dark:text-zinc-400">{v.notes}</p>}
              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-sky-500/15 dark:border-white/10 font-num">
                <div>
                  <span className="text-[#4B6584] dark:text-zinc-400 block">Jarak Tempuh</span>
                  <strong className="whitespace-nowrap">{Number(v.current_odometer).toLocaleString('id-ID')} km</strong>
                </div>
                <div>
                  <span className="text-[#4B6584] dark:text-zinc-400 block">Servis Berikutnya</span>
                  <strong className="whitespace-nowrap">{Number(v.next_service_odometer).toLocaleString('id-ID')} km</strong>
                </div>
              </div>
              {remainingKm > 0 && (
                <p className="text-[11px] font-num text-emerald-600 dark:text-emerald-400 font-semibold">
                  Sisa jarak {remainingKm.toLocaleString('id-ID')} km sebelum jadwal servis berikutnya.
                </p>
              )}
            </GlassPanel>
          );
        })}
      </div>

      {/* Checklist Item Servis Cepat */}
      {vehicleMode !== 'all' && (
        <GlassPanel className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-sm sm:text-base text-[#081F3D] dark:text-white flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#0060AF] dark:text-white" />
              Daftar Pengecekan {isMobil ? 'Daihatsu Sigra' : 'Honda Beat'}
            </h2>
            <button
              type="button"
              onClick={() => onOpenTxModal(activeModalType)}
              className="text-xs font-semibold text-[#0060AF] dark:text-zinc-200 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Catat Sekarang →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {presets.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onOpenTxModal(activeModalType)}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-sky-50/75 dark:bg-white/6 border border-sky-500/15 dark:border-white/10 text-left text-xs font-medium text-[#0A2540] dark:text-zinc-100 hover:border-sky-500/40 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0060AF] dark:text-zinc-300 shrink-0" />
                <span className="leading-snug">{item}</span>
              </button>
            ))}
          </div>
        </GlassPanel>
      )}

      {/* Service History */}
      <GlassPanel className="p-4 sm:p-6">
        <h2 className="font-display font-bold text-base sm:text-lg text-[#081F3D] dark:text-white mb-4">
          Riwayat Detail {isMotor ? 'Servis Motor' : isMobil ? 'Servis Mobil' : 'Servis Motor & Mobil'}
        </h2>
        <div className="space-y-3">
          {filteredServices.length === 0 ? (
            <p className="text-xs text-[#4B6584] dark:text-zinc-400 py-6 text-center">
              Belum ada catatan servis. Klik tombol Catat Servis di atas untuk mencatat servis pertama Anda.
            </p>
          ) : (
            filteredServices.map((s) => (
              <div
                key={s.id}
                className="p-3.5 sm:p-4 rounded-2xl bg-white/60 dark:bg-white/5 border border-sky-500/15 dark:border-white/10 space-y-2"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0060AF] dark:bg-zinc-200 text-white dark:text-zinc-950">
                        {s.vehicle_type === 'mobil' ? 'Mobil' : 'Motor'}
                      </span>
                      <span className="font-bold text-sm text-[#081F3D] dark:text-white">{s.service_type}</span>
                    </div>
                    <p className="text-xs text-[#4B6584] dark:text-zinc-300 mt-0.5">{s.vehicle_label}</p>
                    <p className="text-xs font-num text-[#4B6584] dark:text-zinc-400 mt-0.5">
                      {formatIndonesianDate(s.tx_date)} • {s.tx_time.slice(0, 5)} · {s.workshop_name} ·{' '}
                      <span className="whitespace-nowrap">{Number(s.odometer_km).toLocaleString('id-ID')} km</span> · {s.wallet_name}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <div className="text-base font-extrabold font-num text-rose-600 dark:text-rose-400">
                      {formatIDR(s.total_cost)}
                    </div>
                    <div className="text-[11px] font-num text-[#4B6584] dark:text-zinc-400">
                      Sparepart: {formatIDR(s.parts_cost, true)} · Jasa: {formatIDR(s.labor_cost, true)}
                    </div>
                  </div>
                </div>
                {s.items && s.items.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {s.items.map((it, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-lg glass-panel text-[11px]">
                        {it}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </GlassPanel>
    </div>
  );
}
