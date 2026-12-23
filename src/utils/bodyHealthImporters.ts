import type {
  BodyMeasurementSource,
  HealthActivitySource,
} from '../types/fitness';

export interface ParsedInbodyRecord {
  measuredDate: string;
  source: BodyMeasurementSource;
  deviceModel?: string;
  weightKg: number;
  bodyFatPct?: number;
  skeletalMuscleKg?: number;
  bodyWaterPct?: number;
  visceralFatLevel?: number;
  bmrKcal?: number;
  bmi?: number;
  inbodyScore?: number;
  waistCm?: number;
  hipCm?: number;
  notes?: string;
}

export interface ParsedHealthActivityRecord {
  logDate: string;
  source: HealthActivitySource;
  steps: number;
  sleepHours?: number;
  activeCalories?: number;
  restingHeartRate?: number;
  distanceKm?: number;
}

function normalizeDateString(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const isoMatch = trimmed.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const trMatch = trimmed.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (trMatch) {
    const [, d, m, y] = trMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return null;
}

function toNumber(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw
    .trim()
    .replace(/,/g, '.')
    .replace(/[^0-9.-]/g, '');
  if (!cleaned) return undefined;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function detectDelimiter(headerLine: string): string {
  const semicolons = (headerLine.match(/;/g) || []).length;
  const commas = (headerLine.match(/,/g) || []).length;
  const tabs = (headerLine.match(/\t/g) || []).length;
  if (tabs > commas && tabs >= semicolons) return '\t';
  if (semicolons > commas) return ';';
  return ',';
}

function normalizeHeaderKey(header: string): string {
  return header
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]/g, '');
}

function clampOpt(
  val: number | undefined,
  min: number,
  max: number,
  decimals = 1
): number | undefined {
  if (val === undefined || !Number.isFinite(val)) return undefined;
  if (val < min || val > max) return undefined;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function mapObjectToInbodyRecord(
  obj: Record<string, unknown>,
  fallbackDate: string,
  source: BodyMeasurementSource
): ParsedInbodyRecord | null {
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    normalized[normalizeHeaderKey(key)] = value;
  }

  const pickNum = (keys: string[]): number | undefined => {
    for (const k of keys) {
      if (normalized[k] !== undefined && normalized[k] !== '') {
        const n = toNumber(normalized[k]);
        if (n !== undefined) return n;
      }
    }
    return undefined;
  };

  const pickStr = (keys: string[]): string | undefined => {
    for (const k of keys) {
      const val = normalized[k];
      if (typeof val === 'string' && val.trim()) return val.trim();
    }
    return undefined;
  };

  const weightKg = clampOpt(
    pickNum(['weight', 'weightkg', 'kilo', 'agirlik', 'vucutagirligi', 'mass']),
    25,
    300,
    1
  );
  if (weightKg === undefined) return null;

  const rawDate = pickStr([
    'date',
    'testdate',
    'measureddate',
    'tarih',
    'olcumtarihi',
    'timestamp',
    'datetime',
  ]);
  const measuredDate = normalizeDateString(rawDate) || fallbackDate;

  const deviceModel = pickStr(['device', 'devicemodel', 'cihaz', 'model']);
  const detectedSource: BodyMeasurementSource =
    deviceModel?.toLowerCase().includes('tanita') ? 'tanita_csv' : source;

  return {
    measuredDate,
    source: detectedSource,
    deviceModel: deviceModel?.slice(0, 80),
    weightKg,
    bodyFatPct: clampOpt(
      pickNum([
        'pbf',
        'bodyfat',
        'bodyfatpct',
        'bodyfatpercentage',
        'fatpct',
        'yagorani',
        'vucutyagorani',
        'yag',
      ]),
      2,
      70,
      1
    ),
    skeletalMuscleKg: clampOpt(
      pickNum([
        'smm',
        'skeletalmusclemass',
        'skeletalmusclekg',
        'musclemass',
        'iskeletkasi',
        'kaskutlesi',
        'kas',
      ]),
      5,
      120,
      1
    ),
    bodyWaterPct: clampOpt(
      pickNum(['tbwpct', 'bodywaterpct', 'waterpct', 'suorani', 'vucutsuorani']),
      20,
      85,
      1
    ),
    visceralFatLevel: clampOpt(
      pickNum([
        'visceralfat',
        'visceralfatlevel',
        'vfl',
        'icorganyagi',
        'viseralyag',
      ]),
      1,
      30,
      0
    ),
    bmrKcal: clampOpt(
      pickNum(['bmr', 'bmrkcal', 'basalmetabolicrate', 'bazalmetabolizma']),
      700,
      6000,
      0
    ),
    bmi: clampOpt(pickNum(['bmi', 'vki', 'bodymassindex']), 10, 70, 1),
    inbodyScore: clampOpt(
      pickNum(['inbodyscore', 'score', 'skor', 'puan']),
      20,
      120,
      0
    ),
    waistCm: clampOpt(pickNum(['waist', 'waistcm', 'bel', 'belcevresi']), 40, 220, 1),
    hipCm: clampOpt(pickNum(['hip', 'hipcm', 'kalca', 'kalcacevresi']), 50, 240, 1),
  };
}

