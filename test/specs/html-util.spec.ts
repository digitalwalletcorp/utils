import { describe, it, expect } from 'vitest';
import * as HtmlUtil from '@/html-util';

describe('@/html-util.ts', () => {

  describe('formatStringForWeb', () => {
    describe('htmlにfalseを指定、またはhtmlを指定しない場合', () => {
      it('入力文字列はプレーンテキストとして扱われること', () => {
        expect(HtmlUtil.formatStringForWeb('<b>a</b>'))
          .toBe('&lt;b&gt;a&lt;/b&gt;');
      });
      it('HTMLエスケープしたうえで、改行・タブ・空白を変換すること', () => {
        expect(HtmlUtil.formatStringForWeb('<b>"a"&\'b\'</b>\r\nx\ty z\rw\n'))
          .toBe('&lt;b&gt;&quot;a&quot;&amp;&#39;b&#39;&lt;/b&gt;<br>x&nbsp;&nbsp;y&nbsp;z<br>w<br>');
      });
      it('入力全体をテキストとしてエスケープすること', () => {
        expect(HtmlUtil.formatStringForWeb('<b>a</b>', { html: false }))
          .toBe('&lt;b&gt;a&lt;/b&gt;');
      });
      it('null, undefined, 空文字は空文字を返すこと', () => {
        expect(HtmlUtil.formatStringForWeb(null)).toBe('');
        expect(HtmlUtil.formatStringForWeb(undefined)).toBe('');
        expect(HtmlUtil.formatStringForWeb('')).toBe('');
      });
    });

    describe('htmlにtrueを指定した場合', () => {
      it('入力文字列はHTMLとして扱われること', () => {
        expect(HtmlUtil.formatStringForWeb('<b>a</b>', { html: true }))
          .toBe('<b>a</b>');
      });
      it('HTMLタグを保持したまま、テキスト部分だけ変換すること', () => {
        expect(HtmlUtil.formatStringForWeb(
          '<p>hello  world\n\t<b>bold</b></p>'
          , { html: true }
        )).toBe('<p>hello&nbsp;&nbsp;world<br>&nbsp;&nbsp;<b>bold</b></p>');
      });
      it('HTML属性値を変換しないこと', () => {
        expect(HtmlUtil.formatStringForWeb(
          '<a href="hello world">hello world</a>',
          { html: true }
        )).toBe('<a href="hello world">hello&nbsp;world</a>');
      });
      it('コメントを保持したまま、コメント内を変換しないこと', () => {
        expect(HtmlUtil.formatStringForWeb(
          '<!-- hello  world\n -->hello  world',
          { html: true }
        )).toBe('<!-- hello  world\n -->hello&nbsp;&nbsp;world');
      });
      it('文字参照をそのまま保持すること', () => {
        expect(HtmlUtil.formatStringForWeb(
          'a&nbsp; b &amp; c',
          { html: true }
        )).toBe('a&nbsp;&nbsp;b&nbsp;&amp;&nbsp;c');
      });
      it('文字参照で表現されたHTMLタグはHTMLタグとして扱わないこと', () => {
        expect(HtmlUtil.formatStringForWeb(
          '&lt;b&gt;hello&lt;/b&gt;',
          { html: true }
        )).toBe('&lt;b&gt;hello&lt;/b&gt;');
      });
    });
  });

  describe('formatJsonStringForWeb', () => {
    it('整形したJSONをエスケープしたうえで、改行・空白を変換すること', () => {
      expect(HtmlUtil.formatJsonStringForWeb({ a: 1, b: '<b>x</b>', c: 'line\nbreak' })).toBe(
        '{<br>&nbsp;&nbsp;&quot;a&quot;:&nbsp;1,<br>&nbsp;&nbsp;&quot;b&quot;:&nbsp;&quot;&lt;b&gt;x&lt;/b&gt;&quot;,<br>&nbsp;&nbsp;&quot;c&quot;:&nbsp;&quot;line<br>break&quot;<br>}'
      );
    });
    it('JSON文字列も展開して整形すること', () => {
      expect(HtmlUtil.formatJsonStringForWeb('{"a":{"b":1}}')).toBe('{<br>&nbsp;&nbsp;&quot;a&quot;:&nbsp;{<br>&nbsp;&nbsp;&nbsp;&nbsp;&quot;b&quot;:&nbsp;1<br>&nbsp;&nbsp;}<br>}');
    });
    it('htmlにtrueを指定した場合はHTMLとして扱い、タグを保持すること', () => {
      expect(HtmlUtil.formatJsonStringForWeb({ b: '<b>x y</b>' }, { html: true })).toBe('{<br>&nbsp;&nbsp;"b":&nbsp;"<b>x&nbsp;y</b>"<br>}');
    });
    it('formatJsonStringのオプションを渡せること', () => {
      expect(HtmlUtil.formatJsonStringForWeb({ b: 1, a: [2] }, { spaces: 0, sort: true })).toBe('{&quot;a&quot;:[2],&quot;b&quot;:1}');
    });
    it('JSONでない文字列はそのまま変換すること', () => {
      expect(HtmlUtil.formatJsonStringForWeb('a\nb')).toBe('a<br>b');
    });
    it('null, undefined, 空文字は空文字を返し、数値は文字列にすること', () => {
      expect(HtmlUtil.formatJsonStringForWeb(null)).toBe('');
      expect(HtmlUtil.formatJsonStringForWeb(undefined)).toBe('');
      expect(HtmlUtil.formatJsonStringForWeb('')).toBe('');
      expect(HtmlUtil.formatJsonStringForWeb(100)).toBe('100');
    });
  });

  describe('highlightWord', () => {
    const style = 'background: var(--dwui-background-highlight, Mark); color: var(--dwui-color-text-highlight, MarkText)';

    describe('htmlにfalseを指定、またはhtmlを指定しない場合', () => {
      it('一致したワードをすべてmarkタグで囲むこと', () => {
        expect(HtmlUtil.highlightWord('test is a test', 'test', { class: 'hl' }))
          .toBe(`<mark class="hl" style="${style}">test</mark> is a <mark class="hl" style="${style}">test</mark>`);
      });
      it('caseInsensitiveを指定した場合は大文字小文字を区別しないこと', () => {
        expect(HtmlUtil.highlightWord('This Is', 'is', { caseInsensitive: true }))
          .toBe(`Th<mark style="${style}">is</mark> <mark style="${style}">Is</mark>`);
        expect(HtmlUtil.highlightWord('This Is', 'is'))
          .toBe(`Th<mark style="${style}">is</mark> Is`);
      });
      it('一致した部分と一致しない部分の両方をHTMLエスケープすること', () => {
        expect(HtmlUtil.highlightWord('<b>a&b</b>', 'a&b'))
          .toBe(`&lt;b&gt;<mark style="${style}">a&amp;b</mark>&lt;/b&gt;`);
      });
      it('ワードに含まれる正規表現の記号は文字として扱うこと', () => {
        expect(HtmlUtil.highlightWord('a.b a-b axb (a|b)', 'a.b')).toBe(`<mark style="${style}">a.b</mark> a-b axb (a|b)`);
        expect(HtmlUtil.highlightWord('a-b', 'a-b')).toBe(`<mark style="${style}">a-b</mark>`);
        expect(HtmlUtil.highlightWord('(a|b)', '(a|b)')).toBe(`<mark style="${style}">(a|b)</mark>`);
      });
      it('classとstyleを属性としてエスケープして付与すること', () => {
        expect(HtmlUtil.highlightWord('abc', 'b', {
          class: 'x"y',
          style: 'color: red; content: \'<\''
        })).toBe(`a<mark class="x&quot;y" style="${style}; color: red; content: &#39;&lt;&#39;">b</mark>c`);
      });
      it('classに配列・Recordを指定できること', () => {
        expect(HtmlUtil.highlightWord('abc', 'b', { class: ['x', '', 'y'] })).toBe(`a<mark class="x y" style="${style}">b</mark>c`);
        expect(HtmlUtil.highlightWord('abc', 'b', {
          class: {
            x: true,
            y: false,
            z: true
          }
        })).toBe(`a<mark class="x z" style="${style}">b</mark>c`);
      });
      it('styleにRecordを指定した場合はキーをケバブケースに変換すること', () => {
        expect(HtmlUtil.highlightWord('abc', 'b', {
          style: {
            backgroundColor: 'red',
            fontWeight: 700,
            '--hl-color': '#ffffff'
          }
        })).toBe(`a<mark style="${style}; background-color: red; font-weight: 700; --hl-color: #ffffff">b</mark>c`);
      });
      it('既定の背景色・文字色をCSS変数で出力し、styleはその後に出力すること', () => {
        expect(HtmlUtil.highlightWord('abc', 'b'))
          .toBe('a<mark style="background: var(--dwui-background-highlight, Mark); color: var(--dwui-color-text-highlight, MarkText)">b</mark>c');
        expect(HtmlUtil.highlightWord('abc', 'b', { style: { background: 'red' } }))
          .toBe('a<mark style="background: var(--dwui-background-highlight, Mark); color: var(--dwui-color-text-highlight, MarkText); background: red">b</mark>c');
      });
      it('classが空の場合はclass属性を付与しないこと', () => {
        expect(HtmlUtil.highlightWord('abc', 'b', {
          class: [],
          style: {}
        })).toBe(`a<mark style="${style}">b</mark>c`);
      });
      it('ワードが空の場合はエスケープした文字列を返すこと', () => {
        expect(HtmlUtil.highlightWord('<a>', '')).toBe('&lt;a&gt;');
        expect(HtmlUtil.highlightWord('<a>', null)).toBe('&lt;a&gt;');
      });
      it('対象の文字列がnull, undefined, 空文字の場合は空文字を返すこと', () => {
        expect(HtmlUtil.highlightWord(null, 'a')).toBe('');
        expect(HtmlUtil.highlightWord(undefined, 'a')).toBe('');
        expect(HtmlUtil.highlightWord('', 'a')).toBe('');
      });
      it('タグや文字参照もテキストとして扱い、一致させること', () => {
        expect(HtmlUtil.highlightWord('<b>abc</b>', 'b'))
          .toBe(`&lt;<mark style="${style}">b</mark>&gt;a<mark style="${style}">b</mark>c&lt;/<mark style="${style}">b</mark>&gt;`);
        expect(HtmlUtil.highlightWord('a&amp;b', 'amp'))
          .toBe(`a&amp;<mark style="${style}">amp</mark>;b`);
      });
      it('falseを指定した場合はテキストとしてエスケープすること', () => {
        expect(HtmlUtil.highlightWord('<b>a</b>', 'a', { html: false }))
          .toBe(`&lt;b&gt;<mark style="${style}">a</mark>&lt;/b&gt;`);
      });
      it('一致するワードが文字列全体の場合もmarkタグで囲むこと', () => {
        expect(HtmlUtil.highlightWord('test', 'test')).toBe(`<mark style="${style}">test</mark>`);
      });
    });

    describe('htmlにtrueを指定した場合', () => {
      it('タグを保持したまま、テキスト部分だけをハイライトすること', () => {
        expect(HtmlUtil.highlightWord(
          'ここが<a href="https://example.com">リンク先</a>です。株式会社EXAMPLEです。',
          'example',
          { html: true, caseInsensitive: true }
        )).toBe(`ここが<a href="https://example.com">リンク先</a>です。株式会社<mark style="${style}">EXAMPLE</mark>です。`);
      });
      it('タグ名・属性名・属性値には一致させないこと', () => {
        expect(HtmlUtil.highlightWord('<b>abc</b>', 'b', { html: true, class: 'hl' }))
          .toBe(`<b>a<mark class="hl" style="${style}">b</mark>c</b>`);
        expect(HtmlUtil.highlightWord('<BR/>test<img src="test.png" alt="test">', 'test', { html: true }))
          .toBe(`<BR/><mark style="${style}">test</mark><img src="test.png" alt="test">`);
      });
      it('文字参照には一致させないこと', () => {
        expect(HtmlUtil.highlightWord('amp &amp;', 'amp', { html: true }))
          .toBe(`<mark style="${style}">amp</mark> &amp;`);
        expect(HtmlUtil.highlightWord('39 &#39; &#x27; &#X27;', '27', { html: true }))
          .toBe('39 &#39; &#x27; &#X27;');
      });
      it('コメントを保持し、コメント内の語には一致させないこと', () => {
        expect(HtmlUtil.highlightWord('<!-- a > test -->test', 'test', { html: true }))
          .toBe(`<!-- a > test --><mark style="${style}">test</mark>`);
      });
      it('一致しない部分はエスケープせず、一致した部分はエスケープすること', () => {
        expect(HtmlUtil.highlightWord('say "hi"', '"hi"', { html: true }))
          .toBe(`say <mark style="${style}">&quot;hi&quot;</mark>`);
        expect(HtmlUtil.highlightWord('"a" b', 'b', { html: true }))
          .toBe(`"a" <mark style="${style}">b</mark>`);
      });
      it('タグや文字参照をまたぐ語には一致しないこと', () => {
        expect(HtmlUtil.highlightWord('EX<b>AMPLE</b>', 'EXAMPLE', { html: true }))
          .toBe('EX<b>AMPLE</b>');
        expect(HtmlUtil.highlightWord('A&amp;B', 'A&B', { html: true }))
          .toBe('A&amp;B');
      });
      it('ワードが空の場合はエスケープせずにそのまま返すこと', () => {
        expect(HtmlUtil.highlightWord('<b>a</b>', '', { html: true })).toBe('<b>a</b>');
        expect(HtmlUtil.highlightWord('<b>a</b>', null, { html: true })).toBe('<b>a</b>');
      });
      it('対象の文字列がnull, undefined, 空文字の場合は空文字を返すこと', () => {
        expect(HtmlUtil.highlightWord(null, 'a', { html: true })).toBe('');
        expect(HtmlUtil.highlightWord(undefined, 'a', { html: true })).toBe('');
        expect(HtmlUtil.highlightWord('', 'a', { html: true })).toBe('');
      });
      it('HTMLタグそのものをワードとして指定しても一致させないこと', () => {
        expect(HtmlUtil.highlightWord('<b>abc</b>', '<b>', { html: true }))
          .toBe('<b>abc</b>');
      });
      it('タグ内の改行や空白には一致させないこと', () => {
        expect(HtmlUtil.highlightWord(
          '<a title="hello world">hello world</a>',
          'world',
          { html: true }
        )).toBe(`<a title="hello world">hello <mark style="${style}">world</mark></a>`);
      });
      it('文字参照で表現されたタグもHTMLタグとして扱わず、テキスト部分をハイライトすること', () => {
        expect(HtmlUtil.highlightWord('&lt;script&gt;', 'script', { html: true }))
          .toBe(`&lt;<mark style="${style}">script</mark>&gt;`);
      });
    });
  });

  describe('diffForWeb', () => {
    const added = 'color: var(--dwui-color-text-diff-added, light-dark(#006400, rgb(121, 227, 121)))';
    const removed = 'color: var(--dwui-color-text-diff-removed, light-dark(#ff0000, rgb(222, 109, 109)))';
    const same = 'color: var(--dwui-color-text-diff-same, light-dark(#838383, #808080))';
    it('追加・削除・一致の部分ごとに既定の文字色を持つspanタグで囲むこと', () => {
      expect(HtmlUtil.diffForWeb('abc', 'abd'))
        .toBe(`<span style="${same}">ab</span><span style="${removed}">c</span><span style="${added}">d</span>`);
    });
    it('差分をHTMLエスケープすること', () => {
      expect(HtmlUtil.diffForWeb('<i>', '<b>'))
        .toBe(`<span style="${same}">&lt;</span><span style="${removed}">i</span><span style="${added}">b</span><span style="${same}">&gt;</span>`);
    });
    it('ignoreCaseを指定した場合は大文字小文字を区別しないこと', () => {
      expect(HtmlUtil.diffForWeb('ABC', 'abc', { ignoreCase: true })).toBe(`<span style="${same}">abc</span>`);
    });
    it('classを指定した場合は既定の文字色とあわせて付与すること', () => {
      expect(HtmlUtil.diffForWeb('a', 'b', {
        added: { class: 'added' },
        removed: { class: 'removed' }
      })).toBe(`<span class="removed" style="${removed}">a</span><span class="added" style="${added}">b</span>`);
    });
    it('styleを指定した場合は既定の文字色より後に出力すること', () => {
      expect(HtmlUtil.diffForWeb('a', 'a', {
        same: {
          style: {
            color: 'blue',
            fontWeight: 700
          }
        }
      })).toBe(`<span style="${same}; color: blue; font-weight: 700">a</span>`);
    });
    it('null, undefinedは空文字として比較すること', () => {
      expect(HtmlUtil.diffForWeb(null, 'a')).toBe(`<span style="${added}">a</span>`);
      expect(HtmlUtil.diffForWeb('a', undefined)).toBe(`<span style="${removed}">a</span>`);
      expect(HtmlUtil.diffForWeb(null, undefined)).toBe('');
    });
  });
});
