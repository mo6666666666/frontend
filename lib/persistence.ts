import type { Conversation } from "@/types/interview";

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  length: number;
};

export type PersistedStateV1 = {
  version: 1;
  updatedAt: number;
  activeId: string;
  conversations: Conversation[];
  askedMap: Record<string, string[]>;
  courseMap: Record<string, string>;
};

export const PERSIST_KEY = "interview_state_v1";

function getBrowserStorage(): StorageLike | null {
  try {
    const ls = (globalThis as any)?.localStorage as StorageLike | undefined;
    if (!ls) return null;
    const probeKey = "__probe__";
    ls.setItem(probeKey, "1");
    ls.removeItem(probeKey);
    return ls;
  } catch {
    return null;
  }
}

export function estimateUtf16Bytes(value: string): number {
  return value.length * 2;
}

export function estimateStorageUsageBytes(storage?: StorageLike | null): number {
  const s = storage ?? getBrowserStorage();
  if (!s) return 0;
  let total = 0;
  for (let i = 0; i < s.length; i += 1) {
    const key = s.key(i);
    if (!key) continue;
    const val = s.getItem(key) ?? "";
    total += estimateUtf16Bytes(key) + estimateUtf16Bytes(val);
  }
  return total;
}

function isObject(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isRecordOfStringArray(value: unknown): value is Record<string, string[]> {
  if (!isObject(value)) return false;
  return Object.values(value).every(isStringArray);
}

function isRecordOfString(value: unknown): value is Record<string, string> {
  if (!isObject(value)) return false;
  return Object.values(value).every((v) => typeof v === "string");
}

function isConversationMessage(value: any): boolean {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    (value.role === "assistant" || value.role === "user" || value.role === "system") &&
    typeof value.content === "string" &&
    typeof value.timestamp === "number"
  );
}

function isConversation(value: any): boolean {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.roleId === "string" &&
    typeof value.createdAt === "number" &&
    typeof value.updatedAt === "number" &&
    Array.isArray(value.messages) &&
    value.messages.every(isConversationMessage)
  );
}

export function validatePersistedState(value: unknown): value is PersistedStateV1 {
  if (!isObject(value)) return false;
  if (value.version !== 1) return false;
  if (typeof value.updatedAt !== "number") return false;
  if (typeof value.activeId !== "string") return false;
  if (!Array.isArray(value.conversations) || !value.conversations.every(isConversation)) return false;
  if (!isRecordOfStringArray(value.askedMap)) return false;
  if (!isRecordOfString(value.courseMap)) return false;
  return true;
}

export function loadPersistedState(storage?: StorageLike | null): PersistedStateV1 | null {
  const s = storage ?? getBrowserStorage();
  if (!s) return null;
  const raw = s.getItem(PERSIST_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!validatePersistedState(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPersistedState(storage?: StorageLike | null): void {
  const s = storage ?? getBrowserStorage();
  if (!s) return;
  try {
    s.removeItem(PERSIST_KEY);
  } catch {}
}

export type SaveResult = {
  ok: boolean;
  bytes: number;
  nearLimit: boolean;
  message?: string;
};

const DEFAULT_QUOTA_BYTES = 5 * 1024 * 1024;
const DEFAULT_NEAR_LIMIT_RATIO = 0.8;

export function savePersistedState(
  state: PersistedStateV1,
  options?: {
    storage?: StorageLike | null;
    quotaBytes?: number;
    nearLimitRatio?: number;
  }
): SaveResult {
  const s = options?.storage ?? getBrowserStorage();
  if (!s) return { ok: false, bytes: 0, nearLimit: false, message: "浏览器存储不可用" };

  const quotaBytes = options?.quotaBytes ?? DEFAULT_QUOTA_BYTES;
  const nearLimitRatio = options?.nearLimitRatio ?? DEFAULT_NEAR_LIMIT_RATIO;

  let raw = "";
  try {
    raw = JSON.stringify(state);
  } catch (e) {
    return { ok: false, bytes: 0, nearLimit: false, message: `序列化失败：${e}` };
  }

  const bytes = estimateUtf16Bytes(raw);
  const used = estimateStorageUsageBytes(s);
  const projected = used - estimateUtf16Bytes(PERSIST_KEY) - estimateUtf16Bytes(s.getItem(PERSIST_KEY) ?? "") + estimateUtf16Bytes(PERSIST_KEY) + bytes;
  const nearLimit = projected >= quotaBytes * nearLimitRatio;

  try {
    s.setItem(PERSIST_KEY, raw);
    return { ok: true, bytes, nearLimit };
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : String(e);
    return { ok: false, bytes, nearLimit: true, message: `写入失败（可能已超出存储上限）：${msg}` };
  }
}

