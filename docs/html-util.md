#### HtmlUtil

HTML content transformation and sanitization.

```ts
import { HtmlUtil } from '@digitalwalletcorp/utils';

HtmlUtil.formatStringForWeb('Hello\nWorld');                               // 'Hello<br>World'
HtmlUtil.highlightWord('This is a test', 'test', { class: 'highlight' }); // 'This is a <span class="highlight">test</span>'
```

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `HtmlClassValue` | `string \| string[] \| Record<string, boolean>` | A value for the `class` attribute. |
| `HtmlStyleValue` | `string \| Record<string, string \| number>` | A value for the `style` attribute. |
| `HtmlTagOptions` | `{ class?: HtmlClassValue; style?: HtmlStyleValue; }` | Options for HTML tag attributes. |

##### 📚 API Reference

**`formatStringForWeb(str)`**

Formats a string for safe web display. Escapes HTML special characters, then converts newlines (`\n`, `\r\n`) to `<br>` and tabs/spaces to `&nbsp;`. Returns an empty string if input is `null` or `undefined`.

```ts
HtmlUtil.formatStringForWeb('<b>Hello</b>\nWorld'); // '&lt;b&gt;Hello&lt;/b&gt;<br>World'
```

**`highlightWord(value, word, options?)`**

Wraps matched words in a `<span>` tag. The entire string, including unmatched parts, is HTML-escaped.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `caseInsensitive` | `boolean` | If `true`, ignores case. |
| `class` | `HtmlClassValue` | Attributes for the `<span>` tag. |
| `style` | `HtmlStyleValue` | Attributes for the `<span>` tag. |

```ts
// Basic usage
HtmlUtil.highlightWord('This is a test', 'test', { class: 'hl' });
// 'This is a <span class="hl">test</span>'

// Flexible class and style objects
HtmlUtil.highlightWord('abc', 'b', {
  class: ['x', 'y'],
  style: { backgroundColor: 'red', fontWeight: 700 }
});
// 'a<span class="x y" style="background-color: red; font-weight: 700">b</span>c'
```

**`diffForWeb(text1, text2, options?)`**

Compares two strings character by character and returns an HTML string with differences wrapped in `<span>` tags.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `ignoreCase` | `boolean` | If `true`, ignores case during comparison. |
| `added` | `HtmlTagOptions` | Tag options (`class`, `style`) for added characters. |
| `removed` | `HtmlTagOptions` | Tag options (`class`, `style`) for removed characters. |
| `same` | `HtmlTagOptions` | Tag options (`class`, `style`) for unchanged characters. |

```ts
const options = {
  added: { class: 'added' },
  removed: { class: 'removed' },
  same: { class: 'same' }
};

HtmlUtil.diffForWeb('abc', 'abd', options);
// '<span class="same">ab</span><span class="removed">c</span><span class="added">d</span>'
```