/**
 * InBody / Tanita CSV veya JSON dışa aktarım dosyasını ayrıştırır (en fazla 60 ölçüm).
 */
export function parseInbodyCsvOrJson(
  content: string,
  fallbackDate: string
): ParsedInbodyRecord[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const items: Record<string, unknown>[] = Array.isArray(parsed)
        ? (parsed.filter((x) => x && typeof x === 'object') as Record<string, unknown>[])
        : parsed && typeof parsed === 'object'
          ? Array.isArray((parsed as Record<string, unknown>).measurements)
            ? ((parsed as Record<string, unknown>).measurements as Record<string, unknown>[])
            : [parsed as Record<string, unknown>]
          : [];
      return items
        .map((item) => mapObjectToInbodyRecord(item, fallbackDate, 'inbody_csv'))
        .filter((r): r is ParsedInbodyRecord => r !== null)
        .slice(0, 60);
    } catch {
      return [];
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const delimiter = detectDelimiter(lines[0]);
  const headers = splitCsvLine(lines[0], delimiter);
  const results: ParsedInbodyRecord[] = [];

  for (let i = 1; i < lines.length && results.length < 60; i++) {
    const cells = splitCsvLine(lines[i], delimiter);
    if (cells.length < 2) continue;
    const rowObj: Record<string, unknown> = {};
    headers.forEach((header, idx) => {
      rowObj[header] = cells[idx] ?? '';
    });
    const record = mapObjectToInbodyRecord(rowObj, fallbackDate, 'inbody_csv');
    if (record) results.push(record);
  }
  return results;
}

/**
 * Apple Health export.xml (HealthKit), Google Fit / Health Connect JSON veya CSV
 * verilerini günlük adım, uyku, aktif kalori ve dinlenik nabız kayıtlarına dönüştürür.
 */
