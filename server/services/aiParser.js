import { STOCK_CATALOG } from './ledger.js';
import { shiftJakartaDays, toJakartaParts } from '../utils/datetime.js';

function parseIndonesianNumber(raw) {
  if (!raw) return 0;
  let cleaned = String(raw).toLowerCase().trim();
  cleaned = cleaned.replace(/^rp\.?\s*/i, '').replace(/\s+/g, '');

  let multiplier = 1;
  if (/(juta|jt)$/i.test(cleaned)) {
    multiplier = 1_000_000;
    cleaned = cleaned.replace(/(juta|jt)$/i, '');
  } else if (/(ribu|rb|k)$/i.test(cleaned)) {
    multiplier = 1_000;
    cleaned = cleaned.replace(/(ribu|rb|k)$/i, '');
  }

  // Handle Indonesian dots/commas:
  // If multiplier > 1, both "1.5jt" and "1,5jt" mean 1.5 * 1,000,000.
  if (multiplier > 1) {
    cleaned = cleaned.replace(/,/g, '.');
    const val = Number(cleaned);
    return Number.isFinite(val) ? Math.round(val * multiplier) : 0;
  }

  // Without unit suffix: "150.000" -> 150000, "1.250.000" -> 1250000
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, '');
  } else if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) {
    cleaned = cleaned.replace(/,/g, '');
  } else {
    cleaned = cleaned.replace(/\./g, '').replace(/,/g, '.');
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.round(num) : 0;
}

function extractAmountFromClause(clause) {
  // Ignore numbers tied to odometer ("km 14500", "14.500 km"), time ("jam 14:30", "08.15"), lot ("3 lot"), or price ("@ 9900", "harga 9900")
  const sanitized = clause
    .replace(/\b(?:km|kilometer)\s*[:.]?\s*[\d.,]+/gi, ' ')
    .replace(/[\d.,]+\s*(?:km|kilometer)\b/gi, ' ')
    .replace(/\bjam\s*\d{1,2}[:.]\d{2}(?:[:.]\d{2})?/gi, ' ')
    .replace(/\b\d{1,2}[:.]\d{2}\s*(?:wib|wita|wit)?\b/gi, ' ')
    .replace(/\b\d+\s*lot\b/gi, ' ')
    .replace(/(?:@|harga|di\s*harga)\s*(?:rp\.?\s*)?[\d.,]+(?:\s*(?:rb|ribu|k|jt|juta))?/gi, ' ');

  const moneyRegex = /(?:rp\.?\s*)?(\d+(?:[.,]\d+)?(?:\s*(?:juta|jt|ribu|rb|k))?)/gi;
  const candidates = [];
  let match;
  while ((match = moneyRegex.exec(sanitized)) !== null) {
    const val = parseIndonesianNumber(match[1]);
    if (val >= 100) {
      candidates.push(val);
    }
  }
  if (candidates.length > 0) {
    // Prefer amounts >= 1000 or the largest currency figure in the clause
    return Math.max(...candidates);
  }
  return 0;
}

function detectDateTime(clause) {
  const lower = clause.toLowerCase();
  const nowParts = toJakartaParts();
  let txDate = nowParts.date;
  let txTime = nowParts.time;

  if (/\bkemarin\s+lusa\b/.test(lower)) {
    txDate = shiftJakartaDays(-2).date;
  } else if (/\bkemarin\b/.test(lower)) {
    txDate = shiftJakartaDays(-1).date;
  }

  const explicitDate = lower.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (explicitDate) {
    txDate = explicitDate[1];
  }

  const timeMatch = lower.match(/\b(?:jam|pukul)\s*(\d{1,2})(?:[:.](\d{2}))?(?:[:.](\d{2}))?\b/);
  if (timeMatch) {
    let hh = Number(timeMatch[1]);
    const mm = String(Number(timeMatch[2] || 0)).padStart(2, '0');
    const ss = String(Number(timeMatch[3] || 0)).padStart(2, '0');
    if ((/\bmalam\b/.test(lower) || /\bsore\b/.test(lower)) && hh < 12) {
      hh += 12;
    }
    txTime = `${String(Math.min(23, hh)).padStart(2, '0')}:${mm}:${ss}`;
  } else if (/\btadi\s+pagi\b/.test(lower)) {
    txTime = '08:15:00';
  } else if (/\btadi\s+siang\b/.test(lower)) {
    txTime = '12:30:00';
  } else if (/\btadi\s+sore\b/.test(lower)) {
    txTime = '16:45:00';
  } else if (/\btadi\s+malam\b/.test(lower)) {
    txTime = '20:15:00';
  }

  return { txDate, txTime };
}

