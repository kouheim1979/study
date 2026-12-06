'use strict';
/* 広告（Google AdSense）の設定
   ・審査に通ったら client に「ca-pub-」で始まるIDを、slots に広告ユニットのIDを入れてください。
   ・client が空のあいだは、広告枠は表示されません（ページの見た目は変わりません）。
   ・slots を空のまま client だけ入れると、自動広告だけが動きます。 */
const SITE_ADS = {
  client: '',
  slots: {'after-list': '', 'mid': '', 'article': ''},
};
(() => {
  const c = SITE_ADS.client;
  if (!/^ca-pub-\d{10,}$/.test(c)) return;
  const s = document.createElement('script');
  s.async = true; s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(c);
  document.head.append(s);
  for (const box of document.querySelectorAll('.ad[data-ad]')) {
    const slot = SITE_ADS.slots[box.dataset.ad];
    if (!slot) continue;
    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    Object.assign(ins.dataset, {adClient: c, adSlot: slot, adFormat: 'auto', fullWidthResponsive: 'true'});
    box.hidden = false;
    box.append(ins);
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }
})();
