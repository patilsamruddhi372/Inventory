import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import TextRecognition from '@react-native-ml-kit/text-recognition';

type DBItemLike = {
  id: string;
  name: string;
  unit?: string;
  gstRate?: number;
  purchasePrice?: number;
};

export type ScannedLineItem = {
  name: string;
  quantity: number;
  unit?: string;
  rate: number;
  amount: number;
  matchedItem?: DBItemLike;
};

export type ScannedPOData = {
  format?: 'PO' | 'Invoice' | 'Unknown';
  invoiceNumber?: string;
  poNumber?: string;
  date?: string;
  supplierName?: string;
  gstin?: string;
  subtotal?: number;
  tax?: number;
  total?: number;
  items?: ScannedLineItem[];
  rawText?: string;
  confidence: { overall: number; fields: Record<string, number> };
  debug?: {
    inputUri: string;
    localUri?: string;
    preparedUri?: string;
    triedUris?: string[];
    fileInfoLocal?: any;
    fileInfoPrepared?: any;
    rawTextLength?: number;
    itemRowsSample?: string[];
    ocrError?: string;
  };
};

function safeTrim(s: string) {
  return (s || '').replace(/\s+/g, ' ').trim();
}

function parseNumberLoose(s: string): number | null {
  if (!s) return null;
  const cleaned = s.replace(/[₹,]/g, '').replace(/\s+/g, '').replace(/O/g, '0').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function detectFormat(text: string): 'PO' | 'Invoice' | 'Unknown' {
  const t = text.toLowerCase();
  const po = /\bpurchase\s*order\b/.test(t) || /\bpo\b/.test(t) || /\bp\.o\.\b/.test(t);
  const inv = /\binvoice\b/.test(t) || /\btax\s*invoice\b/.test(t) || /\bbill\b/.test(t);
  if (po && !inv) return 'PO';
  if (inv && !po) return 'Invoice';
  if (po && inv) return 'PO';
  return 'Unknown';
}

function extractGSTIN(text: string): string {
  const m = text.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]\b/i);
  return m?.[0]?.toUpperCase() ?? '';
}

function extractInvoiceNo(text: string): string {
  const m =
    text.match(/\b(?:invoice|inv|bill)\s*(?:no|number|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-\/]{2,})\b/i) ||
    text.match(/\bINV\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-\/]{2,})\b/i);
  return m?.[1] ?? '';
}

function extractPONo(text: string): string {
  const m =
    text.match(/\b(?:purchase\s*order|po|p\.o\.|order)\s*(?:no|number|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-\/]{2,})\b/i) ||
    text.match(/\bPO\s*#\s*([A-Z0-9][A-Z0-9\-\/]{2,})\b/i);
  return m?.[1] ?? '';
}

function normalizeDateToISO(raw: string): string | '' {
  const s = raw.trim();

  const iso = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const m = s.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);
  if (!m) return '';

  const dd = m[1].padStart(2, '0');
  const mm = m[2].padStart(2, '0');
  let yyyy = m[3];
  if (yyyy.length === 2) yyyy = `20${yyyy}`;
  return `${yyyy}-${mm}-${dd}`;
}

function extractDate(text: string): string {
  const prefer =
    text.match(
      /\b(?:po\s*date|order\s*date|date)\s*[:\-]?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}-\d{2}-\d{2})\b/i
    )?.[1] ?? '';

  if (prefer) return normalizeDateToISO(prefer) || prefer;

  const m =
    text.match(/\b(\d{4}-\d{2}-\d{2})\b/) ||
    text.match(/\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})\b/);

  if (!m?.[1]) return '';
  return normalizeDateToISO(m[1]) || m[1];
}

function extractSupplierName(text: string): string {
  const lines = text.split(/\r?\n/).map(safeTrim).filter(Boolean);

  const labelMatch =
    text.match(/\b(?:supplier|vendor|seller|from)\s*[:\-]\s*(.+)$/im)?.[1] ||
    text.match(/\b(?:supplier|vendor|seller)\b\s+(.+)$/im)?.[1];

  if (labelMatch) {
    const s = safeTrim(labelMatch);
    if (s && s.length > 2 && !/^[\d\W]+$/.test(s)) return s;
  }

  const skip = ['purchase order', 'po', 'invoice', 'tax invoice', 'gstin', 'date', 'phone', 'email', 'ship to', 'bill to'];
  for (const line of lines.slice(0, 14)) {
    const low = line.toLowerCase();
    if (skip.some((k) => low.startsWith(k))) continue;
    if (line.length < 3) continue;
    if (/^[\d\W]+$/.test(line)) continue;
    return line;
  }

  return lines[0] ?? '';
}

