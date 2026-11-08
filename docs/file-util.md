#### FileUtil

Conversion between base64, DataURL and binary, and file type detection.

```ts
import { FileUtil } from '@digitalwalletcorp/utils';

FileUtil.base64ToDataURL('iVBORw0KGgo=');                 // 'data:image/png;base64,iVBORw0KGgo='
FileUtil.analyzeFileType('iVBORw0KGgo=');                 // { ext: 'png', mime: 'image/png' }
FileUtil.arrayBufferToBase64(new Uint8Array([65, 66]));   // 'QUI='
await FileUtil.readAsArrayBuffer(new Blob(['abc']));      // ArrayBuffer (3 bytes)
```

All functions work in browsers and in Node.js 18 or later.
Functions that take binary data accept an `ArrayBuffer` or any `ArrayBufferView`, so a Node.js `Buffer` can be passed directly.
Functions that take a string accept either a DataURL (`data:<mime>;base64,<data>`) or bare base64 data.

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `FileType` | `{ ext: string; mime: string; }` | A detected file type: extension without a dot, and MIME type. |
| `BinaryInput` | `ArrayBuffer \| ArrayBufferView` | Binary data accepted by the conversion functions. |

##### 📚 API Reference

**`analyzeFileType(data)`**

Detects the file type from the leading bytes of the data. Returns `null` when the type is unknown.
Detected types, as the returned `ext`: `png`, `jpg`, `gif`, `webp`, `bmp`, `tif`, `avif`, `svg`, `pdf`, `zip`, `xlsx`, `docx` and `pptx`.
A string is read as a DataURL or as base64; only the first part of a long string is decoded.

```ts
FileUtil.analyzeFileType(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D]));  // { ext: 'pdf', mime: 'application/pdf' }
FileUtil.analyzeFileType('data:application/octet-stream;base64,iVBORw0KGgo='); // { ext: 'png', mime: 'image/png' }
FileUtil.analyzeFileType('aGVsbG8=');                                       // null
```

**`createDataURL(base64, mimeType?)` / `parseDataURL(dataURL)`**

`createDataURL` builds a DataURL from base64 data. The MIME type defaults to `application/octet-stream`.
`parseDataURL` splits a DataURL into `[base64, mimeType]`. The MIME type is detected from the data; the type written in the DataURL is used only when detection fails. A bare base64 string is accepted as well.

```ts
FileUtil.createDataURL('QUJD', 'text/plain');                      // 'data:text/plain;base64,QUJD'
FileUtil.createDataURL('QUJD');                                    // 'data:application/octet-stream;base64,QUJD'
FileUtil.parseDataURL('data:application/octet-stream;base64,iVBORw0KGgo='); // ['iVBORw0KGgo=', 'image/png']
FileUtil.parseDataURL('data:text/plain;base64,QUJD');              // ['QUJD', 'text/plain']
FileUtil.parseDataURL('iVBORw0KGgo=');                             // ['iVBORw0KGgo=', 'image/png']
```

**`readAsDataURL(data)` / `readAsArrayBuffer(data)`**

Read a `string`, `Blob` (including `File`) or binary data and return it as a DataURL or an `ArrayBuffer`. Both return a `Promise`.
For `readAsDataURL`, a `Blob` uses its own `type`; when the `type` is empty, or when binary data is given, the MIME type is detected from the data.

```ts
await FileUtil.readAsDataURL(new Blob(['abc'], { type: 'text/plain' })); // 'data:text/plain;base64,YWJj'
await FileUtil.readAsDataURL(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61])); // 'data:image/gif;base64,R0lGODlh'
await FileUtil.readAsArrayBuffer('data:text/plain;base64,QUJD');       // ArrayBuffer [65, 66, 67]
await FileUtil.readAsArrayBuffer(file);                                 // ArrayBuffer with the file contents
```

**`base64ToDataURL(base64, mimeType?)` / `base64ToArrayBuffer(base64)` / `base64ToBlob(base64, mimeType?)`**

Convert base64 data. `base64ToDataURL` detects the MIME type when `mimeType` is omitted, and returns an empty string as is.
`base64ToBlob` also detects the MIME type when `mimeType` is omitted. If the type cannot be detected, the `type` of the Blob is empty.

```ts
FileUtil.base64ToDataURL('iVBORw0KGgo=');                    // 'data:image/png;base64,iVBORw0KGgo='
FileUtil.base64ToDataURL('QUJD', 'text/plain');              // 'data:text/plain;base64,QUJD'
FileUtil.base64ToDataURL('');                                // ''
new Uint8Array(FileUtil.base64ToArrayBuffer('QUJD'));        // Uint8Array [65, 66, 67]
FileUtil.base64ToBlob('iVBORw0KGgo=').type;                  // 'image/png'
FileUtil.base64ToBlob('QUJD', 'text/plain').type;            // 'text/plain'
FileUtil.base64ToBlob('QUJD').type;                          // ''
```

**`dataURLToBase64(dataURL)` / `dataURLToArrayBuffer(dataURL)`**

Convert a DataURL. A string that is not a DataURL is treated as base64 data.

```ts
FileUtil.dataURLToBase64('data:text/plain;base64,QUJD');             // 'QUJD'
FileUtil.dataURLToBase64('QUJD');                                    // 'QUJD'
new Uint8Array(FileUtil.dataURLToArrayBuffer('data:text/plain;base64,QUJD')); // Uint8Array [65, 66, 67]
```

**`arrayBufferToBase64(data)` / `arrayBufferToDataURL(data, mimeType?)`**

Convert binary data. A view such as `Uint8Array` or `Buffer` is read within its own offset and length.
The MIME type of `arrayBufferToDataURL` defaults to `application/octet-stream`; it is not detected from the data.

```ts
FileUtil.arrayBufferToBase64(new Uint8Array([65, 66, 67]));               // 'QUJD'
FileUtil.arrayBufferToDataURL(new Uint8Array([65, 66, 67]), 'text/plain'); // 'data:text/plain;base64,QUJD'
FileUtil.arrayBufferToDataURL(new Uint8Array([65, 66, 67]));               // 'data:application/octet-stream;base64,QUJD'
FileUtil.arrayBufferToBase64(Buffer.from('ABC'));                          // 'QUJD' (Node.js)
```

**`calcSize(data)`**

Returns the number of bytes represented by base64 data or a DataURL. An empty string is `0` bytes.

```ts
FileUtil.calcSize('QUJD');                        // 3
FileUtil.calcSize('data:text/plain;base64,QUJD'); // 3
FileUtil.calcSize('');                            // 0
```

**`convertUTF16withBOM(data)`**

Returns a UTF-16LE CSV `Blob` with a Byte Order Mark (`BOM`) to prevent character encoding issues when opening CSV files in Microsoft Excel with Mac OS.

```ts
const blob = FileUtil.convertUTF16withBOM('id,name\n1,Taro');
blob.type; // 'text/csv;charset=utf-16;'
```

**`sanitizeFileName(name)`**

Removes the characters that cannot be used in file names: `\ / : * ? " < > |`.

```ts
FileUtil.sanitizeFileName('report: 2026/01?'); // 'report 202601'
```
