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
});
