// Original two-colour engravings. Only literal geometry and bounded numerical
// coordinates enter SVG; names, quotes and imported save text use textContent.
const ns='http://www.w3.org/2000/svg';
function diagram(p,cl,w,h,body){
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('class',cl);
 svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('aria-hidden','true');
 svg.innerHTML=body;p.prepend(svg);return svg;
}
const glyphs={
 overview:'M3 4H11V12H3ZM15 4H21V8H15ZM15 12H21V20H15ZM3 16H11V20H3Z',
 finance:'M3 19H21M5 15V12M11 15V9M17 15V6M3 9L10 6L14 7L20 3',
 farms:'M11 20Q11 9 19 6M12 14Q11 4 21 3Q22 14 12 14ZM12 17Q4 18 3 10Q11 10 12 17ZM4 21H20',
 production:'M3 20V10L10 6V10L16 6V11L18 3H21V20ZM7 15H9M13 15H15',
 shops:'M3 9L5 4H19L21 9Q21 14 16.5 11Q12 14 7.5 11Q3 14 3 9M5 13V20H19V13M10 20V15H14V20M9 4L8 9M15 4L16 9',
 staff:'M9 12A4 4 0 1 1 9 4A4 4 0 0 1 9 12M2 20Q2 14 9 14T16 20M16 5Q23 8 16 11M17 14Q22 16 22 20',
 storage:'M3 7L12 3L21 7L12 11ZM3 7V17L12 21L21 17V7M12 11V21M7 5L16 9V13',
 logistics:'M6 4A2 2 0 1 1 6 8A2 2 0 0 1 6 4M18 16A2 2 0 1 1 18 20A2 2 0 0 1 18 16M8 6H17Q21 6 21 9T17 12H7Q3 12 3 15T7 18H16',
 contracts:'M6 3H18V21L15 19L12 21L9 19L6 21ZM9 8H15M9 11H15M10 15L12 17L15 14',
 growth:'M5 20H19M7 16L3 7L9 10L12 4L15 10L21 7L17 16ZM10 13H14',
 pin:'M12 21Q4 13 5 9A7 7 0 0 1 19 9Q20 13 12 21M12 7A2.2 2.2 0 1 1 11.99 7'
};
export function glyph(p,k){
 return diagram(p,'ty-icon',24,24,'<path d="'+glyphs[k]+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>');
}
const sun='<circle cx="221" cy="51" r="32" fill="#efb457"/>';
const cliffs='<path d="M0 85L38 53L64 64L91 36L113 56L151 31L214 83L272 62L303 73L360 33V120H0Z" fill="#6ba28b"/><path d="M0 101L44 67L71 79L123 59L177 90L209 85L256 98L346 61L360 71V128H0Z" fill="#327266"/>';
const tree=(x,y,n=1)=>'<g transform="translate('+x+' '+y+') scale('+n+')"><path fill="#123d35" d="M0 0Q-7-27 4-50Q-1-62-23-50Q-20-64 4-56Q-14-77-27-67Q-11-83 5-59Q9-83 25-74Q9-69 7-58Q19-68 33-54Q19-54 9-54Q27-44 20-30Q18-43 5-50Q-1-24 6 0Z"/></g>';
const boat='<path fill="#f3d9a1" d="M227 87L234 96H271L281 87ZM253 38L232 81H253ZM256 55V81H273ZM254 38V86H256V38Z"/><path fill="#cb7145" d="M256 37L268 40L256 44ZM239 74H252V77H237Z"/>';
const hall='<path d="M30 90V57L82 36L138 57V90Z" fill="#153d38"/><path fill="#daa458" d="M21 57L83 31L146 57ZM24 61H143V65H24ZM16 88H152V92H16ZM9 93H156V97H9Z"/><path d="M34 65V88M50 65V88M66 65V88M100 65V88M116 65V88M132 65V88" stroke="#f8dfa2" stroke-width="8"/><path d="M75 88V73Q83 63 91 73V88Z" fill="#f3d18c"/>';
export function coast(p){
 return diagram(p,'ty-coast',360,126,sun+cliffs+'<path d="M0 95H360V126H0Z" fill="#2a726b"/>'+boat+hall+tree(166,99,.8)+tree(333,113,1.35)+tree(302,103,.72)+'<path fill="none" stroke="#c1cc91" stroke-width="1.8" d="M199 101H260M228 106H280M55 105H125M104 111H159M184 116H226M19 113H68"/><path d="M0 110L77 112L116 126H0ZM255 126L325 95L360 89V126Z" fill="#112f2d"/>');
}
export function chart(p,ledger){
 const ops=ledger.filter(o=>!['property','capital','equipment','dividend'].includes(o.category)).slice(0,18).reverse();
 const peak=Math.max(1,...ops.map(o=>Math.abs(o.amount)));
 const geom=ops.map(({amount},i)=>{
  const h=Math.max(2,Math.round(38*Math.abs(amount)/peak)),x=6+(18-ops.length+i)*19;
  return '<rect width="13" height="'+h+'" x="'+x+'" y="'+(amount>0?43-h:47)+'" rx="1.5" fill="'+(amount>0?'#24725b':'#bd623b')+'"/>';
 }).join('');
 const svg=diagram(p,'ty-chart',351,90,'<path stroke="#dbd0b6" fill="none" d="M1 7H349M1 25H349M1 65H349M1 83H349"/><path stroke="#85744d" d="M1 45H349"/>'+geom);
 svg.removeAttribute('aria-hidden');svg.setAttribute('role','img');
 svg.setAttribute('aria-label','Операции слева направо: '+(ops.map(o=>o.amount).join(', ')||'ещё нет операций'));
 return svg;
}
export function floorplan(p,i){
 const pos=[[12,13],[12,37],[34,13]][i];
 return diagram(p,'ty-plan',126,91,'<rect x="4" y="5" width="118" height="81" rx="4" fill="#efe2c4"/><path d="M41 83H7V8H119V83H86" stroke="#755536" fill="none" stroke-width="4"/><path d="M15 66H31V77H15Z" fill="#c08347"/><rect x="83" y="42" width="30" height="10" rx="2" fill="#bd7745"/><path d="M92 48H101M59 83V71M54 76L59 71L64 76" stroke="#83512c" stroke-width="2" fill="none"/><g transform="translate('+pos[0]+' '+pos[1]+')"><rect width="30" height="14" rx="2" fill="#1c6254"/><path d="M6 4V10M12 4V10M18 4V10M24 4V10" stroke="#ffda91" stroke-width="3"/></g>');
}
