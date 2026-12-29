import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Clock, Calendar, Wrench, TrendingUp, ArrowRightLeft, Wallet } from 'lucide-react';
import { TxType, VehicleItem, WalletCard } from '../../types';
import { RippleButton } from '../ui/GlassPrimitives';
import { apiFetch } from '../../lib/api';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  wallets: WalletCard[];
  vehicles: VehicleItem[];
  initialType?: TxType;
  initialWalletId?: number;
  onSaved: () => Promise<void> | void;
}

function nowJakartaDate() {
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}

function nowJakartaTime() {
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  return now.toISOString().slice(11, 19);
}

const EXPENSE_CATEGORIES = [
  'Makanan & Minuman',
  'Transportasi & BBM',
  'Belanja & Kebutuhan',
  'Tagihan & Langganan',
  'Hiburan & Gaya Hidup',
  'Kesehatan',
  'Pendidikan',
  'Pengeluaran Umum',
];

const INCOME_CATEGORIES = ['Gaji & Tunjangan', 'Freelance & Bonus', 'Bisnis & Usaha', 'Cashback & Refund', 'Pemasukan Lainnya'];

export function TransactionModal({
  open,
  onClose,
  wallets,
  vehicles,
  initialType = 'expense',
  initialWalletId,
  onSaved,
}: TransactionModalProps) {
  const [txType, setTxType] = useState<TxType>(initialType);
  const [walletId, setWalletId] = useState<number>(initialWalletId || wallets[0]?.id || 0);
  const [targetWalletId, setTargetWalletId] = useState<number>(wallets[1]?.id || wallets[0]?.id || 0);
  const [category, setCategory] = useState('Makanan & Minuman');
  const [title, setTitle] = useState('');
  const [merchantOrSource, setMerchantOrSource] = useState('');
  const [amount, setAmount] = useState('');
  const [txDate, setTxDate] = useState(nowJakartaDate());
  const [txTime, setTxTime] = useState(nowJakartaTime());
  const [notes, setNotes] = useState('');

  // Service fields
  const [vehicleId, setVehicleId] = useState<string>('');
  const [workshopName, setWorkshopName] = useState('');
  const [odometerKm, setOdometerKm] = useState('');
  const [partsCost, setPartsCost] = useState('');
  const [laborCost, setLaborCost] = useState('');
  const [serviceItems, setServiceItems] = useState('');

  // Stock fields
  const [ticker, setTicker] = useState('BBCA');
  const [lots, setLots] = useState('1');
  const [pricePerShare, setPricePerShare] = useState('10125');
  const [brokerFee, setBrokerFee] = useState('0');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTxType(initialType);
      setWalletId(initialWalletId || wallets[0]?.id || 0);
      const other = wallets.find((w) => w.id !== (initialWalletId || wallets[0]?.id));
      setTargetWalletId(other?.id || wallets[0]?.id || 0);
      setTxDate(nowJakartaDate());
      setTxTime(nowJakartaTime());
      setError('');
      if (initialType === 'income') setCategory('Gaji & Tunjangan');
      else if (initialType === 'expense') setCategory('Makanan & Minuman');
      else if (initialType === 'service_motor' || initialType === 'service_mobil') setCategory('Servis Kendaraan');
      else if (initialType === 'stock_buy' || initialType === 'stock_sell') setCategory('Nabung Saham');
      else if (initialType === 'stock_dividend') setCategory('Dividen Saham');
      else if (initialType === 'transfer') setCategory('Transfer Antar Kartu');
    }
  }, [open, initialType, initialWalletId, wallets]);

  useEffect(() => {
    if (txType === 'stock_buy' || txType === 'stock_sell') {
      const l = Number(lots || 0);
      const p = Number(pricePerShare || 0);
      const f = Number(brokerFee || 0);
      if (l > 0 && p > 0) {
        setAmount(String(txType === 'stock_buy' ? l * 100 * p + f : Math.max(0, l * 100 * p - f)));
      }
    }
  }, [txType, lots, pricePerShare, brokerFee]);

  useEffect(() => {
    if ((txType === 'service_motor' || txType === 'service_mobil') && (partsCost || laborCost)) {
      const sum = Number(partsCost || 0) + Number(laborCost || 0);
      if (sum > 0) setAmount(String(sum));
    }
  }, [txType, partsCost, laborCost]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const isService = txType === 'service_motor' || txType === 'service_mobil';
      const isStock = txType === 'stock_buy' || txType === 'stock_sell' || txType === 'stock_dividend';

      if (txType === 'transfer') {
        await apiFetch('/api/wallets/transfer', {
          method: 'POST',
          body: JSON.stringify({
            fromWalletId: walletId,
            toWalletId: targetWalletId,
            amount: Number(amount),
            notes,
            txDate,
            txTime,
          }),
        });
      } else if (isService) {
        await apiFetch('/api/vehicles/services', {
          method: 'POST',
          body: JSON.stringify({
            vehicleId: vehicleId ? Number(vehicleId) : undefined,
            vehicleType: txType === 'service_mobil' ? 'mobil' : 'motor',
            walletId,
            serviceType: title || (txType === 'service_mobil' ? 'Servis Mobil' : 'Servis Motor'),
            workshopName: workshopName || merchantOrSource || 'Bengkel Resmi',
            odometerKm: Number(odometerKm || 0),
            partsCost: Number(partsCost || 0),
            laborCost: Number(laborCost || 0),
            totalCost: Number(amount),
            items: serviceItems.split(',').map((s) => s.trim()).filter(Boolean),
            notes,
            txDate,
            txTime,
          }),
        });
      } else if (isStock) {
        await apiFetch('/api/stocks/trade', {
          method: 'POST',
          body: JSON.stringify({
            action: txType === 'stock_sell' ? 'SELL' : txType === 'stock_dividend' ? 'DIVIDEND' : 'BUY',
            ticker,
            lots: Number(lots || 0),
            pricePerShare: Number(pricePerShare || 0),
            amount: Number(amount),
            brokerFee: Number(brokerFee || 0),
            walletId,
            notes,
            txDate,
            txTime,
          }),
        });
      } else {
        await apiFetch('/api/transactions', {
          method: 'POST',
          body: JSON.stringify({
            walletId,
            txType,
            category,
            title: title || category,
            merchantOrSource,
            amount: Number(amount),
            txDate,
            txTime,
            notes,
            recordedVia: 'manual',
          }),
        });
      }

      await onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Gagal menyimpan transaksi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel-strong rounded-3xl max-w-2xl w-full p-6 sm:p-7 my-8 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-sky-500/15">
              <div>
                <h3 className="font-display text-xl font-extrabold text-[#081F3D] dark:text-white">
                  Catat Transaksi
                </h3>
                <p className="text-xs text-[#4B6584] dark:text-sky-200/75 mt-0.5">
                  Lengkapi rincian transaksi beserta tanggal dan waktunya.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-2xl glass-panel flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="mt-4 px-4 py-2.5 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Type Selector Pills */}
              <div>
                <label className="block text-xs font-bold mb-2">Jenis Transaksi</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'expense', label: 'Pengeluaran' },
                    { id: 'income', label: 'Pemasukan' },
                    { id: 'service_motor', label: 'Service Motor' },
                    { id: 'service_mobil', label: 'Service Mobil' },
                    { id: 'stock_buy', label: 'Nabung Saham' },
                    { id: 'stock_sell', label: 'Jual Saham' },
                    { id: 'stock_dividend', label: 'Dividen Saham' },
                    { id: 'transfer', label: 'Transfer Kartu' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        const next = item.id as TxType;
                        setTxType(next);
                        if (next === 'income') setCategory('Gaji & Tunjangan');
                        else if (next === 'expense') setCategory('Makanan & Minuman');
                        else if (next === 'service_motor' || next === 'service_mobil') setCategory('Servis Kendaraan');
                        else if (next === 'stock_buy' || next === 'stock_sell') setCategory('Nabung Saham');
                        else if (next === 'stock_dividend') setCategory('Dividen Saham');
                        else setCategory('Transfer Antar Kartu');
                      }}
                      className={`px-3 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                        txType === item.id
                          ? 'bg-gradient-to-r from-[#005BAE] to-[#0284C7] text-white shadow-md'
                          : 'glass-panel text-[#18385E] dark:text-sky-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Wallet + Date + Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1.5 flex items-center gap-1">
                    <Wallet className="w-3.5 h-3.5 text-[#0060AF] dark:text-sky-300" />
                    {txType === 'transfer' ? 'Dari Kartu' : 'Kartu / Dompet'}
                  </label>
                  <select
                    value={walletId}
                    onChange={(e) => setWalletId(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-2xl glass-panel text-xs sm:text-sm outline-none"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id} className="text-slate-900">
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#0060AF] dark:text-sky-300" />
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl glass-panel text-xs sm:text-sm font-num"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0060AF] dark:text-sky-300" />
                    Jam (WIB)
                  </label>
                  <input
                    type="time"
                    step="1"
                    value={txTime}
                    onChange={(e) => setTxTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl glass-panel text-xs sm:text-sm font-num"
                    required
                  />
                </div>
              </div>

              {txType === 'transfer' && (
                <div>
                  <label className="block text-xs font-bold mb-1.5 flex items-center gap-1">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-[#0060AF] dark:text-sky-300" />
                    Tujuan Kartu / Dompet
                  </label>
                  <select
                    value={targetWalletId}
                    onChange={(e) => setTargetWalletId(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-2xl glass-panel text-sm"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id} className="text-slate-900">
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Service Motor / Mobil specific fields */}
              {(txType === 'service_motor' || txType === 'service_mobil') && (
                <div className="p-4 rounded-2xl bg-sky-500/8 border border-sky-500/20 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0060AF] dark:text-sky-300">
                    <Wrench className="w-4 h-4" />
                    Rincian {txType === 'service_motor' ? 'Service Motor' : 'Service Mobil'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Pilih Kendaraan</label>
                      <select
                        value={vehicleId}
                        onChange={(e) => setVehicleId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl glass-panel text-xs"
                      >
                        <option value="" className="text-slate-900">Otomatis / Umum</option>
                        {vehicles
                          .filter((v) => v.type === (txType === 'service_mobil' ? 'mobil' : 'motor'))
                          .map((v) => (
                            <option key={v.id} value={v.id} className="text-slate-900">
                              {v.name} ({v.plate_number})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Bengkel</label>
                      <input
                        type="text"
                        value={workshopName}
                        onChange={(e) => setWorkshopName(e.target.value)}
                        placeholder={txType === 'service_motor' ? 'AHASS / Bengkel Resmi' : 'Auto2000 / Shop&Drive'}
                        className="w-full px-3 py-2 rounded-xl glass-panel text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Odometer (KM)</label>
                      <input
                        type="number"
                        value={odometerKm}
                        onChange={(e) => setOdometerKm(e.target.value)}
                        placeholder="15200"
                        className="w-full px-3 py-2 rounded-xl glass-panel text-xs font-num"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Biaya Sparepart</label>
                      <input
                        type="number"
                        value={partsCost}
                        onChange={(e) => setPartsCost(e.target.value)}
                        placeholder="150000"
                        className="w-full px-3 py-2 rounded-xl glass-panel text-xs font-num"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Biaya Jasa</label>
                      <input
                        type="number"
                        value={laborCost}
                        onChange={(e) => setLaborCost(e.target.value)}
                        placeholder="75000"
                        className="w-full px-3 py-2 rounded-xl glass-panel text-xs font-num"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Item Diganti (pisahkan koma)</label>
                      <input
                        type="text"
                        value={serviceItems}
                        onChange={(e) => setServiceItems(e.target.value)}
                        placeholder="Oli SPX2, Kampas Rem"
                        className="w-full px-3 py-2 rounded-xl glass-panel text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Stock fields */}
              {(txType === 'stock_buy' || txType === 'stock_sell' || txType === 'stock_dividend') && (
                <div className="p-4 rounded-2xl bg-sky-500/8 border border-sky-500/20 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0060AF] dark:text-sky-300">
                    <TrendingUp className="w-4 h-4" />
                    Rincian Transaksi Saham
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Kode Emiten</label>
                      <input
                        type="text"
                        value={ticker}
                        onChange={(e) => setTicker(e.target.value.toUpperCase())}
                        placeholder="BBCA"
                        className="w-full px-3 py-2 rounded-xl glass-panel text-xs font-bold uppercase"
                      />
                    </div>
                    {txType !== 'stock_dividend' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Jumlah Lot</label>
                          <input
                            type="number"
                            min={1}
                            value={lots}
                            onChange={(e) => setLots(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl glass-panel text-xs font-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Harga / Lembar</label>
                          <input
                            type="number"
                            min={1}
                            value={pricePerShare}
                            onChange={(e) => setPricePerShare(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl glass-panel text-xs font-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Fee Broker (Rp)</label>
                          <input
                            type="number"
                            min={0}
                            value={brokerFee}
                            onChange={(e) => setBrokerFee(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl glass-panel text-xs font-num"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Title, Category, Merchant, Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(txType === 'expense' || txType === 'income') && (
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Kategori</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-2xl glass-panel text-sm"
                    >
                      {(txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                        <option key={c} value={c} className="text-slate-900">
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1.5">Judul / Keterangan Transaksi</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      txType === 'service_motor'
                        ? 'Ganti Oli & Servis CVT'
                        : txType === 'stock_buy'
                          ? 'Nabung Saham Bulanan'
                          : 'Contoh: Makan Siang / Gaji Bulanan'
                    }
                    className="w-full px-3.5 py-2.5 rounded-2xl glass-panel text-sm outline-none"
                  />
                </div>

                {txType !== 'transfer' && (
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Merchant / Sumber</label>
                    <input
                      type="text"
                      value={merchantOrSource}
                      onChange={(e) => setMerchantOrSource(e.target.value)}
                      placeholder="Contoh: Starbucks / PT Maju / AHASS"
                      className="w-full px-3.5 py-2.5 rounded-2xl glass-panel text-sm outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1.5">Nominal Total (IDR)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="150000"
                    className="w-full px-3.5 py-2.5 rounded-2xl glass-panel text-sm font-num font-bold outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">Catatan Detail (Opsional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tambahkan rincian item, nomor struk, atau pengingat..."
                  className="w-full px-3.5 py-2 rounded-2xl glass-panel text-sm outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <RippleButton type="button" variant="glass" onClick={onClose}>
                  Batal
                </RippleButton>
                <RippleButton type="submit" variant="primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
                </RippleButton>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
