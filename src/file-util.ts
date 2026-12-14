/** 先頭バイトの署名から判定したファイルの種類 */
export interface FileType {
  /** 拡張子(ドットなし) */
  ext: string;
  /** MIMEタイプ */
  mime: string;
}

/** バイナリとして受け付ける値。Node.js の Buffer も ArrayBufferView として渡せる */
export type BinaryInput = ArrayBuffer | ArrayBufferView;

const DATA_URL_PATTERN = /^data:([^;,]+)?(?:;[^,]*)?;base64,(.*)$/s;

const DEFAULT_MIME_TYPE = 'application/octet-stream';

/** 種類の判定に使う先頭の base64 の文字数。ZIP の中のエントリ名を探すため数KB分を見る */
const SIGNATURE_BASE64_LENGTH = 16384;

const SVG_PATTERN = /^\ufeff?\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i;

const OFFICE_FILE_TYPES: { entry: string; type: FileType; }[] = [
  { entry: 'word/', type: { ext: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' } },
  { entry: 'xl/', type: { ext: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } },
  { entry: 'ppt/', type: { ext: 'pptx', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' } }
];

/** ftyp ボックスのブランドのうち、AVIF を表すもの */
const AVIF_BRANDS = ['avif', 'avis'];

const toBytes = (data: BinaryInput): Uint8Array => {
  return data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
};

const toArrayBuffer = (data: BinaryInput): ArrayBuffer => toBytes(data).slice().buffer as ArrayBuffer;

const startsWith = (bytes: Uint8Array, signature: number[] | string, offset: number = 0): boolean => {
  const expected = typeof signature === 'string' ? Array.from(signature, c => c.charCodeAt(0)) : signature;
  if (bytes.length < offset + expected.length) {
    return false;
  }
  return expected.every((value, i) => bytes[offset + i] === value);
};

/**
 * ISOBMFF の ftyp ボックスに並ぶブランドを返す
 * 8バイト目からメジャーブランド、16バイト目から互換ブランドが4文字ずつ並ぶ
 *
 * @param {Uint8Array} bytes
 * @returns {string[]}
 */
const readBrands = (bytes: Uint8Array): string[] => {
  const end = Math.min(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0), bytes.length);
  const text = new TextDecoder('latin1').decode(bytes.subarray(0, end));
  const brands = [text.slice(8, 12)];
  for (let i = 16; i + 4 <= end; i += 4) {
    brands.push(text.slice(i, i + 4));
  }
  return brands;
};

const detectFileType = (bytes: Uint8Array): FileType | null => {
  if (startsWith(bytes, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (startsWith(bytes, [0xFF, 0xD8, 0xFF])) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (startsWith(bytes, 'GIF87a') || startsWith(bytes, 'GIF89a')) {
    return { ext: 'gif', mime: 'image/gif' };
  }
  if (startsWith(bytes, 'RIFF') && startsWith(bytes, 'WEBP', 8)) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  if (startsWith(bytes, 'BM')) {
    return { ext: 'bmp', mime: 'image/bmp' };
  }
  if (startsWith(bytes, [0x49, 0x49, 0x2A, 0x00]) || startsWith(bytes, [0x4D, 0x4D, 0x00, 0x2A])) {
    return { ext: 'tif', mime: 'image/tiff' };
  }
  if (startsWith(bytes, 'ftyp', 4) && readBrands(bytes).some(a => AVIF_BRANDS.includes(a))) {
    return { ext: 'avif', mime: 'image/avif' };
  }
  if (startsWith(bytes, '%PDF-')) {
    return { ext: 'pdf', mime: 'application/pdf' };
  }
  if (startsWith(bytes, [0x50, 0x4B, 0x03, 0x04]) || startsWith(bytes, [0x50, 0x4B, 0x05, 0x06]) || startsWith(bytes, [0x50, 0x4B, 0x07, 0x08])) {
    // Office Open XML も ZIP なので、ZIP に含まれるエントリ名で見分ける
    const text = new TextDecoder('latin1').decode(bytes);
    const office = OFFICE_FILE_TYPES.find(a => text.includes(a.entry));
    return office ? office.type : { ext: 'zip', mime: 'application/zip' };
  }
  if (SVG_PATTERN.test(new TextDecoder().decode(bytes))) {
    return { ext: 'svg', mime: 'image/svg+xml' };
  }
  return null;
};

/**
 * base64 データと MIME タイプから DataURL を生成する
 *
 * @param {string} base64
 * @param {string} [mimeType] 省略時は 'application/octet-stream'
 * @returns {string}
 */
export function createDataURL(base64: string, mimeType?: string): string {
  return `data:${mimeType || DEFAULT_MIME_TYPE};base64,${base64}`;
}

/**
 * DataURL を base64 データと MIME タイプに分解する
 * MIME タイプは DataURL に書かれた値ではなく、データの先頭バイトから判定した値を返す。判定できない場合は DataURL に書かれた値、それもなければ 'application/octet-stream'
 * DataURL 形式でない文字列は base64 データとみなす
 *
 * @param {string} dataURL
 * @returns {[string, string]} [base64, mimeType]
 */
export function parseDataURL(dataURL: string): [string, string] {
  const matcher = DATA_URL_PATTERN.exec(dataURL);
  const base64 = matcher ? matcher[2] : dataURL;
  return [base64, analyzeFileType(base64)?.mime ?? matcher?.[1] ?? DEFAULT_MIME_TYPE];
}

/**
 * データを読み込み DataURL を返す
 * 文字列は、DataURL 形式ならそのまま、そうでなければ base64 データとみなす
 * Blob は Blob の type を、それがなければ先頭バイトから判定した MIME タイプを使う
 *
 * @param {string | Blob | BinaryInput} data
 * @returns {Promise<string>}
 */
export async function readAsDataURL(data: string | Blob | BinaryInput): Promise<string> {
  if (typeof data === 'string') {
    return DATA_URL_PATTERN.test(data) ? data : base64ToDataURL(data);
  }
  if (data instanceof Blob) {
    const buffer = await data.arrayBuffer();
    return arrayBufferToDataURL(buffer, data.type || analyzeFileType(buffer)?.mime);
  }
  return arrayBufferToDataURL(data, analyzeFileType(data)?.mime);
}

/**
 * データを読み込み ArrayBuffer を返す
 * 文字列は、DataURL 形式ならその base64 部分を、そうでなければ base64 データとみなして変換する
 *
 * @param {string | Blob | BinaryInput} data
 * @returns {Promise<ArrayBuffer>}
 */
export async function readAsArrayBuffer(data: string | Blob | BinaryInput): Promise<ArrayBuffer> {
  if (typeof data === 'string') {
    return dataURLToArrayBuffer(data);
  }
  if (data instanceof Blob) {
    return data.arrayBuffer();
  }
  return toArrayBuffer(data);
}

/**
 * base64 データを DataURL に変換する
 * MIME タイプを省略した場合はデータの先頭バイトから判定する
 *
 * @param {string} base64
 * @param {string} [mimeType]
 * @returns {string} base64 が空の場合はそのまま返す
 */
export function base64ToDataURL(base64: string, mimeType?: string): string {
  if (!base64) {
    return base64;
  }
  return createDataURL(base64, mimeType || analyzeFileType(base64)?.mime);
}

/**
 * base64 データを ArrayBuffer に変換する
 *
 * @param {string} base64
 * @returns {ArrayBuffer}
 */
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * base64 データを Blob に変換する
 * MIME タイプを省略した場合はデータの先頭バイトから判定する。判定できない場合は type が空の Blob になる
 *
 * @param {string} base64
 * @param {string} [mimeType]
 * @returns {Blob}
 */
export function base64ToBlob(base64: string, mimeType?: string): Blob {
  const buffer = base64ToArrayBuffer(base64);
  return new Blob([buffer], { type: mimeType || analyzeFileType(buffer)?.mime || '' });
}

/**
 * DataURL から base64 データを取り出す
 *
 * @param {string} dataURL
 * @returns {string} DataURL 形式でない場合はそのまま返す
 */
export function dataURLToBase64(dataURL: string): string {
  return DATA_URL_PATTERN.exec(dataURL)?.[2] ?? dataURL;
}

/**
 * DataURL を ArrayBuffer に変換する
 *
 * @param {string} dataURL
 * @returns {ArrayBuffer}
 */
export function dataURLToArrayBuffer(dataURL: string): ArrayBuffer {
  return base64ToArrayBuffer(dataURLToBase64(dataURL));
}

/**
 * バイナリを base64 データに変換する
 *
 * @param {BinaryInput} data
 * @returns {string}
 */
export function arrayBufferToBase64(data: BinaryInput): string {
  const bytes = toBytes(data);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * バイナリを DataURL に変換する
 *
 * @param {BinaryInput} data
 * @param {string} [mimeType] 省略時は 'application/octet-stream'
 * @returns {string}
 */
export function arrayBufferToDataURL(data: BinaryInput, mimeType?: string): string {
  return createDataURL(arrayBufferToBase64(data), mimeType);
}

/**
 * base64 データまたは DataURL が表すデータのバイト数を返す
 *
 * @param {string} data
 * @returns {number}
 */
export function calcSize(data: string): number {
  return dataURLToArrayBuffer(data).byteLength;
}

/**
 * 文字列またはバイナリを、BOM 付き UTF-16 の CSV の Blob にする
 * バイナリはすでに UTF-16LE で符号化されているものとして BOM だけを付ける
 *
 * @param {string | BinaryInput} data
 * @returns {Blob}
 */
export function convertUTF16withBOM(data: string | BinaryInput): Blob {
  if (!data) {
    return new Blob([]);
  }
  let parts: BlobPart[];
  if (typeof data === 'string') {
    const text = `\ufeff${data}`;
    const codes = new Uint16Array(text.length);
    for (let i = 0; i < text.length; i++) {
      codes[i] = text.charCodeAt(i);
    }
    parts = [codes];
  } else {
    // 文字列で BOM を渡すと Blob が UTF-8 で符号化してしまうため、UTF-16LE の BOM をバイト列で付ける
    parts = [new Uint8Array([0xFF, 0xFE]), toArrayBuffer(data)];
  }
  return new Blob(parts, { type: 'text/csv;charset=utf-16;' });
}

/**
 * データの先頭バイトの署名からファイルの種類を判定する
 * 判定できる種類: PNG / JPEG / GIF / WebP / BMP / TIFF / SVG / PDF / ZIP / XLSX / DOCX / PPTX
 * 文字列は、DataURL 形式ならその base64 部分を、そうでなければ base64 データとみなす
 *
 * @param {string | BinaryInput} data
 * @returns {FileType | null} 判定できない場合は null
 */
export function analyzeFileType(data: string | BinaryInput): FileType | null {
  let bytes: Uint8Array;
  if (typeof data === 'string') {
    const base64 = dataURLToBase64(data).slice(0, SIGNATURE_BASE64_LENGTH);
    try {
      // 判定に必要な先頭だけを復号する。4文字単位で切らないと末尾がパディング不正になる
      bytes = toBytes(base64ToArrayBuffer(base64.slice(0, base64.length - base64.length % 4)));
    } catch (error) {
      // base64 として復号できない文字列は判定できない
      return null;
    }
  } else {
    bytes = toBytes(data);
  }
  return detectFileType(bytes);
}

/**
 * ファイル名に使えない文字(\ / : * ? " < > |)を取り除く
 *
 * @param {string} name
 * @returns {string}
 */
export function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '');
}
