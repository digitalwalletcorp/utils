#### HtmlUtil

HTML content transformation and sanitization.

```ts
import { HtmlUtil } from '@digitalwalletcorp/utils';

HtmlUtil.formatStringForWeb('Hello\nWorld');      // 'Hello<br>World'
HtmlUtil.highlightWord('This is a test', 'test'); // 'This is a <mark style="...">test</mark>'
```

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `HtmlClassValue` | `string \| string[] \| Record<string, boolean>` | A value for the `class` attribute. |
| `HtmlStyleValue` | `string \| Record<string, string \| number>` | A value for the `style` attribute. |
| `HtmlTagOptions` | `{ class?: HtmlClassValue; style?: HtmlStyleValue; }` | Options for HTML tag attributes. |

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

**`highlightWord(value, word, options?)`**

Wraps matched words in a `<mark>` tag. Unless `html` is `true`, the entire string, including unmatched parts, is HTML-escaped.
Matched words are given default background and text colors, based on the browser's highlight theme.
To change the colors, set the CSS custom properties below.

| CSS custom property | Applies to |
| ------------------- | ---------- |
| `--dwui-background-highlight` | Background of matched words |
| `--dwui-color-text-highlight` | Text color of matched words |

| Option | Type | Description |
| ------ | ---- | ----------- |
| `caseInsensitive` | `boolean` | If `true`, ignores case. |
| `class` | `HtmlClassValue` | Attributes for the `<mark>` tag. |
| `style` | `HtmlStyleValue` | Attributes for the `<mark>` tag. |
| `html` | `boolean` | If `true`, treats the input as HTML. Tags are kept, and only the text between them is highlighted. |

A `style` option takes precedence over the default colors.

```ts
HtmlUtil.highlightWord('This is a test', 'test');
// 'This is a <mark style="...">test</mark>'

HtmlUtil.highlightWord('abc', 'b', {
  class: ['x', 'y'],
  style: { fontWeight: 700 }
});
// 'a<mark class="x y" style="...; font-weight: 700">b</mark>c'

HtmlUtil.highlightWord('<b>bold</b> text', 'text', { html: true });
// '<b>bold</b> <mark style="...">text</mark>'
```

```css
:root {
  --dwui-background-highlight: #fff8c5;
}
```

**`diffForWeb(text1, text2, options?)`**

Compares two strings character by character and returns an HTML string with differences wrapped in `<span>` tags.
Added, removed and unchanged characters each have a default text color.
To change the colors, set the CSS custom properties below.

| CSS custom property | Applies to |
| ------------------- | ---------- |
| `--dwui-color-text-diff-added` | Added characters |
| `--dwui-color-text-diff-removed` | Removed characters |
| `--dwui-color-text-diff-same` | Unchanged characters |

| Option | Type | Description |
| ------ | ---- | ----------- |
| `ignoreCase` | `boolean` | If `true`, ignores case during comparison. |
| `added` | `HtmlTagOptions` | Tag options (`class`, `style`) for added characters. |
| `removed` | `HtmlTagOptions` | Tag options (`class`, `style`) for removed characters. |
| `same` | `HtmlTagOptions` | Tag options (`class`, `style`) for unchanged characters. |

A `style` option takes precedence over the default color.

```ts
element.innerHTML = HtmlUtil.diffForWeb('abc', 'abd');
// 'ab' is shown as unchanged, 'c' as removed and 'd' as added, each in its default color.

HtmlUtil.diffForWeb('abc', 'abd', {
  added: { style: { fontWeight: 700 } }
});
// The added 'd' is also shown in bold.
```

```css
:root {
  --dwui-color-text-diff-added: #1a7f37;
  --dwui-color-text-diff-removed: #cf222e;
}
```
