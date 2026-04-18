/**
 * 将下划线命名转换为驼峰命名
 */
function underscoreToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * 将驼峰命名转换为下划线命名
 */
function camelToUnderscore(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * 递归转换对象键名从下划线到驼峰
 */
export function convertKeysToCamelCase(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => convertKeysToCamelCase(item));
  }

  if (typeof obj !== 'object') {
    return obj;
  }

  const result: Record<string, any> = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const camelKey = underscoreToCamel(key);
      result[camelKey] = convertKeysToCamelCase(obj[key]);
    }
  }
  return result;
}

/**
 * 递归转换对象键名从驼峰到下划线（用于请求体）
 */
export function convertKeysToUnderscore(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => convertKeysToUnderscore(item));
  }

  if (typeof obj !== 'object') {
    return obj;
  }

  const result: Record<string, any> = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const underscoreKey = camelToUnderscore(key);
      result[underscoreKey] = convertKeysToUnderscore(obj[key]);
    }
  }
  return result;
}

/**
 * 转换特定字段从下划线到驼峰
 * 用于处理后端返回的特定数据结构
 */
export function convertAuthResponse(data: any): any {
  if (!data) return data;

  const converted = convertKeysToCamelCase(data);

  // 确保关键字段存在
  if (converted.userId && !converted.user_id) {
    // 已经转换成功
  } else if (data.user_id) {
    converted.userId = data.user_id;
  }

  return converted;
}