function detectWallets(clause, userWallets) {
  const lower = clause.toLowerCase();
  const findProvider = (provider) =>
    userWallets.find((w) => w.provider.toLowerCase() === provider || w.code.toLowerCase() === provider);

  const bca = findProvider('bca');
  const gopay = findProvider('gopay');
  const ocbc = findProvider('ocbc');
  const fallback = bca || userWallets[0];

  // Transfer pattern: "dari X ke Y" / "top up Y dari X"
  const transferFromTo = lower.match(/\bdari\s+(bca|gopay|go-pay|ocbc|nyala)\s+(?:ke|->)\s+(bca|gopay|go-pay|ocbc|nyala)\b/);
  if (transferFromTo) {
    const srcKey = transferFromTo[1].replace('go-pay', 'gopay').replace('nyala', 'ocbc');
    const dstKey = transferFromTo[2].replace('go-pay', 'gopay').replace('nyala', 'ocbc');
    return {
      sourceWallet: findProvider(srcKey) || fallback,
      targetWallet: findProvider(dstKey) || gopay || fallback,
      isTransfer: true,
    };
  }

  const topupMatch = lower.match(/\btop\s*up\s+(gopay|go-pay|bca|ocbc)\s+dari\s+(bca|gopay|go-pay|ocbc)\b/);
  if (topupMatch) {
    const dstKey = topupMatch[1].replace('go-pay', 'gopay');
    const srcKey = topupMatch[2].replace('go-pay', 'gopay');
    return {
      sourceWallet: findProvider(srcKey) || fallback,
      targetWallet: findProvider(dstKey) || gopay || fallback,
      isTransfer: true,
    };
  }

  const mentions = [];
  for (const w of userWallets) {
    const idx = lower.search(new RegExp(`\\b(${w.provider}|${w.code.toLowerCase()}|${w.name.toLowerCase()})\\b`));
    if (idx !== -1) mentions.push({ idx, wallet: w });
  }
  if (/\bgo[\s-]?pay\b/.test(lower) && gopay && !mentions.some((m) => m.wallet.id === gopay.id)) {
    mentions.push({ idx: lower.search(/\bgo[\s-]?pay\b/), wallet: gopay });
  }
  if (/\bnyala\b/.test(lower) && ocbc && !mentions.some((m) => m.wallet.id === ocbc.id)) {
    mentions.push({ idx: lower.search(/\bnyala\b/), wallet: ocbc });
  }

  mentions.sort((a, b) => a.idx - b.idx);
  if (mentions.length > 0) {
    return { sourceWallet: mentions[0].wallet, targetWallet: mentions[1]?.wallet || null, isTransfer: false };
  }

  // Smart default: small snacks / ojek / coffee default to GoPay if available, else BCA
  if (/\b(kopi|makan|snack|gojek|grab|qris|bensin|bbm|parkir|indomaret|alfamart)\b/.test(lower) && gopay) {
    return { sourceWallet: gopay, targetWallet: null, isTransfer: false };
  }
  return { sourceWallet: fallback, targetWallet: null, isTransfer: false };
}

