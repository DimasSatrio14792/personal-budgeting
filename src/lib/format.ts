export function formatIDR(amount: number, compact = false): string {
  const num = Number(amount || 0);
  if (compact) {
    const abs = Math.abs(num);
    if (abs >= 1_000_000_000) return `${num < 0 ? '-' : ''}Rp\u00A0${(abs / 1_000_000_000).toFixed(2)}\u00A0M`;
    if (abs >= 1_000_000) return `${num < 0 ? '-' : ''}Rp\u00A0${(abs / 1_000_000).toFixed(2)}\u00A0Jt`;
    if (abs >= 1_000) return `${num < 0 ? '-' : ''}Rp\u00A0${(abs / 1_000).toFixed(0)}\u00A0Rb`;
  }
  const formatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.round(Math.abs(num)));
  return `${num < 0 ? '-Rp\u00A0' : 'Rp\u00A0'}${formatted}`;
}

export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${String(d).padStart(2, '0')} ${months[(m - 1) % 12]} ${y}`;
}

export function maskAccountNumber(accountNumber: string, revealed: boolean): string {
  if (revealed) return accountNumber;
  const cleaned = String(accountNumber || '').trim();
  if (cleaned.length <= 4) return cleaned;
  const tail = cleaned.slice(-4);
  return `•••• •••• ${tail}`;
}

export function txTypeMeta(txType: string) {
  switch (txType) {
    case 'income':
      return {
        label: 'Pemasukan',
        sign: '+',
        badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
        amountClass: 'text-emerald-600 dark:text-emerald-400',
      };
    case 'service_motor':
      return {
        label: 'Service Motor',
        sign: '-',
        badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/25',
        amountClass: 'text-rose-600 dark:text-rose-400',
      };
    case 'service_mobil':
      return {
        label: 'Service Mobil',
        sign: '-',
        badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
        amountClass: 'text-rose-600 dark:text-rose-400',
      };
    case 'stock_buy':
      return {
        label: 'Nabung Saham',
        sign: '-',
        badgeClass: 'bg-blue-600/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
        amountClass: 'text-blue-700 dark:text-sky-300',
      };
    case 'stock_sell':
      return {
        label: 'Jual Saham',
        sign: '+',
        badgeClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
        amountClass: 'text-emerald-600 dark:text-emerald-400',
      };
    case 'stock_dividend':
      return {
        label: 'Dividen Saham',
        sign: '+',
        badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/25',
        amountClass: 'text-emerald-600 dark:text-emerald-400',
      };
    case 'transfer':
      return {
        label: 'Transfer Kartu',
        sign: '⇄',
        badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/25',
        amountClass: 'text-sky-700 dark:text-sky-300',
      };
    default:
      return {
        label: 'Pengeluaran',
        sign: '-',
        badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
        amountClass: 'text-rose-600 dark:text-rose-400',
      };
  }
}
