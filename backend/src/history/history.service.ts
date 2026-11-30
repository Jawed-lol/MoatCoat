import { randomBytes } from 'node:crypto';
import { getScansCollection } from '../db/mongo.js';
import { ScanHistory, PaginatedScans, HeaderResult, ChartDataPoint } from './history.model.js';
import { ObjectId } from 'mongodb';
import { SCORED_HEADERS } from '../scan/scoring/constants.js';

const ALLOWED_HEADERS = new Set(SCORED_HEADERS.map((rule) => rule.name.toLowerCase()));

function scansCollection() {
  return getScansCollection();
}

function filterHeaders(headers: HeaderResult[]): HeaderResult[] {
  return headers.filter((h) => ALLOWED_HEADERS.has(h.name.toLowerCase()));
}

export async function saveScan(
  userId: string,
  scanData: {
    url: string;
    grade: string;
    score: number;
    maxScore: number;
    headers: HeaderResult[];
    gradeMessage: string;
    scheduledScanId?: ObjectId;
  }
): Promise<ScanHistory> {
  const scans = scansCollection();
  const now = new Date();

  const history: ScanHistory = {
    userId: new ObjectId(userId),
    url: scanData.url,
    scannedAt: now,
    grade: scanData.grade,
    score: scanData.score,
    maxScore: scanData.maxScore,
    headers: filterHeaders(scanData.headers),
    gradeMessage: scanData.gradeMessage,
    isPublic: false,
    scheduledScanId: scanData.scheduledScanId,
  };

  const result = await scans.insertOne(history);
  history._id = result.insertedId;
  return history;
}

export async function getScanHistory(
  userId: string,
  page = 1,
  limit = 20
): Promise<PaginatedScans> {
  const scans = scansCollection();
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    scans
      .find({ userId: new ObjectId(userId) })
      .sort({ scannedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    scans.countDocuments({ userId: new ObjectId(userId) }),
  ]);

  return {
    scans: items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getScanById(userId: string, scanId: string): Promise<ScanHistory | null> {
  const scans = scansCollection();
  const scan = await scans.findOne({
    _id: new ObjectId(scanId),
    userId: new ObjectId(userId),
  });
  return scan || null;
}

export async function getScanHistoryByUrl(userId: string, url: string): Promise<ChartDataPoint[]> {
  const scans = scansCollection();
  // Stored URLs are the post-fetch normalised form, which always carries a trailing
  // slash on the root path. A pasted URL usually does not, so the same page used to
  // look empty. Query both spellings rather than rewriting stored data.
  const candidates = chartUrlCandidates(url);
  const items = await scans
    .find({ userId: new ObjectId(userId), url: { $in: candidates } })
    .sort({ scannedAt: 1 })
    .project({ scannedAt: 1, score: 1, grade: 1, _id: 0 })
    .toArray();

  return items.map((item) => ({
    date: item.scannedAt.toISOString(),
    score: item.score,
    grade: item.grade,
  }));
}

/** The stored form plus the form a pasted URL would take, deduped. */
function chartUrlCandidates(value: string): string[] {
  let normalised: string;
  try {
    normalised = new URL(value).toString();
  } catch {
    // Not a URL at all: compare it verbatim rather than dropping the lookup.
    return [value];
  }
  const withoutTrailingSlash = normalised.replace(/\/$/, '');
  return [...new Set([normalised, withoutTrailingSlash])];
}

export async function getScanByShareToken(token: string): Promise<ScanHistory | null> {
  const scans = scansCollection();
  const scan = await scans.findOne({ shareToken: token, isPublic: true });
  return scan || null;
}

export async function generateShareToken(scanId: string, userId: string): Promise<string> {
  const scans = scansCollection();
  const scan = await scans.findOne({ _id: new ObjectId(scanId), userId: new ObjectId(userId) });
  if (!scan) throw new Error('Scan not found');
  // Sharing twice must not break the link already handed out.
  if (scan.isPublic && scan.shareToken) return scan.shareToken;

  const token = randomBytes(16).toString('hex');
  await scans.updateOne({ _id: scan._id }, { $set: { isPublic: true, shareToken: token } });
  return token;
}

export async function revokeShareToken(scanId: string, userId: string): Promise<boolean> {
  const scans = scansCollection();
  // isPublic in the filter: a scan that is not yours or not shared matches nothing, so
  // the caller can tell a real revoke from an attempt it must answer 404 to.
  const result = await scans.updateOne(
    { _id: new ObjectId(scanId), userId: new ObjectId(userId), isPublic: true },
    { $set: { isPublic: false }, $unset: { shareToken: '' } }
  );
  return result.modifiedCount > 0;
}