/* ======================= ITEMS (IMPROVED) ======================= */

const unitWords = ['pcs', 'pc', 'piece', 'kg', 'g', 'ltr', 'l', 'box', 'nos', 'no', 'unit', 'pkt', 'pack'];
const unitRe = new RegExp(`\\b(${unitWords.join('|')})\\b`, 'i');

const stopRe =
  /\b(grand\s*total|subtotal|total\s*amount|net\s*payable|amount\s*payable|terms|authorized\s*signatory)\b/i;

const headerRe =
  /^(sr|sno|sl|hsn|sac|description|item|particular|qty|quantity|rate|price|amount|total|gst|cgst|sgst|igst)\b/i;

function escReg(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Pick best qty/rate/amount from ANY 2-3 numbers in row (handles extra columns)
function pickBestQRA(numTokens: string[]) {
  const nums = numTokens.map((t) => parseNumberLoose(t)).map((n) => (n == null ? NaN : n));
  const n = nums.length;

  // if only 2 numbers -> qty/rate
  if (n === 2 && Number.isFinite(nums[0]) && Number.isFinite(nums[1])) {
    const qty = nums[0];
    const rate = nums[1];
    const amount = qty * rate;
    return { qty, rate, amount, idx: [0, 1] as const };
  }

  // search best combination among last ~8 numbers (avoid picking random numbers in address)
  const start = Math.max(0, n - 8);
  let best: { qty: number; rate: number; amount: number; idx: [number, number, number]; err: number; penalty: number } | null =
    null;

  for (let i = start; i < n; i++) {
    for (let j = start; j < n; j++) {
      if (j === i) continue;
      const qty = nums[i];
      const rate = nums[j];
      if (!Number.isFinite(qty) || !Number.isFinite(rate)) continue;
      if (qty <= 0 || rate < 0) continue;

      // amount index k
      for (let k = start; k < n; k++) {
        if (k === i || k === j) continue;
        const amount = nums[k];
        if (!Number.isFinite(amount)) continue;
        if (amount <= 0) continue;

        const expected = qty * rate;
        const err = Math.abs(amount - expected) / Math.max(1, expected);

        // penalty: prefer amount near end, qty smaller-ish, rate not tiny GST%
        let penalty = 0;
        penalty += (n - 1 - k) * 0.01; // prefer later amount
        if (rate > 0 && rate < 1) penalty += 0.5;
        if (rate >= 1 && rate <= 30 && amount > 500 && qty > 1) penalty += 0.15; // maybe GST% mistaken
        if (qty > 100000) penalty += 0.3;
        if (rate > 10000000) penalty += 0.3;

        const score = err + penalty;

        if (!best || score < best.err + best.penalty) {
          best = { qty, rate, amount, idx: [i, j, k], err, penalty };
        }
      }
    }
  }

  // accept only reasonable fits; else fallback to last 2
  if (best && best.err <= 0.35) return best;

  // fallback: last 2 as qty/rate
  const qty = nums[n - 2];
  const rate = nums[n - 1];
  if (Number.isFinite(qty) && Number.isFinite(rate) && qty > 0 && rate >= 0) {
    return { qty, rate, amount: qty * rate, idx: [n - 2, n - 1] as const };
  }

  return null;
}

function removeTokenOnce(src: string, token: string) {
  const re = new RegExp(`\\b${escReg(token)}\\b`);
  return src.replace(re, ' ');
}

function normalizeName(name: string) {
  name = name.replace(/\bhsn\s*\d+\b/gi, ' ');
  name = name.replace(/^\d+\s+/, ' ');
  return safeTrim(name);
}

function tryParseRow(rowText: string, forcedName?: string) {
  const row = rowText.replace(/\s+/g, ' ').trim();
  if (!row || headerRe.test(row) || stopRe.test(row)) return null;

  // qty x rate (= amount)
  const mult = row.match(
    /\b(\d+(?:\.\d+)?)\s*[xX*]\s*(\d+(?:\.\d+)?)(?:\s*=?\s*(\d+(?:\.\d+)?))?\b/
  );
  let qty: number | null = null;
  let rate: number | null = null;
  let amount: number | null = null;

  const numTokens = row.match(/([0-9]+(?:\.[0-9]+)?)/g) || [];

  if (mult) {
    qty = parseNumberLoose(mult[1]);
    rate = parseNumberLoose(mult[2]);
    amount = mult[3] ? parseNumberLoose(mult[3]) : (qty != null && rate != null ? qty * rate : null);
  } else {
    const picked = pickBestQRA(numTokens);
    if (!picked) return null;
    qty = picked.qty;
    rate = picked.rate;
    amount = picked.amount;
  }

  if (qty == null || rate == null || amount == null) return null;
  if (qty <= 0 || rate < 0 || amount <= 0) return null;

  const unit = row.match(unitRe)?.[1]?.toLowerCase();

  let name = forcedName?.trim() || row;

  // If not forcedName, remove chosen numeric tokens to get name
  if (!forcedName) {
    // remove a few numeric tokens from text (best-effort)
    // remove last 4 numeric tokens (safe for most layouts)
    const toRemove = numTokens.slice(-4);
    for (const t of toRemove) name = removeTokenOnce(name, t);
    if (unit) name = name.replace(new RegExp(`\\b${escReg(unit)}\\b`, 'i'), ' ');
    name = normalizeName(name);
  } else {
    name = normalizeName(forcedName);
  }

  if (name.length < 2) return null;
  if (/^[\d\W]+$/.test(name)) return null;
  if (stopRe.test(name)) return null;

  // sanity fix
  if (amount < rate && qty > 0) amount = qty * rate;

  return { name, quantity: qty, unit, rate, amount } as ScannedLineItem;
}

function extractItemsFromTextLines(rawText: string): { items: ScannedLineItem[]; rowsSample: string[] } {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\t+/g, ' ').trim())
    .filter(Boolean);

  // start after header if found
  let startIndex = 0;
  for (let i = 0; i < Math.min(lines.length, 80); i++) {
    const l = lines[i].toLowerCase();
    if (/(description|item|particular)/.test(l) && /(qty|quantity)/.test(l) && /(rate|price|amount|total)/.test(l)) {
      startIndex = i + 1;
      break;
    }
  }

  const hasDigits = (s: string) => /\d/.test(s);
  const isMostlyNumeric = (s: string) => /^[\s0-9.,\-xX*@/]+$/.test(s);

  const items: ScannedLineItem[] = [];
  const rowsSample: string[] = [];
  let pendingNameParts: string[] = [];

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];
    if (stopRe.test(line)) break;
    if (headerRe.test(line)) continue;

    // name-only line
    if (!hasDigits(line)) {
      const t = safeTrim(line);
      if (t && t.length > 2 && !/^[\d\W]+$/.test(t)) {
        pendingNameParts.push(t);
        if (pendingNameParts.length > 3) pendingNameParts.shift();
      }
      continue;
    }

    const pendingName = normalizeName(pendingNameParts.join(' '));
    let parsed: ScannedLineItem | null = null;
    let consumed = 1;

    // join next 0..3 lines
    for (let w = 0; w <= 3; w++) {
      if (i + w >= lines.length) break;
      const joined = safeTrim([line, ...lines.slice(i + 1, i + w + 1)].join(' '));

      if (rowsSample.length < 12) rowsSample.push(joined);

      const forced = pendingName && isMostlyNumeric(joined) ? pendingName : undefined;
      parsed = tryParseRow(joined, forced);

      if (parsed) {
        consumed = w + 1;
        break;
      }
    }

    if (parsed) {
      items.push(parsed);
      pendingNameParts = [];
      i += consumed - 1;
    }
  }

  // de-dup
  const seen = new Set<string>();
  const finalItems = items.filter((it) => {
    const k = `${it.name.toLowerCase()}|${it.quantity}|${it.rate}|${it.amount}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return { items: finalItems, rowsSample };
}

function extractItemsRegexFallback(rawText: string): ScannedLineItem[] {
  const flat = safeTrim(rawText.replace(/\r?\n/g, ' '));
  const unitGroup = unitWords.join('|');

  const re = new RegExp(
    `([A-Za-z][A-Za-z0-9 &().,/_-]{2,}?)\\s+(\\d+(?:\\.\\d+)?)\\s*(?:(${unitGroup}))?\\s+(\\d+(?:\\.\\d+)?)(?:\\s+(\\d+(?:\\.\\d+)?))?`,
    'gi'
  );

  const badName = /\b(total|subtotal|grand|gst|cgst|sgst|igst|amount|tax|terms)\b/i;

  const out: ScannedLineItem[] = [];
  let m: RegExpExecArray | null;

  while ((m = re.exec(flat))) {
    const name = normalizeName(m[1] || '');
    if (!name || badName.test(name)) continue;

    const qty = parseNumberLoose(m[2] || '');
    const unit = m[3]?.toLowerCase();
    const rate = parseNumberLoose(m[4] || '');
    let amount = m[5] ? parseNumberLoose(m[5]) : null;

    if (qty == null || rate == null) continue;
    if (qty <= 0 || rate < 0) continue;

    if (amount == null) amount = qty * rate;

    // sanity: amount should be close to qty*rate else ignore this match
    const expected = qty * rate;
    const err = Math.abs(amount - expected) / Math.max(1, expected);
    if (err > 0.5) continue;

    out.push({ name, quantity: qty, unit, rate, amount });
  }

  // de-dup
  const seen = new Set<string>();
  return out.filter((it) => {
    const k = `${it.name.toLowerCase()}|${it.quantity}|${it.rate}|${it.amount}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function extractItemsUnified(rawText: string): { items: ScannedLineItem[]; rowsSample: string[] } {
  const t1 = extractItemsFromTextLines(rawText);
  if (t1.items.length > 0) return t1;

  const t2 = extractItemsRegexFallback(rawText);
  return { items: t2, rowsSample: t1.rowsSample };
}

/* ======================= OCR FILE HANDLING ======================= */

async function ensureFileUri(uri: string): Promise<string> {
  if (!uri) throw new Error('No image URI provided');

  if (uri.startsWith('/')) return `file://${uri}`;
  if (uri.startsWith('file://')) return uri;

  const cacheDir = FileSystem.cacheDirectory;
  if (!cacheDir) throw new Error('FileSystem.cacheDirectory not available');

  if (uri.startsWith('content://')) {
    const dest = `${cacheDir}scan-${Date.now()}.jpg`;
    await FileSystem.copyAsync({ from: uri, to: dest });
    const info = await FileSystem.getInfoAsync(dest);
    if (!info.exists || !info.size) throw new Error(`content:// copy failed (empty): ${dest}`);
    return dest;
  }

  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    const dest = `${cacheDir}scan-${Date.now()}.jpg`;
    const dl = await FileSystem.downloadAsync(uri, dest);
    return dl.uri;
  }

  if (uri.startsWith('data:')) {
    const base64 = uri.split(',')[1];
    if (!base64) throw new Error('Invalid data URI');
    const dest = `${cacheDir}scan-${Date.now()}.jpg`;
    await FileSystem.writeAsStringAsync(dest, base64, { encoding: FileSystem.EncodingType.Base64 });
    return dest;
  }

  if (uri.startsWith('ph://')) {
    throw new Error(`iOS ph:// not supported directly. Convert to file:// first. Got: ${uri}`);
  }

  return uri;
}

async function prepareImageForOcr(localUri: string): Promise<string> {
  const out = await ImageManipulator.manipulateAsync(localUri, [], {
    format: ImageManipulator.SaveFormat.JPEG,
    compress: 1,
  });
  return out.uri;
}

function stripFileScheme(u: string) {
  return u.startsWith('file://') ? u.replace('file://', '') : u;
}

async function recognizeTryMany(uris: string[]) {
  const tried: string[] = [];
  let lastErr: any = null;

  for (const u of uris) {
    if (!u) continue;
    if (tried.includes(u)) continue;
    tried.push(u);

    try {
      const result: any = await TextRecognition.recognize(u);
      const text = safeTrim(typeof result?.text === 'string' ? result.text : '');
      return { text, result, tried };
    } catch (e) {
      lastErr = e;
    }
  }

  throw lastErr || new Error('OCR failed');
}

function confidenceFrom(fields: Record<string, boolean>, itemCount: number) {
  const scores: Record<string, number> = {};
  let total = 0;
  let max = 0;
  const add = (k: string, w: number) => {
    max += w;
    scores[k] = fields[k] ? 1 : 0;
    total += fields[k] ? w : 0;
  };

  add('ocr', 0.4);
  add('docNo', 0.2);
  add('date', 0.15);
  add('supplier', 0.1);
  add('items', 0.15);

  const overall = max ? Math.min(1, Math.max(0, total / max)) : 0;
  return { overall, fields: scores };
}

export default class MLKitInvoiceScanner {
  static async scanPO(imageUri: string): Promise<ScannedPOData> {
    return this.extractData(imageUri);
  }

  static async extractData(imageUri: string): Promise<ScannedPOData> {
    const debug: ScannedPOData['debug'] = { inputUri: imageUri };

    try {
      const localUri = await ensureFileUri(imageUri);
      debug.localUri = localUri;
      debug.fileInfoLocal = await FileSystem.getInfoAsync(localUri);

      let preparedUri = localUri;
      try {
        preparedUri = await prepareImageForOcr(localUri);
      } catch {
        preparedUri = localUri;
      }
      debug.preparedUri = preparedUri;
      debug.fileInfoPrepared = await FileSystem.getInfoAsync(preparedUri);

      const candidates =
        Platform.OS === 'android'
          ? [stripFileScheme(preparedUri), preparedUri, stripFileScheme(localUri), localUri]
          : [preparedUri, localUri, stripFileScheme(preparedUri), stripFileScheme(localUri)];

      const { text: rawText, result, tried } = await recognizeTryMany(candidates);
      debug.triedUris = tried;
      debug.rawTextLength = rawText.length;

      if (!rawText) {
        return {
          format: 'Unknown',
          items: [],
          rawText: '',
          confidence: { overall: 0, fields: { ocr: 0 } },
          debug,
        };
      }

      const format = detectFormat(rawText);
      const gstin = extractGSTIN(rawText);
      const poNumber = extractPONo(rawText);
      const invoiceNumber = extractInvoiceNo(rawText);
      const date = extractDate(rawText);
      const supplierName = extractSupplierName(rawText);

      const { items, rowsSample } = extractItemsUnified(rawText);
      debug.itemRowsSample = rowsSample;

      const conf = confidenceFrom(
        {
          ocr: true,
          docNo: !!poNumber || !!invoiceNumber,
          date: !!date,
          supplier: !!supplierName || !!gstin,
          items: items.length > 0,
        },
        items.length
      );

      return {
        format,
        gstin: gstin || undefined,
        poNumber: poNumber || undefined,
        invoiceNumber: invoiceNumber || undefined,
        date: date || undefined,
        supplierName: supplierName || undefined,
        items,
        rawText,
        confidence: conf,
        debug,
      };
    } catch (e: any) {
      debug.ocrError = typeof e?.message === 'string' ? e.message : JSON.stringify(e);
      return {
        format: 'Unknown',
        items: [],
        rawText: '',
        confidence: { overall: 0, fields: { ocr: 0 } },
        debug,
      };
    }
  }

  static matchWithDatabase(items: ScannedLineItem[], dbItems: DBItemLike[]): ScannedLineItem[] {
    const norm = (s: string) =>
      s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();

    const score = (a: string, b: string) => {
      const A = new Set(norm(a).split(' ').filter(Boolean));
      const B = new Set(norm(b).split(' ').filter(Boolean));
      if (!A.size || !B.size) return 0;
      let inter = 0;
      A.forEach((t) => B.has(t) && (inter += 1));
      return inter / Math.max(A.size, B.size);
    };

    return items.map((it) => {
      let best: DBItemLike | undefined;
      let bestScore = 0;
      for (const db of dbItems) {
        const s = score(it.name, db.name);
        if (s > bestScore) {
          bestScore = s;
          best = db;
        }
      }
      return best && bestScore >= 0.45 ? { ...it, matchedItem: best } : it;
    });
  }
}