export function parseHealthKitOrGoogleFitExport(
  content: string,
  sourceHint?: HealthActivitySource
): ParsedHealthActivityRecord[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  // 1. Apple Health export.xml (HealthKit)
  if (trimmed.startsWith('<') && trimmed.includes('<Record')) {
    const byDate = new Map<
      string,
      {
        steps: number;
        sleepMs: number;
        activeCalories: number;
        hrSum: number;
        hrCount: number;
        distanceKm: number;
      }
    >();

    const ensureDay = (dateStr: string) => {
      let bucket = byDate.get(dateStr);
      if (!bucket) {
        bucket = {
          steps: 0,
          sleepMs: 0,
          activeCalories: 0,
          hrSum: 0,
          hrCount: 0,
          distanceKm: 0,
        };
        byDate.set(dateStr, bucket);
      }
      return bucket;
    };

    const recordRegex = /<Record\b([^>]+?)\/?>/g;
    let match: RegExpExecArray | null;
    while ((match = recordRegex.exec(trimmed)) !== null) {
      const attrs = match[1];
      const typeMatch = attrs.match(/type="([^"]+)"/);
      if (!typeMatch) continue;
      const type = typeMatch[1];

      const startMatch = attrs.match(/startDate="([^"]+)"/);
      const endMatch = attrs.match(/endDate="([^"]+)"/);
      const valueMatch = attrs.match(/value="([^"]+)"/);
      if (!startMatch) continue;

      const dateStr = normalizeDateString(startMatch[1]);
      if (!dateStr) continue;

      if (type === 'HKQuantityTypeIdentifierStepCount' && valueMatch) {
        const steps = Number(valueMatch[1]);
        if (Number.isFinite(steps) && steps > 0) {
          ensureDay(dateStr).steps += steps;
        }
      } else if (
        type === 'HKQuantityTypeIdentifierActiveEnergyBurned' &&
        valueMatch
      ) {
        const kcal = Number(valueMatch[1]);
        if (Number.isFinite(kcal) && kcal > 0) {
          ensureDay(dateStr).activeCalories += kcal;
        }
      } else if (
        type === 'HKQuantityTypeIdentifierRestingHeartRate' &&
        valueMatch
      ) {
        const bpm = Number(valueMatch[1]);
        if (Number.isFinite(bpm) && bpm >= 30 && bpm <= 180) {
          const b = ensureDay(dateStr);
          b.hrSum += bpm;
          b.hrCount += 1;
        }
      } else if (
        type === 'HKQuantityTypeIdentifierDistanceWalkingRunning' &&
        valueMatch
      ) {
        const km = Number(valueMatch[1]);
        if (Number.isFinite(km) && km > 0) {
          ensureDay(dateStr).distanceKm += km;
        }
      } else if (
        type === 'HKCategoryTypeIdentifierSleepAnalysis' &&
        endMatch
      ) {
        const val = valueMatch?.[1] || '';
        const isAwake = val.includes('Awake');
        if (!isAwake) {
          const startTs = Date.parse(startMatch[1]);
          const endTs = Date.parse(endMatch[1]);
          if (Number.isFinite(startTs) && Number.isFinite(endTs) && endTs > startTs) {
            const wakeDate = normalizeDateString(endMatch[1]) || dateStr;
            ensureDay(wakeDate).sleepMs += endTs - startTs;
          }
        }
      }
    }

    return Array.from(byDate.entries())
      .map(([logDate, data]): ParsedHealthActivityRecord => ({
        logDate,
        source: sourceHint || 'apple_health',
        steps: Math.min(200000, Math.round(data.steps)),
        sleepHours:
          data.sleepMs > 0
            ? clampOpt(data.sleepMs / 3_600_000, 0.5, 24, 1)
            : undefined,
        activeCalories:
          data.activeCalories > 0
            ? Math.min(15000, Math.round(data.activeCalories))
            : undefined,
        restingHeartRate:
          data.hrCount > 0
            ? Math.round(data.hrSum / data.hrCount)
            : undefined,
        distanceKm:
          data.distanceKm > 0
            ? clampOpt(data.distanceKm, 0, 250, 2)
            : undefined,
      }))
      .sort((a, b) => b.logDate.localeCompare(a.logDate))
      .slice(0, 90);
  }

  // 2. JSON (Google Fit / Health Connect / Apple Health JSON)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const list: Record<string, unknown>[] = Array.isArray(parsed)
        ? (parsed.filter((x) => x && typeof x === 'object') as Record<string, unknown>[])
        : parsed && typeof parsed === 'object'
          ? Array.isArray((parsed as Record<string, unknown>).days)
            ? ((parsed as Record<string, unknown>).days as Record<string, unknown>[])
            : Array.isArray((parsed as Record<string, unknown>).records)
              ? ((parsed as Record<string, unknown>).records as Record<string, unknown>[])
              : Array.isArray((parsed as Record<string, unknown>).bucket)
                ? ((parsed as Record<string, unknown>).bucket as Record<string, unknown>[])
                : [parsed as Record<string, unknown>]
          : [];

      const out: ParsedHealthActivityRecord[] = [];
      for (const rawItem of list) {
        const normalized: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rawItem)) {
          normalized[normalizeHeaderKey(k)] = v;
        }
        const dateStr = normalizeDateString(
          String(
            normalized.date ||
              normalized.logdate ||
              normalized.day ||
              normalized.tarih ||
              normalized.starttimemillis ||
              ''
          )
        );
        if (!dateStr) continue;
        const steps = Math.max(
          0,
          Math.min(
            200000,
            Math.round(
              toNumber(
                normalized.steps ??
                  normalized.stepcount ??
                  normalized.adim ??
                  normalized.adimsayisi
              ) ?? 0
            )
          )
        );
        const sleepRaw = toNumber(
          normalized.sleephours ??
            normalized.sleep ??
            normalized.uyku ??
            normalized.uykusaati
        );
        const sleepMinRaw = toNumber(normalized.sleepminutes ?? normalized.uykudakika);
        const sleepHours = clampOpt(
          sleepRaw !== undefined
            ? sleepRaw
            : sleepMinRaw !== undefined
              ? sleepMinRaw / 60
              : undefined,
          0.5,
          24,
          1
        );
        const activeCalories = clampOpt(
          toNumber(
            normalized.activecalories ??
              normalized.calories ??
              normalized.aktifkalori
          ),
          0,
          15000,
          0
        );
        const restingHeartRate = clampOpt(
          toNumber(
            normalized.restingheartrate ??
              normalized.heartrate ??
              normalized.dinleniknabiz ??
              normalized.nabiz
          ),
          30,
          220,
          0
        );
        const distanceKm = clampOpt(
          toNumber(normalized.distancekm ?? normalized.distance ?? normalized.mesafe),
          0,
          250,
          2
        );
        out.push({
          logDate: dateStr,
          source: sourceHint || 'google_fit',
          steps,
          sleepHours,
          activeCalories,
          restingHeartRate,
          distanceKm,
        });
      }
      return out.sort((a, b) => b.logDate.localeCompare(a.logDate)).slice(0, 90);
    } catch {
      return [];
    }
  }

  // 3. CSV (Google Fit Takeout "Daily activity metrics.csv" veya Apple Health CSV)
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const delimiter = detectDelimiter(lines[0]);
  const headers = splitCsvLine(lines[0], delimiter).map(normalizeHeaderKey);
  const results: ParsedHealthActivityRecord[] = [];

  for (let i = 1; i < lines.length && results.length < 90; i++) {
    const cells = splitCsvLine(lines[i], delimiter);
    if (cells.length < 2) continue;
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cells[idx] ?? '';
    });

    const dateStr = normalizeDateString(
      row.date || row.logdate || row.day || row.tarih || ''
    );
    if (!dateStr) continue;

    const steps = Math.max(
      0,
      Math.min(
        200000,
        Math.round(
          toNumber(
            row.stepcount || row.steps || row.adim || row.adimsayisi || '0'
          ) ?? 0
        )
      )
    );
    const sleepHrs = toNumber(row.sleephours || row.sleep || row.uyku || row.uykusaati);
    const sleepMin = toNumber(row.sleepminutes || row.sleepdurationms);
    const sleepHours = clampOpt(
      sleepHrs !== undefined
        ? sleepHrs
        : sleepMin !== undefined
          ? sleepMin > 10000
            ? sleepMin / 3_600_000
            : sleepMin / 60
          : undefined,
      0.5,
      24,
      1
    );
    const activeCalories = clampOpt(
      toNumber(row.calorieskcal || row.activecalories || row.calories || row.aktifkalori),
      0,
      15000,
      0
    );
    const restingHeartRate = clampOpt(
      toNumber(
        row.averageheartratebpm ||
          row.restingheartrate ||
          row.heartrate ||
          row.nabiz
      ),
      30,
      220,
      0
    );
    const distanceM = toNumber(row.distancem);
    const distanceKm = clampOpt(
      toNumber(row.distancekm || row.mesafe) ??
        (distanceM !== undefined ? distanceM / 1000 : undefined),
      0,
      250,
      2
    );

    results.push({
      logDate: dateStr,
      source: sourceHint || 'google_fit',
      steps,
      sleepHours,
      activeCalories,
      restingHeartRate,
      distanceKm,
    });
  }

  return results.sort((a, b) => b.logDate.localeCompare(a.logDate)).slice(0, 90);
}
