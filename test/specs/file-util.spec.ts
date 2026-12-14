import { describe, it, expect } from 'vitest';
import * as FileUtil from '@/file-util';

const bytesOf = (...parts: (number[] | string)[]): Uint8Array => {
  const values: number[] = [];
  for (const part of parts) {
    values.push(...(typeof part === 'string' ? Array.from(part, c => c.charCodeAt(0)) : part));
  }
  return new Uint8Array(values);
};

const toBase64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes));

const PNG = bytesOf([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], [0, 0, 0, 13], 'IHDR', [1, 2, 3, 4]);
const JPEG = bytesOf([0xFF, 0xD8, 0xFF, 0xE0], [0, 16], 'JFIF');
const GIF = bytesOf('GIF89a', [1, 0, 1, 0]);
const WEBP = bytesOf('RIFF', [0x24, 0, 0, 0], 'WEBP', 'VP8 ');
const BMP = bytesOf('BM', [0x3A, 0, 0, 0, 0, 0, 0, 0]);
const TIFF_LE = bytesOf([0x49, 0x49, 0x2A, 0x00, 8, 0, 0, 0]);
const TIFF_BE = bytesOf([0x4D, 0x4D, 0x00, 0x2A, 0, 0, 0, 8]);
const AVIF = bytesOf([0, 0, 0, 28], 'ftyp', 'avif', [0, 0, 0, 0], 'avif', 'mif1', 'miaf');
const AVIF_COMPATIBLE = bytesOf([0, 0, 0, 24], 'ftyp', 'mif1', [0, 0, 0, 0], 'mif1', 'avif');
const HEIC = bytesOf([0, 0, 0, 24], 'ftyp', 'heic', [0, 0, 0, 0], 'mif1', 'heic');
const PDF = bytesOf('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n');
const zipWith = (entry: string): Uint8Array => bytesOf([0x50, 0x4B, 0x03, 0x04, 0x14, 0, 0, 0, 8, 0], new Array(16).fill(0), [entry.length, 0, 0, 0], entry);
const SVG = new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8"?>\n<!-- comment -->\n<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>');
const TEXT = new TextEncoder().encode('hello, world');

