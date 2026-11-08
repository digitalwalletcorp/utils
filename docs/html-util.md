#### HtmlUtil

HTML content transformation and sanitization.

```ts
import { HtmlUtil } from '@digitalwalletcorp/utils';

HtmlUtil.formatStringForWeb('Hello\nWorld'); // 'Hello<br>World'
```

##### 📚 API Reference

**`formatStringForWeb(str, options?)`**

Formats a string for safe web display. Escapes HTML special characters, then converts newlines (`\n`, `\r\n`) to `<br>` and tabs/spaces to `&nbsp;`. Returns an empty string if input is `null` or `undefined`.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `html` | `boolean` | If `true`, treats the input as HTML. Tags, comments and character references are kept, and only the text between them is converted. |

```ts
HtmlUtil.formatStringForWeb('<b>Hello</b>\nWorld');                 // '&lt;b&gt;Hello&lt;/b&gt;<br>World'
HtmlUtil.formatStringForWeb('<b>Hello</b>\nWorld', { html: true }); // '<b>Hello</b><br>World'
```

**`formatJsonStringForWeb(value, options?)`**

Converts a value to formatted JSON and makes it ready to show in HTML.
Takes the options of `formatJsonString` and `html`.

```ts
HtmlUtil.formatJsonStringForWeb({ id: 1, note: 'line1\nline2' });
// '{<br>&nbsp;&nbsp;&quot;id&quot;:&nbsp;1,<br>&nbsp;&nbsp;&quot;note&quot;:&nbsp;&quot;line1<br>line2&quot;<br>}'

HtmlUtil.formatJsonStringForWeb({ note: '<b>bold</b>' });                 // '{<br>&nbsp;&nbsp;&quot;note&quot;:&nbsp;&quot;&lt;b&gt;bold&lt;/b&gt;&quot;<br>}'
HtmlUtil.formatJsonStringForWeb({ note: '<b>bold</b>' }, { html: true }); // '{<br>&nbsp;&nbsp;"note":&nbsp;"<b>bold</b>"<br>}'
HtmlUtil.formatJsonStringForWeb('{"a":1}', { spaces: 0 });                // '{&quot;a&quot;:1}'
```
