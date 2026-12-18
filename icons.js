// Small monochrome artwork rendered from paths so controls retain their text colour.
const shapes = {
  volume:'M3 9H7L12 5V19L7 15H3Z M15 8Q20 12 15 16 M18 5Q25 12 18 19',
  settings:'M10 3H14L14.8 5.6L17 6.8L19.8 6.2L21.5 9.5L19.5 11.4V13L21.5 14.8L19.8 18L17 17.5L14.8 18.7L14 21H10L9.2 18.7L7 17.4L4.2 18L2.5 14.8L4.5 13V11.3L2.5 9.5L4.2 6.2L7 6.8L9.2 5.5Z M15.4 12A3.4 3.4 0 1 1 8.6 12A3.4 3.4 0 1 1 15.4 12Z',
  play:'M6 3.5L20 12L6 20.5Z',
  team:'M13.5 8A3.5 3.5 0 1 1 6.5 8A3.5 3.5 0 1 1 13.5 8Z M3 20V18.5Q3 14 9.8 14Q16.6 14 16.6 18.5V20 M16 4.8Q21 5.2 19.5 9.6Q18.9 11 17 11.5 M18.7 14.5Q22 15.5 22 19',
  user:'M16 7.5A4 4 0 1 1 8 7.5A4 4 0 1 1 16 7.5Z M4.3 21V19Q4.3 14.2 12 14.2Q19.7 14.2 19.7 19V21',
  map:'M2.5 6L9 3.4L15.2 6.4L21.5 3.8V18L15.2 20.6L8.8 17.7L2.5 20.2Z M9 3.5V17.6 M15.2 6.4V20.5',
  book:'M3 4.5Q8.5 3 12 6.3Q16 3 21 4.5V18.8Q16.6 17.5 12 20.5Q7 17.5 3 18.8Z M12 6.5V20',
  film:'M3 5H21V19H3Z M7 5V19 M17 5V19 M3 9H7 M3 15H7 M17 9H21 M17 15H21',
  pin:'M19.4 10C19.4 15 12 21.5 12 21.5S4.6 15 4.6 10A7.4 7.4 0 1 1 19.4 10Z M14.6 10A2.6 2.6 0 1 1 9.4 10A2.6 2.6 0 1 1 14.6 10Z',
  layers:'M2.5 8L12 3.5L21.5 8L12 12.5Z M3 12L12 16.4L21 12 M3 16L12 20.4L21 16'
};
const iconCache = new Map();
function draw(el) {
  const name = el.dataset.i;
  if (!shapes[name]) return;
  if (!iconCache.has(name)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 72;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(3,3);
    ctx.strokeStyle = ctx.fillStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = ctx.lineCap = 'round';
    const shape = new Path2D(shapes[name]);
    if (name === 'play') ctx.fill(shape); else ctx.stroke(shape);
    iconCache.set(name,'url("' + canvas.toDataURL() + '")');
  }
  el.style.setProperty('--icon',iconCache.get(name));
  el.setAttribute('aria-hidden','true');
}
function scan(node) {
  if (node.nodeType !== 1) return;
  if (node.matches('i[data-i]')) draw(node);
  node.querySelectorAll('i[data-i]').forEach(draw);
}
scan(document.documentElement);
new MutationObserver(changes => {
  for (const change of changes) {
    if (change.type === 'attributes') draw(change.target);
    else change.addedNodes.forEach(scan);
  }
}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-i']});