function detectStockDetails(clause) {
  const lower = clause.toLowerCase();
  const knownTickers = Object.keys(STOCK_CATALOG);
  let ticker = knownTickers.find((t) => new RegExp(`\\b${t.toLowerCase()}\\b`).test(lower));

  if (!ticker) {
    const tickerHint = clause.match(/\bsaham\s+([A-Z]{4})\b/i);
    if (tickerHint) ticker = tickerHint[1].toUpperCase();
  }
  if (!ticker) ticker = 'BBCA';

  const lotMatch = lower.match(/\b(\d+)\s*lot\b/);
  const priceMatch = lower.match(/(?:@|harga|di\s*harga)\s*(?:rp\.?\s*)?([\d.,]+(?:\s*(?:rb|ribu|k|jt|juta))?)/i);

  const catalog = STOCK_CATALOG[ticker] || { name: `${ticker} Tbk`, sector: 'Saham', price: 5000 };
  const pricePerShare = priceMatch ? parseIndonesianNumber(priceMatch[1]) : catalog.price;
  const lots = lotMatch ? Number(lotMatch[1]) : 0;

  return {
    ticker,
    companyName: catalog.name,
    lots,
    shares: lots > 0 ? lots * 100 : 0,
    pricePerShare: pricePerShare > 0 ? pricePerShare : catalog.price,
  };
}

