// Home page cards: the first three guides from guides/guides.js
(function () {
  var list = document.getElementById('picks');
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  (window.GUIDES || []).filter(function (g) {
    return g && g.title && /^(https?:\/\/|[a-z0-9-]+\/$)/i.test(g.link || '');
  }).slice(0, 3).forEach(function (g) {
    var li = el('li'), card = el('article', 'gcard');
    var a = el('a', 'read', 'Read guide \u2192');
    a.href = /^https?:/i.test(g.link) ? g.link : 'guides/' + g.link;
    card.appendChild(el('h3', '', g.title));
    if (g.description) card.appendChild(el('p', '', g.description));
    card.appendChild(a);
    li.appendChild(card);
    list.appendChild(li);
  });
})();