describe('@/file-util.ts', () => {

  describe('createDataURL', () => {
    it('MIMEタイプ付きのDataURLを生成すること', () => {
      expect(FileUtil.createDataURL('12345', 'image/png')).toBe('data:image/png;base64,12345');
    });
    it('MIMEタイプ省略時はapplication/octet-streamにすること', () => {
      expect(FileUtil.createDataURL('12345')).toBe('data:application/octet-stream;base64,12345');
    });
  });

  describe('parseDataURL', () => {
    it('base64データと、先頭バイトから判定したMIMEタイプを返すこと', () => {
      const base64 = toBase64(PNG);
      expect(FileUtil.parseDataURL(`data:application/octet-stream;base64,${base64}`)).toEqual([base64, 'image/png']);
    });
    it('判定できない場合はDataURLに書かれたMIMEタイプを返すこと', () => {
      const base64 = toBase64(TEXT);
      expect(FileUtil.parseDataURL(`data:text/plain;base64,${base64}`)).toEqual([base64, 'text/plain']);
      expect(FileUtil.parseDataURL(`data:text/plain;charset=utf-8;base64,${base64}`)).toEqual([base64, 'text/plain']);
    });
    it('DataURL形式でない文字列はbase64データとみなすこと', () => {
      const base64 = toBase64(GIF);
      expect(FileUtil.parseDataURL(base64)).toEqual([base64, 'image/gif']);
      expect(FileUtil.parseDataURL(toBase64(TEXT))).toEqual([toBase64(TEXT), 'application/octet-stream']);
    });
    it('空文字は空のbase64データとして扱うこと', () => {
      expect(FileUtil.parseDataURL('')).toEqual(['', 'application/octet-stream']);
    });
  });

  describe('readAsDataURL', () => {
    it('DataURL形式の文字列はそのまま返すこと', async () => {
      expect(await FileUtil.readAsDataURL('data:image/png;base64,abcd')).toBe('data:image/png;base64,abcd');
    });
    it('base64データの文字列はMIMEタイプを判定してDataURLにすること', async () => {
      expect(await FileUtil.readAsDataURL(toBase64(JPEG))).toBe(`data:image/jpeg;base64,${toBase64(JPEG)}`);
    });
    it('Blobはtypeを使ってDataURLにすること', async () => {
      expect(await FileUtil.readAsDataURL(new Blob([TEXT.buffer as ArrayBuffer], { type: 'text/plain' }))).toBe(`data:text/plain;base64,${toBase64(TEXT)}`);
    });
    it('typeのないBlobは先頭バイトから判定すること', async () => {
      expect(await FileUtil.readAsDataURL(new Blob([PNG.buffer as ArrayBuffer]))).toBe(`data:image/png;base64,${toBase64(PNG)}`);
      expect(await FileUtil.readAsDataURL(new Blob([TEXT.buffer as ArrayBuffer]))).toBe(`data:application/octet-stream;base64,${toBase64(TEXT)}`);
    });
    it('ArrayBufferと型付き配列を受け付けること', async () => {
      expect(await FileUtil.readAsDataURL(GIF.buffer as ArrayBuffer)).toBe(`data:image/gif;base64,${toBase64(GIF)}`);
      expect(await FileUtil.readAsDataURL(GIF)).toBe(`data:image/gif;base64,${toBase64(GIF)}`);
    });
  });

  describe('readAsArrayBuffer', () => {
    it('DataURLとbase64データをArrayBufferにすること', async () => {
      expect(new Uint8Array(await FileUtil.readAsArrayBuffer(`data:image/png;base64,${toBase64(PNG)}`))).toEqual(PNG);
      expect(new Uint8Array(await FileUtil.readAsArrayBuffer(toBase64(PNG)))).toEqual(PNG);
    });
    it('BlobをArrayBufferにすること', async () => {
      expect(new Uint8Array(await FileUtil.readAsArrayBuffer(new Blob([TEXT.buffer as ArrayBuffer])))).toEqual(TEXT);
    });
    it('型付き配列は内容をコピーした新しいArrayBufferを返すこと', async () => {
      const view = new Uint8Array(new Uint8Array([0, 1, 2, 3, 4]).buffer, 1, 3);
      const buffer = await FileUtil.readAsArrayBuffer(view);
      expect(new Uint8Array(buffer)).toEqual(new Uint8Array([1, 2, 3]));
      expect(buffer).not.toBe(view.buffer);
    });
  });

  describe('base64 / DataURL / ArrayBuffer の相互変換', () => {
    it('base64ToDataURLはMIMEタイプを省略すると判定すること', () => {
      expect(FileUtil.base64ToDataURL(toBase64(PDF))).toBe(`data:application/pdf;base64,${toBase64(PDF)}`);
      expect(FileUtil.base64ToDataURL(toBase64(PDF), 'text/plain')).toBe(`data:text/plain;base64,${toBase64(PDF)}`);
      expect(FileUtil.base64ToDataURL('')).toBe('');
    });
    it('base64ToBlobはMIMEタイプを省略すると判定し、判定できない場合はtypeを空にすること', async () => {
      const blob = FileUtil.base64ToBlob(toBase64(PDF));
      expect(blob.type).toBe('application/pdf');
      expect(new Uint8Array(await blob.arrayBuffer())).toEqual(new Uint8Array(PDF));
      expect(FileUtil.base64ToBlob(toBase64(PDF), 'text/plain').type).toBe('text/plain');
      expect(FileUtil.base64ToBlob('QUJD').type).toBe('');
      expect(FileUtil.base64ToBlob('').size).toBe(0);
    });
    it('base64ToArrayBuffer / arrayBufferToBase64 が往復すること', () => {
      const bytes = new Uint8Array(1024);
      globalThis.crypto.getRandomValues(bytes);
      const base64 = FileUtil.arrayBufferToBase64(bytes);
      expect(new Uint8Array(FileUtil.base64ToArrayBuffer(base64))).toEqual(bytes);
      expect(FileUtil.arrayBufferToBase64(bytes.buffer as ArrayBuffer)).toBe(base64);
    });
    it('arrayBufferToBase64は型付き配列のオフセットと長さを尊重すること', () => {
      const view = new Uint8Array(new Uint8Array([0, 65, 66, 67, 0]).buffer, 1, 3);
      expect(FileUtil.arrayBufferToBase64(view)).toBe('QUJD');
    });
    it('dataURLToBase64 / dataURLToArrayBuffer', () => {
      expect(FileUtil.dataURLToBase64('data:image/png;base64,QUJD')).toBe('QUJD');
      expect(FileUtil.dataURLToBase64('QUJD')).toBe('QUJD');
      expect(new Uint8Array(FileUtil.dataURLToArrayBuffer('data:text/plain;base64,QUJD'))).toEqual(new Uint8Array([65, 66, 67]));
    });
    it('arrayBufferToDataURL', () => {
      expect(FileUtil.arrayBufferToDataURL(new Uint8Array([65, 66, 67]), 'text/plain')).toBe('data:text/plain;base64,QUJD');
      expect(FileUtil.arrayBufferToDataURL(new Uint8Array([65, 66, 67]))).toBe('data:application/octet-stream;base64,QUJD');
    });
  });

  describe('calcSize', () => {
    it('base64データまたはDataURLのバイト数を返すこと', () => {
      expect(FileUtil.calcSize(toBase64(PNG))).toBe(PNG.length);
      expect(FileUtil.calcSize(`data:image/png;base64,${toBase64(PNG)}`)).toBe(PNG.length);
    });
    it('空の場合は0を返すこと', () => {
      expect(FileUtil.calcSize('')).toBe(0);
      expect(FileUtil.calcSize('data:text/plain;base64,')).toBe(0);
    });
  });

  describe('convertUTF16withBOM', () => {
    it('文字列をBOM付きUTF-16のBlobにすること', async () => {
      const blob = FileUtil.convertUTF16withBOM('a,b');
      expect(blob.type).toBe('text/csv;charset=utf-16;');
      const bytes = new Uint8Array(await blob.arrayBuffer());
      expect(Array.from(bytes)).toEqual([0xFF, 0xFE, 0x61, 0, 0x2C, 0, 0x62, 0]);
    });
    it('バイナリにはBOMだけを付けること', async () => {
      const utf16 = new Uint8Array([0x61, 0, 0x62, 0]);
      const bytes = new Uint8Array(await FileUtil.convertUTF16withBOM(utf16).arrayBuffer());
      expect(Array.from(bytes)).toEqual([0xFF, 0xFE, 0x61, 0, 0x62, 0]);
    });
    it('空の場合は空のBlobを返すこと', () => {
      expect(FileUtil.convertUTF16withBOM('').size).toBe(0);
    });
  });

  describe('analyzeFileType', () => {
    it('画像の種類を判定すること', () => {
      expect(FileUtil.analyzeFileType(PNG)).toEqual({ ext: 'png', mime: 'image/png' });
      expect(FileUtil.analyzeFileType(JPEG)).toEqual({ ext: 'jpg', mime: 'image/jpeg' });
      expect(FileUtil.analyzeFileType(GIF)).toEqual({ ext: 'gif', mime: 'image/gif' });
      expect(FileUtil.analyzeFileType(WEBP)).toEqual({ ext: 'webp', mime: 'image/webp' });
      expect(FileUtil.analyzeFileType(BMP)).toEqual({ ext: 'bmp', mime: 'image/bmp' });
      expect(FileUtil.analyzeFileType(TIFF_LE)).toEqual({ ext: 'tif', mime: 'image/tiff' });
      expect(FileUtil.analyzeFileType(TIFF_BE)).toEqual({ ext: 'tif', mime: 'image/tiff' });
      expect(FileUtil.analyzeFileType(SVG)).toEqual({ ext: 'svg', mime: 'image/svg+xml' });
    });
    it('ftyp のメジャーブランドか互換ブランドに avif があれば AVIF と判定すること', () => {
      expect(FileUtil.analyzeFileType(AVIF)).toEqual({ ext: 'avif', mime: 'image/avif' });
      expect(FileUtil.analyzeFileType(AVIF_COMPATIBLE)).toEqual({ ext: 'avif', mime: 'image/avif' });
      expect(FileUtil.analyzeFileType(HEIC)).toBeNull();
    });
    it('PDF / ZIP / Office Open XML を判定すること', () => {
      expect(FileUtil.analyzeFileType(PDF)).toEqual({ ext: 'pdf', mime: 'application/pdf' });
      expect(FileUtil.analyzeFileType(zipWith('readme.txt'))).toEqual({ ext: 'zip', mime: 'application/zip' });
      expect(FileUtil.analyzeFileType(zipWith('xl/workbook.xml'))?.ext).toBe('xlsx');
      expect(FileUtil.analyzeFileType(zipWith('word/document.xml'))?.ext).toBe('docx');
      expect(FileUtil.analyzeFileType(zipWith('ppt/presentation.xml'))?.ext).toBe('pptx');
    });
    it('base64データとDataURLも判定すること', () => {
      expect(FileUtil.analyzeFileType(toBase64(PNG))?.mime).toBe('image/png');
      expect(FileUtil.analyzeFileType(`data:application/octet-stream;base64,${toBase64(PDF)}`)?.mime).toBe('application/pdf');
      expect(FileUtil.analyzeFileType(PNG.buffer as ArrayBuffer)?.mime).toBe('image/png');
    });
    it('判定できない場合はnullを返すこと', () => {
      expect(FileUtil.analyzeFileType(TEXT)).toBeNull();
      expect(FileUtil.analyzeFileType(toBase64(TEXT))).toBeNull();
      expect(FileUtil.analyzeFileType('https://example.com/sample.png')).toBeNull();
      expect(FileUtil.analyzeFileType('')).toBeNull();
      expect(FileUtil.analyzeFileType(new Uint8Array(0))).toBeNull();
    });
    it('長い base64 でも先頭だけで判定すること', () => {
      const large = new Uint8Array(100000);
      large.set(PNG);
      expect(FileUtil.analyzeFileType(toBase64(large))?.mime).toBe('image/png');
    });
  });

  describe('sanitizeFileName', () => {
    it('ファイル名に使えない文字を取り除くこと', () => {
      expect(FileUtil.sanitizeFileName('a\\b/c:d*e?f"g<h>i|j')).toBe('abcdefghij');
      expect(FileUtil.sanitizeFileName('売上レポート 2026')).toBe('売上レポート 2026');
    });
  });
});