function detectVehicleDetails(clause, type) {
  const lower = clause.toLowerCase();
  const odoMatch =
    lower.match(/\b(?:km|odometer)\s*[:.]?\s*([\d.,]+)/i) ||
    lower.match(/([\d.,]+)\s*km\b/i);
  const odometerKm = odoMatch ? Number(odoMatch[1].replace(/[.,]/g, '')) : 0;

  const workshopMatch = clause.match(/\bdi\s+([a-zA-Z0-9\s.&'-]{3,28})(?=\s+(?:bayar|pakai|lewat|dari|km|sebesar|rp|\d)|$)/i);
  const workshop = workshopMatch ? workshopMatch[1].trim() : type === 'service_motor' ? 'Bengkel Motor / AHASS' : 'Bengkel Mobil / Resmi';

  const itemKeywords = [
    ['Ganti Oli Mesin', /\boli(\s+mesin|\s+spx|\s+mpx|\s+tmo|\s+shell)?\b/],
    ['Oli Gardan', /\boli\s+gardan\b/],
    ['Servis CVT', /\bcvt\b/],
    ['Kampas Rem', /\bkampas\s+rem\b/],
    ['Tune Up', /\btune\s*up\b/],
    ['Spooring & Balancing', /\b(spooring|balancing)\b/],
    ['Ganti Ban', /\bban\b/],
    ['Ganti Aki', /\baki\b/],
    ['Servis AC', /\bac\b/],
    ['Servis Berkala', /\b(servis|service)\s*(berkala|rutin|lengkap)?\b/],
  ];

  const items = [];
  for (const [label, regex] of itemKeywords) {
    if (regex.test(lower)) items.push(label);
  }
  if (items.length === 0) items.push(type === 'service_motor' ? 'Perawatan Motor' : 'Perawatan Mobil');

  return {
    vehicleType: type === 'service_motor' ? 'motor' : 'mobil',
    odometerKm,
    workshop,
    items,
  };
}

function classifyExpenseCategory(lower) {
  if (/\b(makan|sarapan|siang|malam|kopi|coffee|starbucks|kenangan|janji\s*jiwa|boba|minum|bakso|mie|soto|ayam|nasi|resto|cafe|kafe|gofood|grabfood|shopeefood)\b/.test(lower)) {
    return { category: 'Makanan & Minuman', subCategory: 'Kuliner & Minuman' };
  }
  if (/\b(bensin|bbm|pertamina|pertamax|pertalite|shell|vivo|bp|tol|parkir|gojek|grab|maxim|ojol|kereta|mrt|krl|transjakarta|tiket)\b/.test(lower)) {
    return { category: 'Transportasi & BBM', subCategory: 'Mobilitas' };
  }
  if (/\b(listrik|pln|air|pdam|internet|wifi|biznet|indihome|pulsa|paket\s*data|telkomsel|xl|indosat|bpjs|asuransi|netflix|spotify|youtube|icloud)\b/.test(lower)) {
    return { category: 'Tagihan & Langganan', subCategory: 'Utilitas' };
  }
  if (/\b(belanja|indomaret|alfamart|superindo|hypermart|transmart|tokopedia|shopee|lazada|baju|sepatu|skincare|groceries|sabun|beras)\b/.test(lower)) {
    return { category: 'Belanja & Kebutuhan', subCategory: 'Belanja Harian' };
  }
  if (/\b(obat|apotek|dokter|klinik|rumah\s*sakit|vitamin|kesehatan|gym|olahraga)\b/.test(lower)) {
    return { category: 'Kesehatan', subCategory: 'Medis & Kebugaran' };
  }
  if (/\b(bioskop|cgv|xxi|nonton|game|steam|hiburan|liburan|hotel|healing)\b/.test(lower)) {
    return { category: 'Hiburan & Gaya Hidup', subCategory: 'Rekreasi' };
  }
  return { category: 'Pengeluaran Umum', subCategory: 'Harian' };
}

function cleanTitle(clause, fallbackTitle) {
  let text = clause
    .replace(/\b(pakai|lewat|via|dari|masuk\s*ke|ke)\s+(kartu\s+)?(bca|gopay|go-pay|ocbc|nyala)\b/gi, '')
    .replace(/\b(kemarin|hari\s+ini|tadi\s+pagi|tadi\s+siang|tadi\s+sore|tadi\s+malam)\b/gi, '')
    .replace(/\b(?:jam|pukul)\s*\d{1,2}(?:[:.]\d{2})?(?:[:.]\d{2})?\s*(?:wib)?\b/gi, '')
    .replace(/\b(?:bayar|sebesar|senilai|total|harga)\s*(?:rp\.?\s*)?[\d.,]+(?:\s*(?:rb|ribu|k|jt|juta))?/gi, '')
    .replace(/\b(?:rp\.?\s*)?[\d.,]+\s*(?:rb|ribu|k|jt|juta)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length < 3) return fallbackTitle;
  return text.charAt(0).toUpperCase() + text.slice(1, 72);
}

export function splitMultiClauses(prompt) {
  return String(prompt || '')
    .split(/\n|;|\b(?:lalu|trs|terus|kemudian)\b/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}

export function parseIndonesianClause(clause, userWallets) {
  const lower = clause.toLowerCase();
  const { txDate, txTime } = detectDateTime(clause);
  const { sourceWallet, targetWallet, isTransfer } = detectWallets(clause, userWallets);
  let amount = extractAmountFromClause(clause);

  const isStock = /\b(saham|nabung\s+saham|beli\s+lot|dividen|bbca|bbri|bmri|bbni|tlkm|asii|goto|unvr|icbp|adro|antm|bris|ammn)\b/i.test(lower);
  const isDividend = /\bdividen\b/i.test(lower);
  const isStockSell = /\bjual\s+saham\b/i.test(lower);
  const isMotorService = /\b(motor|vario|nmax|beat|scoopy|pcx|vespa|aerox|mio|cbr|ninja|ahass|oli\s+gardan|cvt|rantai)\b/i.test(lower) &&
    /\b(servis|service|ganti|oli|kampas|ban|aki|bengkel|tune|cvt|rantai|rem)\b/i.test(lower);
  const isMobilService = /\b(mobil|avanza|innova|brio|hrv|crv|xpander|fortuner|pajero|raize|rush|auto2000|spooring|balancing|ac\s+mobil)\b/i.test(lower) &&
    /\b(servis|service|ganti|oli|kampas|ban|aki|bengkel|tune|spooring|balancing|ac)\b/i.test(lower);
  const isIncome = /\b(gaji|gajian|pemasukan|income|terima|dapat|masuk|bonus|thr|freelance|fee|refund|cashback|profit)\b/i.test(lower) &&
    !/\b(pengeluaran|bayar|beli)\b/i.test(lower);

  if (isTransfer || (/\b(transfer|top\s*up|pindah\s*saldo)\b/i.test(lower) && targetWallet)) {
    const dest = targetWallet || userWallets.find((w) => w.id !== sourceWallet.id) || sourceWallet;
    return {
      txType: 'transfer',
      walletId: sourceWallet.id,
      targetWalletId: dest.id,
      category: 'Transfer Antar Kartu',
      subCategory: `${sourceWallet.code} → ${dest.code}`,
      title: `Transfer ${sourceWallet.code} ke ${dest.code}`,
      merchantOrSource: `${sourceWallet.name} → ${dest.name}`,
      amount,
      feeAmount: 0,
      txDate,
      txTime,
      recordedVia: 'ai_auto',
      aiPrompt: clause,
      aiConfidence: amount > 0 ? 0.96 : 0.65,
      notes: `Dicatat otomatis oleh AI dari: "${clause}"`,
      metadata: { transferMode: 'internal' },
    };
  }

  if (isStock) {
    const stock = detectStockDetails(clause);
    if (amount <= 0 && stock.lots > 0 && stock.pricePerShare > 0) {
      amount = stock.lots * 100 * stock.pricePerShare;
    }
    const txType = isDividend ? 'stock_dividend' : isStockSell ? 'stock_sell' : 'stock_buy';
    const computedShares =
      stock.shares > 0 ? stock.shares : Math.max(1, Math.round(amount / (stock.pricePerShare || 1000)));
    const computedLots = stock.lots > 0 ? stock.lots : Math.max(1, Math.round(computedShares / 100));

    return {
      txType,
      walletId: sourceWallet.id,
      category: txType === 'stock_dividend' ? 'Dividen Saham' : 'Nabung Saham',
      subCategory: stock.ticker,
      title:
        txType === 'stock_dividend'
          ? `Dividen Saham ${stock.ticker}`
          : txType === 'stock_sell'
            ? `Jual Saham ${stock.ticker} (${computedLots} Lot)`
            : `Nabung Saham ${stock.ticker} (${computedLots} Lot @ Rp ${stock.pricePerShare.toLocaleString('id-ID')})`,
      merchantOrSource: stock.companyName,
      amount,
      feeAmount: 0,
      txDate,
      txTime,
      recordedVia: 'ai_auto',
      aiPrompt: clause,
      aiConfidence: amount > 0 ? 0.97 : 0.6,
      notes: `Auto-Catat AI Saham ${stock.ticker} melalui ${sourceWallet.name}`,
      metadata: {
        ticker: stock.ticker,
        companyName: stock.companyName,
        lots: computedLots,
        shares: computedShares,
        pricePerShare: stock.pricePerShare,
      },
    };
  }

  if (isMotorService || isMobilService) {
    const txType = isMotorService ? 'service_motor' : 'service_mobil';
    const vehicleMeta = detectVehicleDetails(clause, txType);
    return {
      txType,
      walletId: sourceWallet.id,
      category: 'Servis Kendaraan',
      subCategory: txType === 'service_motor' ? 'Servis Motor' : 'Servis Mobil',
      title: cleanTitle(clause, txType === 'service_motor' ? 'Servis Motor' : 'Servis Mobil'),
      merchantOrSource: vehicleMeta.workshop,
      amount,
      feeAmount: 0,
      txDate,
      txTime,
      recordedVia: 'ai_auto',
      aiPrompt: clause,
      aiConfidence: amount > 0 ? 0.95 : 0.62,
      notes: `Auto-Catat AI Servis ${vehicleMeta.vehicleType === 'motor' ? 'Motor' : 'Mobil'}`,
      metadata: {
        ...vehicleMeta,
        partsCost: Math.round(amount * 0.7),
        laborCost: Math.max(0, amount - Math.round(amount * 0.7)),
      },
    };
  }

  if (isIncome) {
    const cat = /\bgaji|gajian\b/i.test(lower)
      ? 'Gaji & Tunjangan'
      : /\bbonus|thr\b/i.test(lower)
        ? 'Bonus & THR'
        : /\bfreelance|fee|proyek|project\b/i.test(lower)
          ? 'Freelance & Bonus'
          : 'Pemasukan Lainnya';
    return {
      txType: 'income',
      walletId: sourceWallet.id,
      category: cat,
      subCategory: sourceWallet.code,
      title: cleanTitle(clause, 'Pemasukan Dana'),
      merchantOrSource: sourceWallet.name,
      amount,
      feeAmount: 0,
      txDate,
      txTime,
      recordedVia: 'ai_auto',
      aiPrompt: clause,
      aiConfidence: amount > 0 ? 0.95 : 0.6,
      notes: `Dicatat otomatis oleh AI ke ${sourceWallet.name}`,
      metadata: { sourceText: clause },
    };
  }

  const { category, subCategory } = classifyExpenseCategory(lower);
  const merchantMatch = clause.match(/\bdi\s+([a-zA-Z0-9\s.&'-]{2,26})(?=\s+(?:bayar|pakai|lewat|dari|rp|\d)|$)/i);
  const merchantOrSource = merchantMatch ? merchantMatch[1].trim() : sourceWallet.name;

  return {
    txType: 'expense',
    walletId: sourceWallet.id,
    category,
    subCategory,
    title: cleanTitle(clause, category),
    merchantOrSource,
    amount,
    feeAmount: 0,
    txDate,
    txTime,
    recordedVia: 'ai_auto',
    aiPrompt: clause,
    aiConfidence: amount > 0 ? 0.94 : 0.58,
    notes: `Auto-Catat AI via ${sourceWallet.name}`,
    metadata: { sourceText: clause },
  };
}

export async function parseFinancePromptWithAI({ prompt, wallets, aiProvider, aiApiKey }) {
  // Tier 1: Optional live Gemini / OpenAI call if user configured an API key
  const effectiveKey = aiApiKey || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || '';
  if (effectiveKey && (aiProvider === 'gemini' || (!aiProvider && process.env.GEMINI_API_KEY))) {
    try {
      const llmItems = await callGeminiStructuredParser(prompt, wallets, effectiveKey);
      if (Array.isArray(llmItems) && llmItems.length > 0) {
        return { engine: 'gemini-live', items: llmItems };
      }
    } catch {
      // Gracefully fall back to built-in Indonesian financial NLP engine
    }
  }

  const clauses = splitMultiClauses(prompt);
  const items = clauses
    .map((c) => parseIndonesianClause(c, wallets))
    .filter((item) => item.amount > 0);

  return {
    engine: 'kasbiru-nlp-v2',
    items,
  };
}

async function callGeminiStructuredParser(prompt, wallets, apiKey) {
  const walletList = wallets.map((w) => `${w.id}:${w.code}(${w.name})`).join(', ');
  const now = toJakartaParts();
  const systemInstruction = `You extract Indonesian personal finance transactions into a JSON array.
Available wallets: ${walletList}. Current Jakarta date: ${now.date}, time: ${now.time}.
Each object must have:
txType ("income"|"expense"|"service_motor"|"service_mobil"|"stock_buy"|"stock_sell"|"stock_dividend"|"transfer"),
walletId (integer from available wallets), targetWalletId (integer or null),
category (string), subCategory (string), title (string), merchantOrSource (string),
amount (positive integer IDR), feeAmount (integer), txDate ("YYYY-MM-DD"), txTime ("HH:mm:ss"),
notes (string), metadata (object with optional ticker, lots, pricePerShare, odometerKm, workshop, items).
Return ONLY valid JSON array.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemInstruction}\n\nInput:\n${prompt}` }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      }),
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;
  const parsed = JSON.parse(rawText);
  if (!Array.isArray(parsed)) return null;

  return parsed
    .filter((x) => Number(x.amount) > 0)
    .map((x) => ({
      ...x,
      recordedVia: 'ai_auto',
      aiPrompt: prompt,
      aiConfidence: 0.99,
      walletId: wallets.some((w) => w.id === Number(x.walletId)) ? Number(x.walletId) : wallets[0].id,
    }));
}
