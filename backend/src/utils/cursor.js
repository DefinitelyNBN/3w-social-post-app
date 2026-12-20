/**
 * Cursor helpers for feed pagination.
 *
 * We page on (createdAt, _id) descending instead of skip/limit: skip makes
 * MongoDB walk every skipped document, so page 50 costs as much as the first 50
 * pages combined. A keyset cursor stays O(limit) at any depth, and the
 * (createdAt, _id) index on Post makes it a single range scan.
 */
export function encodeCursor(createdAt, id) {
  const payload = JSON.stringify({ t: new Date(createdAt).getTime(), i: String(id) });
  return Buffer.from(payload, 'utf8').toString('base64url');
}

export function decodeCursor(cursor) {
  try {
    const parsed = JSON.parse(Buffer.from(String(cursor), 'base64url').toString('utf8'));
    if (typeof parsed.t !== 'number' || typeof parsed.i !== 'string') return null;
    return { createdAt: new Date(parsed.t), id: parsed.i };
  } catch {
    return null;
  }
}
