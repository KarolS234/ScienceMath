const gridLine = (x1,y1,x2,y2) => `<line class="graph-grid" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
const axis = (x1,y1,x2,y2) => `<line class="graph-axis" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
const label = (x,y,text,anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
const dot = (x,y) => `<circle class="graph-dot" cx="${x}" cy="${y}" r="3.5"/>`;
const tickLabel = (value, format) => {
 const size = Math.abs(value);
 return size !== 0 && (size < 0.001 || size >= 10000) ? value.toExponential(1).replace('.0e','e') : format(value);
};

function extent(value) {
 if (value === 0) return 1;
 const power = 10 ** Math.floor(Math.log10(value));
 if (power === 0) return value;
 const step = [1,2,5,10].find(step=>value/power <= step) ?? 10;
 const limit = step * power;
 return Number.isFinite(limit) ? Math.max(value,limit) : value;
}

export function vectorGraph([x,y], format) {
 const cx = 180, cy = 142, span = 108;
 const limit = extent(Math.max(Math.abs(x),Math.abs(y)));
 const sx = cx + x/limit*span, sy = cy - y/limit*span;
 const grid = [-1,-.5,.5,1].map(tick => {
  const dx = tick*span, value = tickLabel(tick*limit,format);
  return gridLine(cx+dx,cy-span,cx+dx,cy+span) + gridLine(cx-span,cy-dx,cx+span,cy-dx)
   + label(cx+dx,cy+span+19,value) + label(cx-span-8,cy-dx+4,value,'end');
 }).join('');
 const arrow = x === 0 && y === 0 ? dot(cx,cy) : `
  <path class="graph-projection" d="M ${cx} ${sy} H ${sx} V ${cy}"/>
  <line class="graph-data" x1="${cx}" y1="${cy}" x2="${sx}" y2="${sy}" marker-end="url(#vector-arrow)"/>`;
 return `<svg viewBox="0 0 360 280" aria-hidden="true" focusable="false">
  <defs><marker id="vector-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
   <path class="graph-dot" d="M 0 0 L 10 5 L 0 10 Z"/>
  </marker></defs>
  ${grid}${axis(cx,cy+span,cx,cy-span)}${axis(cx-span,cy,cx+span,cy)}
  ${label(cx+span+15,cy+4,'X')}${label(cx,cy-span-10,'Y')}${label(cx+10,cy+15,'0')}
  ${arrow}
 </svg><p class="note">X = ${format(x)} · Y = ${format(y)}${x === 0 && y === 0 ? ' · Vector nulo' : ''}</p>`;
}

export function distanceGraph(segments, format) {
 const left = 72, right = 330, top = 36, bottom = 208;
 let total = 0;
 const distances = [0,...segments.map(distance => total += distance)];
 const limit = extent(total);
 const x = index => left + (right-left)*index/segments.length;
 const y = distance => bottom - (bottom-top)*(distance/limit);
 const grid = [0,.5,1].map(tick=>gridLine(left,y(tick*limit),right,y(tick*limit))
  + label(left-8,y(tick*limit)+4,tickLabel(tick*limit,format),'end')).join('');
 const labelEvery = Math.ceil(segments.length/5);
 const ticks = distances.map((_,index) => index === segments.length || (index % labelEvery === 0 && segments.length-index >= labelEvery)
  ? label(x(index),bottom+20,index) : '').join('');
 return `<svg viewBox="0 0 360 254" aria-hidden="true" focusable="false">
  ${grid}${axis(left,bottom,left,top)}${axis(left,bottom,right,bottom)}${ticks}
  ${label(left,18,'Distancia (m)','start')}${label(right,247,'Tramo','end')}
  <polyline class="graph-data" points="${distances.map((distance,index)=>`${x(index)},${y(distance)}`).join(' ')}"/>
  ${distances.map((distance,index)=>dot(x(index),y(distance))).join('')}
 </svg><p class="note">${segments.length === 1 ? '1 tramo' : `${segments.length} tramos`} · ${format(total)} m acumulados</p>`;
}
