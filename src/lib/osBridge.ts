/**
 * 外部のHTMLアプリを実行する前に、OSの橋渡しスクリプトを差し込む。
 * ブラウザ標準の <select> のポップアップは出さず、選択肢を親（OS）に送り、
 * OSの下からのシートで選んでもらって、結果を <select> に戻す。
 */
function osSelectBridge() {
  var pending: Record<string, HTMLSelectElement> = {};
  var seq = 0;

  function opt(o: HTMLOptionElement) {
    return { value: o.value, label: o.textContent || o.value, disabled: o.disabled, selected: o.selected };
  }

  function describe(sel: HTMLSelectElement) {
    var groups: { label: string; options: ReturnType<typeof opt>[] }[] = [];
    var loose: ReturnType<typeof opt>[] = [];
    Array.prototype.forEach.call(sel.children, function (ch: Element) {
      if (ch.tagName === 'OPTGROUP') {
        var list: ReturnType<typeof opt>[] = [];
        Array.prototype.forEach.call(ch.children, function (o: HTMLOptionElement) {
          if (!o.hidden) list.push(opt(o));
        });
        groups.push({ label: (ch as HTMLOptGroupElement).label, options: list });
      } else if (ch.tagName === 'OPTION') {
        var o = ch as HTMLOptionElement;
        if (!o.hidden) loose.push(opt(o));
      }
    });
    if (loose.length) groups.unshift({ label: '', options: loose });
    return groups;
  }

  function open(sel: HTMLSelectElement) {
    var rid = 'r' + ++seq;
    pending[rid] = sel;
    var values = Array.prototype.filter.call(sel.options, function (o: HTMLOptionElement) { return o.selected; })
      .map(function (o: HTMLOptionElement) { return o.value; });
    window.parent.postMessage({
      __wos: 'select',
      rid: rid,
      multiple: sel.multiple,
      groups: describe(sel),
      values: values,
    }, '*');
  }

  window.addEventListener('message', function (e: MessageEvent) {
    var d = e.data;
    if (!d || d.__wos !== 'select-result') return;
    var sel = pending[d.rid];
    if (!sel) return;
    delete pending[d.rid];
    var chosen: string[] = Array.isArray(d.values) ? d.values.map(String) : [];
    if (sel.multiple) {
      Array.prototype.forEach.call(sel.options, function (o: HTMLOptionElement) {
        o.selected = chosen.indexOf(o.value) !== -1;
      });
    } else if (chosen.length) {
      sel.value = chosen[0];
    } else {
      return;
    }
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  });

  function selectFrom(target: EventTarget | null) {
    var el = target as HTMLElement | null;
    return el && el.closest ? (el.closest('select') as HTMLSelectElement | null) : null;
  }

  document.addEventListener('mousedown', function (e: MouseEvent) {
    var sel = selectFrom(e.target);
    if (!sel || sel.disabled) return;
    e.preventDefault();
    sel.focus();
    open(sel);
  }, true);

  document.addEventListener('keydown', function (e: KeyboardEvent) {
    var sel = selectFrom(e.target);
    if (!sel || sel.disabled) return;
    if (e.key === 'Enter' || e.key === ' ' || (e.altKey && e.key === 'ArrowDown')) {
      e.preventDefault();
      open(sel);
    }
  }, true);
}

const BRIDGE_TAG = `<script data-wos-bridge>(${osSelectBridge.toString()})();</script>`;

/** HTML の末尾（</body> の前）に OS の橋渡しを差し込んだ文字列を返す */
export function withOsBridge(html: string): string {
  if (/data-wos-bridge/.test(html)) return html;
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${BRIDGE_TAG}</body>`);
  return html + BRIDGE_TAG;
}
