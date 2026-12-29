import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Mic, Search, Trash2 } from 'lucide-react';
import { GlassPanel, RippleButton } from '../ui/GlassPrimitives';
import { TransactionRecord } from '../../types';
import { apiFetch } from '../../lib/api';
import { formatIDR, formatIndonesianDate, txTypeMeta } from '../../lib/format';

interface AiAutoRecordBarProps {
  onRecorded: () => Promise<void> | void;
}

const EXAMPLE_PROMPTS = [
  'Makan siang 45rb pakai GoPay',
  'Ganti oli motor 85rb pakai GoPay',
  'Servis mobil 950rb di Auto2000 pakai OCBC',
  'Nabung saham BBCA 2 lot harga 10100 pakai BCA',
];

export function AiAutoRecordBar({ onRecorded }: AiAutoRecordBarProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [lastRecorded, setLastRecorded] = useState<TransactionRecord[]>([]);

  const submitPrompt = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/ai/auto-record', {
        method: 'POST',
        body: JSON.stringify({ prompt, autoCommit: true }),
      });
      setLastRecorded(res.transactions || []);
      setPrompt('');
      await onRecorded();
    } catch (err: any) {
      setError(err.message || 'Gagal mencatat transaksi.');
    } finally {
      setLoading(false);
    }
  };

  const handleUndo = async (txId: number) => {
    try {
      await apiFetch(`/api/transactions/${txId}`, { method: 'DELETE' });
      setLastRecorded((prev) => prev.filter((t) => t.id !== txId));
      await onRecorded();
    } catch {
      // ignore
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Browser Anda belum mendukung input suara langsung.');
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event: any) => {
      const text = event.results?.[0]?.[0]?.transcript || '';
      setPrompt((prev) => (prev ? `${prev} ${text}` : text));
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <GlassPanel className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-[#081F3D] dark:text-white">Catat Cepat</span>
          <span className="text-xs text-[#4B6584] dark:text-sky-200/70">
            Ketik transaksi apa saja — saldo & jam otomatis diperbarui
          </span>
        </div>
      </div>

      <form onSubmit={submitPrompt} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#4B6584] dark:text-sky-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Contoh: "Ganti oli motor 85rb pakai GoPay" atau "Nabung saham BBCA 2 lot pakai BCA"'
            className="w-full pl-10 pr-11 py-2.5 rounded-2xl glass-panel text-sm outline-none focus:ring-2 focus:ring-sky-500/45 text-[#081F3D] dark:text-white placeholder:text-[#6B85A3] dark:placeholder:text-sky-200/45"
          />
          <button
            type="button"
            onClick={handleVoiceInput}
            title="Input Suara"
            className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              listening
                ? 'bg-rose-500 text-white animate-pulse'
                : 'hover:bg-sky-500/15 text-[#4B6584] dark:text-sky-300'
            }`}
          >
            <Mic className="w-4 h-4" />
          </button>
        </div>

        <RippleButton type="submit" variant="primary" size="md" disabled={loading || !prompt.trim()}>
          {loading ? 'Mencatat...' : 'Catat Otomatis'}
          <ArrowRight className="w-4 h-4" />
        </RippleButton>
      </form>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {EXAMPLE_PROMPTS.map((ex) => (
          <motion.button
            key={ex}
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => setPrompt(ex)}
            className="px-2.5 py-1 rounded-xl text-[11px] font-medium glass-panel hover:border-sky-500/40 text-[#284A70] dark:text-sky-200/85 cursor-pointer transition-colors"
          >
            {ex}
          </motion.button>
        ))}
      </div>

      {error && (
        <div className="mt-3 px-3.5 py-2 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      <AnimatePresence>
        {lastRecorded.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mt-3 space-y-2"
          >
            {lastRecorded.map((tx) => {
              const meta = txTypeMeta(tx.txType);
              return (
                <div
                  key={tx.id}
                  className="rounded-2xl px-3.5 py-2.5 bg-emerald-500/10 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-[#081F3D] dark:text-white">
                        {tx.title} · <span className="text-[#0060AF] dark:text-sky-300">{tx.walletName}</span>
                      </p>
                      <p className="text-[11px] text-[#4B6584] dark:text-sky-200/75 font-num">
                        {formatIndonesianDate(tx.txDate)} • {tx.txTime} WIB • {tx.trxCode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className={`text-sm font-extrabold font-num ${meta.amountClass}`}>
                      {meta.sign}
                      {formatIDR(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUndo(tx.id)}
                      className="p-1.5 rounded-xl hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                      title="Batalkan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </GlassPanel>
  );
}
