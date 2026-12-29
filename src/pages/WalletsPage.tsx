import React, { useState } from 'react';
import { ArrowRightLeft, Edit3, Plus, Check } from 'lucide-react';
import { GlassPanel, RippleButton } from '../components/ui/GlassPrimitives';
import { VisualBankCard } from '../components/cards/BankCards';
import { ThemeMode, TxType, WalletCard } from '../types';
import { apiFetch } from '../lib/api';

interface WalletsPageProps {
  wallets: WalletCard[];
  theme?: ThemeMode;
  onOpenTxModal: (type?: TxType, walletId?: number) => void;
  onDataChanged: () => Promise<void>;
}

export function WalletsPage({ wallets, theme = 'light', onOpenTxModal, onDataChanged }: WalletsPageProps) {
  const [editingWallet, setEditingWallet] = useState<WalletCard | null>(null);
  const [balanceDraft, setBalanceDraft] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newBalance, setNewBalance] = useState('0');

  const handleSaveBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWallet) return;
    await apiFetch(`/api/wallets/${editingWallet.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ balance: Number(balanceDraft) }),
    });
    setEditingWallet(null);
    await onDataChanged();
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newCode.trim()) return;
    await apiFetch('/api/wallets', {
      method: 'POST',
      body: JSON.stringify({
        name: newName,
        code: newCode,
        balance: Number(newBalance || 0),
        provider: 'other',
      }),
    });
    setNewName('');
    setNewCode('');
    setNewBalance('0');
    setShowAdd(false);
    await onDataChanged();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#081F3D] dark:text-white">
            Kartu BCA, GoPay, OCBC & Dompet Lainnya
          </h1>
          <p className="text-xs sm:text-sm text-[#4B6584] dark:text-sky-200/75">
            Kelola saldo kartu, lakukan transfer antar rekening, atau sesuaikan saldo awal Anda.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <RippleButton variant="glass" size="sm" onClick={() => onOpenTxModal('transfer')}>
            <ArrowRightLeft className="w-4 h-4" />
            Transfer Antar Kartu
          </RippleButton>
          <RippleButton variant="primary" size="sm" onClick={() => setShowAdd((s) => !s)}>
            <Plus className="w-4 h-4" />
            Tambah Kartu Baru
          </RippleButton>
        </div>
      </div>

      {showAdd && (
        <GlassPanel strong className="p-5">
          <form onSubmit={handleAddCard} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-bold mb-1">Kode Kartu</label>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="MANDIRI / OVO"
                className="w-full px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Nama Kartu</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Kartu Mandiri"
                className="w-full px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Saldo Awal (IDR)</label>
              <input
                type="number"
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                className="w-full px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm font-num"
              />
            </div>
            <RippleButton type="submit" variant="primary">Simpan Kartu</RippleButton>
          </form>
        </GlassPanel>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {wallets.map((w) => (
          <div key={w.id} className="space-y-2.5">
            <VisualBankCard wallet={w} theme={theme} onTransferClick={(item) => onOpenTxModal('transfer', item.id)} />
            <div className="flex items-center justify-between px-2">
              <span className="text-xs text-[#4B6584] dark:text-sky-200/75">{w.cardTier}</span>
              <button
                type="button"
                onClick={() => {
                  setEditingWallet(w);
                  setBalanceDraft(String(w.balance));
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0060AF] dark:text-sky-300 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Sesuaikan Saldo
              </button>
            </div>
          </div>
        ))}
      </div>

      {editingWallet && (
        <GlassPanel strong className="p-5 max-w-md">
          <form onSubmit={handleSaveBalance} className="space-y-3">
            <p className="font-bold text-sm">Sesuaikan Saldo {editingWallet.name}</p>
            <input
              type="number"
              value={balanceDraft}
              onChange={(e) => setBalanceDraft(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl glass-panel font-num font-bold text-sm"
            />
            <div className="flex gap-2">
              <RippleButton type="submit" variant="primary" size="sm">
                <Check className="w-4 h-4" /> Simpan Saldo
              </RippleButton>
              <RippleButton type="button" variant="glass" size="sm" onClick={() => setEditingWallet(null)}>
                Batal
              </RippleButton>
            </div>
          </form>
        </GlassPanel>
      )}
    </div>
  );
}
