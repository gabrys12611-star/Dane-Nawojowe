/* Edytor dokumentacji — geometria wprowadzana ręcznie, bez projektowania elektrycznego */
const phaseColors={N:'#64748b',U:'#c73535',V:'#2468ca',W:'#8751be'};
const manualColors={N:'#172033',U:phaseColors.U,V:phaseColors.V,W:phaseColors.W};
function normalizeManualPoint(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&Math.abs(p.y)<=20000?{x:p.x,y:p.y}:null}
function normalizeManual(d){return (Array.isArray(d.manual)?d.manual:[]).slice(0,2000).flatMap(m=>{if(!m)return [];const a=normalizeManualPoint(m.a),b=normalizeManualPoint(m.b),color=Object.hasOwn(manualColors,m.color)?m.color:'N';if(!a)return [];if(m.type==='note')return [{type:'note',a,color,text:String(m.text||'').slice(0,40)}];return m.type==='segment'&&b?[{type:'segment',a,b,color}]:[]})}
function normalizeDrawing(d={}){return {manual:normalizeManual(d),workHeight:Math.max(200,Math.min(800,Number(d.workHeight)||350)),slots:Math.max(2,Math.min(144,Number.isInteger(+d.slots)?+d.slots:24)),marks:Array.isArray(d.marks)?d.marks.slice(0,2000):[],terminal:Array.isArray(d.terminal)?d.terminal.slice(0,36):[],connection:['Gwiazda','Trójkąt'].includes(d.connection)?d.connection:''}}
function drawingLanes(d){
 const groups={top:[],bottom:[]},result=[];
 d.marks.forEach((m,i)=>{
  const a=Number(m.a),b=Number(m.b),n=d.slots;
  if(m.type==='label'||m.type==='line'||m.type==='outline'||!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<1||a>n||b>n||a===b)return;
  const dir=m.direction||'right', spans=dir==='right'&&b<a?[[a,n+0.5],[0.5,b]]:dir==='left'&&b>a?[[0.5,a],[b,n+0.5]]:[[Math.min(a,b),Math.max(a,b)]];
  const lanes=groups[m.side==='bottom'?'bottom':'top'];
  let lane=lanes.findIndex(used=>spans.every(([a,b])=>used.every(([c,e])=>b<c||e<a)));
  if(lane<0){lane=lanes.length;lanes.push([])}
  lanes[lane].push(...spans);result[i]=lane;
 });return {result,top:groups.top.length,bottom:groups.bottom.length};
}
// Geometria obrysów: stałe nachylenie, a nie stała wysokość wierzchołków.
function outlineSpan(a,b,n,direction='right'){
 let span=b-a;
 if(direction==='right'&&span<0)span+=n;
 if(direction==='left'&&span>0)span-=n;
 return span;
}
// Przycinanie odcinków w płaszczyźnie rysunku, bez domykania na brzegu.
function clipOutline(points,left,right,offset=0){
 let out=[],last=null;
 for(let i=1;i<points.length;i++){
  let [x1,y1]=points[i-1], [x2,y2]=points[i];x1+=offset;x2+=offset;
  const dx=x2-x1,dy=y2-y1;
  let t0=0,t1=1;
  if(dx===0){if(x1<left||x1>right){last=null;continue}}
  else {let u=(left-x1)/dx,v=(right-x1)/dx;t0=Math.max(0,Math.min(u,v));t1=Math.min(1,Math.max(u,v));if(t0>t1){last=null;continue}}
  let p=[Math.max(left,Math.min(right,x1+dx*t0)),y1+dy*t0],q=[Math.max(left,Math.min(right,x1+dx*t1)),y1+dy*t1];
  if(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-8)continue;
  if(!last||Math.hypot(p[0]-last[0],p[1]-last[1])>1e-7)out.push('M '+p.join(' '));
  out.push('L '+q.join(' '));last=q;
 }
 return out.join(' ');
}
function decorativeCoilPath(x,xx,y,period,direction,half=105,left=0){
 const wrap=direction==='right'&&xx<x?1:direction==='left'&&xx>x?-1:0;
 const end=xx+wrap*period,mid=(x+end)/2,depth=Math.abs(end-x)/2;
 const pts=[[x,y-half],[mid,y-half-depth],[end,y-half],[end,y+half],[mid,y+half+depth],[x,y+half],[x,y-half]];
 const right=left+period;
 return clipOutline(pts,left,right)+(wrap?' '+clipOutline(pts,left,right,-wrap*period):'');
}
function drawingSVG(data,view='flat',interactive=false){
 const d=normalizeDrawing(data),n=d.slots,round=view==='round',lanes=drawingLanes(d),hasOutline=d.marks.some(m=>m.type==='outline'),half=hasOutline?105:35,w=round?480:Math.max(720,n*30+40),step=(w-40)/(n-1),period=step*n;
 const depths=d.marks.filter(m=>m.type==='outline'&&Number.isInteger(+m.a)&&Number.isInteger(+m.b)&&+m.a>=1&&+m.a<=n&&+m.b>=1&&+m.b<=n).map(m=>Math.abs(outlineSpan(+m.a,+m.b,n,m.direction||'right'))*step/2);
 const depth=hasOutline?Math.max(0,...depths):0,baseY=Math.max(200,half+depth+20,55+lanes.top*12),baseH=round?480:Math.max(460,baseY+half+depth+105+lanes.bottom*12),h=round?480:baseH+d.workHeight;
 const xy=i=>round?[240+145*Math.sin((i-1)*2*Math.PI/n),240-145*Math.cos((i-1)*2*Math.PI/n)]:[20+(i-1)*step,baseY];
 const point=i=>xy(i).map(x=>x.toFixed(2)).join(' ');
 let out='<svg xmlns="http://www.w3.org/2000/svg" class="winding-svg" data-view="'+view+'" data-base-y="'+baseY+'" data-base-h="'+baseH+'" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" style="background:white;overflow:hidden" role="img" aria-label="'+(round?'Przekrój stojana':'Schemat rozwinięty')+'"><rect width="'+w+'" height="'+h+'" fill="#fff"/>';
 if(round)out+='<circle cx="240" cy="240" r="177" fill="#e1e7ef" stroke="#64748b"/><circle cx="240" cy="240" r="124" fill="#fff" stroke="#64748b"/>';
 for(let i=1;i<=n;i++){let [x,y]=xy(i),a=(i-1)*2*Math.PI/n,tx=round?240+196*Math.sin(a):x,ty=round?240-196*Math.cos(a)+4:hasOutline?baseY+half+depth+22:baseY+60;
 out+='<g '+(interactive?'data-slot="'+i+'"':'')+'><rect x="'+(x-(round?Math.min(8,365/n):7))+'" y="'+(y-(round?12:hasOutline?half:12))+'" width="'+(round?Math.min(16,730/n):14)+'" height="'+(round?24:hasOutline?2*half:48)+'" rx="3" fill="#f2f5fa" fill-opacity="'+(hasOutline&&!round?.22:1)+'" stroke="#64748b" '+(round?'transform="rotate('+((i-1)*360/n)+' '+x+' '+y+')"':'')+'/><text x="'+tx+'" y="'+ty+'" fill="#334155" text-anchor="middle" font-size="'+(round&&n>48?8:12)+'">'+i+'</text></g>'}
 d.marks.forEach((m,index)=>{let a=+m.a,b=+m.b;if(!Number.isInteger(a)||a<1||a>n)return;let color=phaseColors[m.phase]||'#334155',[x,y]=xy(a);
 if(m.type==='label'){out+='<text x="'+x+'" y="'+(y-17)+'" fill="'+color+'" font-size="12" font-weight="bold" text-anchor="middle">'+esc(String(m.text||'').slice(0,40))+'</text>';return}
 if(!Number.isInteger(b)||b<1||b>n||a===b)return;let [xx,yy]=xy(b),path;
 if(round)path='M '+point(a)+' Q 240 240 '+point(b);
 else if(m.type==='outline')path=decorativeCoilPath(x,xx,y,period,m.direction||'right',half,20-step/2);
 else if(m.type==='lower'){let level=baseY+half+depth+45+(lanes.result[index]||0)*12;path='M '+x+' '+(y+half)+' V '+level+' H '+xx+' V '+(yy+half)}
 else if(m.type==='line')path='M '+point(a)+' L '+point(b);
 else {let top=m.side==='bottom'?baseY+85+(lanes.result[index]||0)*12:baseY-40-(lanes.result[index]||0)*12;
 const dir=m.direction||'right',crossRight=dir==='right'&&b<a,crossLeft=dir==='left'&&b>a;
 if(crossRight||crossLeft){let exit=crossRight?w-2:2,entry=crossRight?2:w-2;path='M '+x+' '+y+' V '+top+' H '+exit+' M '+entry+' '+top+' H '+xx+' V '+yy}
 else path='M '+x+' '+y+' V '+top+' H '+xx+' V '+yy}
 if(interactive)out+='<path class="drag-hit" data-mark="'+index+'" d="'+path+'" stroke="transparent" stroke-width="16" fill="none" pointer-events="stroke"/>';
 out+='<path pointer-events="none" d="'+path+'" stroke="'+color+'" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+(!round&&m.type==='outline'?'':'<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+color+'"/><circle cx="'+xx+'" cy="'+yy+'" r="3" fill="'+color+'"/>');
 });
 if(!round){
   if(interactive){out+='<line x1="8" x2="'+(w-8)+'" y1="'+baseH+'" y2="'+baseH+'" stroke="#cbd5e1" stroke-dasharray="4 5" pointer-events="none"/>';out+='<text x="12" y="'+(baseH+16)+'" fill="#64748b" font-size="11" pointer-events="none">Pole ręcznych połączeń</text>';}
   const pos=p=>[(p.x*w).toFixed(2),(baseY+p.y).toFixed(2)];
   d.manual.forEach((m,i)=>{const a=pos(m.a),color=manualColors[m.color],attr=interactive?' data-manual="'+i+'"':'';
    if(m.type==='note'){out+='<text'+attr+' x="'+a[0]+'" y="'+a[1]+'" font-size="15" font-weight="bold" fill="'+color+'">'+esc(m.text)+'</text>';return}
    const b=pos(m.b),path='M '+a.join(' ')+' L '+b.join(' ');
    if(interactive)out+='<path class="manual-hit"'+attr+' d="'+path+'" fill="none" stroke="transparent" stroke-width="16"/>';
    out+='<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2.8" stroke-linecap="round" pointer-events="none"/>';
   });
 }
 return out+'</svg>';
}
function terminalSVG(data,interactive=false){const d=normalizeDrawing(data),pts=[[70,65],[180,65],[290,65],[70,145],[180,145],[290,145]],names=['U1','V1','W1','W2','U2','V2'];let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 210" class="terminal-svg" role="img" aria-label="Tabliczka zaciskowa"><rect width="360" height="210" rx="12" fill="#f4f6fa"/><rect x="28" y="25" width="304" height="160" rx="12" fill="#dce4ef" stroke="#64748b"/>';
 for(const t of d.terminal){let a=pts[t.a],b=pts[t.b];if(a&&b&&t.a!==t.b)s+='<path d="M'+a.join(' ')+' L'+b.join(' ')+'" stroke="#b77928" stroke-width="10" stroke-linecap="round"/>'}
 pts.forEach(([x,y],i)=>{s+='<g '+(interactive?'data-terminal="'+i+'"':'')+'><circle cx="'+x+'" cy="'+y+'" r="17" fill="#fafafa" stroke="#64748b" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="#8794a7"/><text x="'+x+'" y="'+(y+32)+'" text-anchor="middle" font-size="13" fill="#23344a">'+names[i]+'</text></g>'});return s+'</svg>'}
function cardDrawings(d){return '<div class="drawing-doc"><h3>Przekrój stojana od czoła</h3>'+drawingSVG(d,'round')+'<h3>Schemat rozwinięty stojana</h3>'+drawingSVG(d,'flat')+'<p>Faza U – czerwona • V – niebieska • W – fioletowa</p><h3>Tabliczka zaciskowa</h3><p>Oznaczenie połączenia: '+esc(d.connection||'Nie określono')+'</p>'+terminalSVG(d)+'<p class="drawing-warning">Dokumentacja ręczna. Schemat i połączenia wymagają weryfikacji specjalisty.</p></div>'}
function mountDrawing(host,initial){let state=normalizeDrawing(initial),undo=[],redo=[],first=null,terminalFirst=null,view='flat',selected=-1,manualFirst=null,zoomLevel=100,panEnabled=false;
 host.innerHTML='<div class="drawing-editor"><h2>Kreator schematów uzwojeń</h2><p class="drawing-warning">Edytor dokumentacji graficznej. Nie projektuje ani nie sprawdza poprawności elektrycznej.</p><div class="drawing-controls"><label>Liczba żłobków<input id="wd-n" type="number" min="2" max="144" step="1" value="'+state.slots+'"></label><label>Faza<select id="wd-phase"><option value="N">Neutralny – szary</option><option value="U">U – czerwony</option><option value="V">V – niebieski</option><option value="W">W – fioletowy</option></select></label><label>Narzędzie<select id="wd-tool"><option value="outline">Kształt cewki – skośne zakończenia</option><option value="lower">Linia pod cewkami – ręczna</option><option value="coil">Cewka – dotychczasowy kształt</option><option value="line">Linia prosta</option><option value="label">Oznaczenie</option><option value="manual-line">Rysowanie połączeń – kliknij lub przeciągnij</option><option value="manual-note">Oznaczenie w dowolnym miejscu</option><option value="manual-erase">Gumka ręcznych połączeń</option><option value="recolor">Zmień kolor linii</option><option value="move">Przenieś linię</option><option value="duplicate">Kopiuj i przenieś</option></select></label><label>Strona schematu<select id="wd-side"><option value="top">Górna</option><option value="bottom">Dolna</option></select></label><label>Kierunek rysowania<select id="wd-direction"><option value="right">W prawo (z zawijaniem)</option><option value="left">W lewo (z zawijaniem)</option><option value="direct">Bez zawijania</option></select></label><label>Opis oznaczenia<input id="wd-text" maxlength="40" placeholder="np. U1"></label></div><div class="row"><button type="button" id="wd-round">Przekrój z góry</button><button type="button" id="wd-flat">Schemat rozwinięty</button><button type="button" id="wd-png">PNG widoku</button><button type="button" id="wd-zoom" aria-pressed="false">Powiększ rysunek</button></div><div class="drawing-controls manual-controls"><label>Wysokość pola pod schematem<select id="wd-height"><option value="200">200</option><option value="350">350</option><option value="500">500</option><option value="650">650</option><option value="800">800</option></select></label><label>Kolor ręcznej linii<select id="wd-manual-color"><option value="N">Czarny</option><option value="U">Czerwony</option><option value="V">Niebieski</option><option value="W">Fioletowy</option></select></label><div class="row"><button type="button" id="wd-manual-start" aria-pressed="false">✎ Rysuj połączenia</button><button type="button" id="wd-manual-cancel">Anuluj punkt</button></div></div><p id="wd-status" class="drawing-status" role="status" aria-live="polite"></p><div class="wd-zoom-bar" role="group" aria-label="Powiększenie schematu"><button type="button" id="wd-minus" aria-label="Oddal">−</button><input id="wd-scale" type="range" min="100" max="600" step="25" value="100" aria-label="Powiększenie"><button type="button" id="wd-plus" aria-label="Przybliż">+</button><output id="wd-percent">100%</output><button type="button" id="wd-focus">Zbliż żłobki</button><button type="button" id="wd-pan" aria-pressed="false">✥ Przesuń widok</button><button type="button" id="wd-reset-zoom">Dopasuj</button></div><div id="wd-canvas" class="drawing-canvas"></div><div id="wd-slots" class="drawing-slots"></div><div class="row"><button type="button" id="wd-undo">Cofnij</button><button type="button" id="wd-redo">Ponów</button><button type="button" id="wd-clear">Wyczyść rysunek</button></div><label>Elementy schematu – wybierz konkretny obrys<select id="wd-elements"></select></label><p id="wd-selected">Nie wybrano elementu.</p><button type="button" id="wd-color-selected">Zmień kolor tylko wybranego elementu</button> <button type="button" id="wd-remove">Usuń wybrany element</button> <button type="button" id="wd-copy">Powiel wybrany element</button><hr><h2>Tabliczka zaciskowa</h2><label>Opis rodzaju połączenia<select id="wd-connection"><option value="">Nie określono</option><option>Gwiazda</option><option>Trójkąt</option></select></label><p>Wybierz ręcznie dwa punkty, aby zapisać graficzne połączenie. Wybór opisu nie tworzy mostków automatycznie.</p><div id="wd-terminal"></div><p id="wd-terminal-status"></p><button type="button" id="wd-terminal-clear">Wyczyść mostki</button></div>';
 const el=id=>host.querySelector('#wd-'+id),commit=fn=>{undo.push(JSON.stringify(state));redo=[];fn();first=null;terminalFirst=null;manualFirst=null;paint()};
 function pick(i){let type=el('tool').value,phase=el('phase').value;if(['move','duplicate','recolor'].includes(type)||type.startsWith('manual-'))return;if(type==='label'){let text=el('text').value.trim();if(!text){toast('Wpisz oznaczenie');return}commit(()=>state.marks.push({type,a:i,phase,text}));return}if(first===null){first=i;paint();return}if(first===i){first=null;paint();return}let a=first;commit(()=>state.marks.push({type,a,b:i,phase,side:type==='lower'?'bottom':el('side').value,direction:type==='lower'?'direct':el('direction').value}))}
 function terminalPick(i){if(terminalFirst===null){terminalFirst=i;paint();return}if(terminalFirst===i){terminalFirst=null;paint();return}let a=terminalFirst;commit(()=>state.terminal.push({a,b:i}))}
 function highlightSelection(){
  const svg=el('canvas').querySelector('svg');svg.querySelectorAll('.selection-preview').forEach(x=>x.remove());
  const hit=svg.querySelector('[data-mark="'+selected+'"]');
  if(hit){const halo=hit.cloneNode();halo.removeAttribute('data-mark');halo.setAttribute('class','selection-preview');halo.setAttribute('stroke','#e8a719');halo.setAttribute('stroke-width','5');halo.setAttribute('stroke-dasharray','7 5');halo.setAttribute('opacity','.85');halo.setAttribute('pointer-events','none');svg.append(halo)}
  const m=state.marks[selected];el('selected').textContent=m?'Wybrano element '+(selected+1)+': '+(m.text||m.a+' → '+m.b):'Nie wybrano elementu.';
  el('color-selected').disabled=!m;
 }
 function colorSelected(index,phase){
  if(!Number.isInteger(index)||!state.marks[index])return;
  selected=index;el('elements').value=String(index);if(state.marks[index].phase!==phase)commit(()=>state.marks[index]={...state.marks[index],phase});else highlightSelection();
 }
 function nearestMark(svg,e){
  const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const local=p.matrixTransform(svg.getScreenCTM().inverse());
  const scale=Math.hypot(svg.getScreenCTM().a,svg.getScreenCTM().b)||1,max=12/scale;
  let best=null,dist=max;
  for(const hit of svg.querySelectorAll('[data-mark]')){
   const old=hit.getAttribute('stroke-width');let lo=0,hi=max;
   hit.setAttribute('stroke-width',String(2*hi));
   if(!hit.isPointInStroke(local)){hit.setAttribute('stroke-width',old);continue}
   for(let k=0;k<9;k++){let mid=(lo+hi)/2;hit.setAttribute('stroke-width',String(2*mid));if(hit.isPointInStroke(local))hi=mid;else lo=mid}
   hit.setAttribute('stroke-width',old);if(hi<dist){dist=hi;best=+hit.dataset.mark}
  }return best;
 }
 function attachDrag(){
  const svg=el('canvas').querySelector('svg'),tool=el('tool').value;
  if(tool==='recolor'){
    svg.classList.add('recolor-mode');
    svg.onclick=e=>{const index=nearestMark(svg,e);if(index!==null)colorSelected(index,el('phase').value)};
    return;
  }
  if(!['move','duplicate'].includes(tool))return;
  svg.classList.add('drag-mode');
  const coord=e=>{let p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
  svg.querySelectorAll('[data-mark]').forEach(hit=>{hit.onpointerdown=e=>{
    if(e.button!==0)return;e.preventDefault();e.stopPropagation();
    const index=+hit.dataset.mark,m=state.marks[index],start=coord(e),n=state.slots;let shift=0;
    const ghost=hit.cloneNode();ghost.removeAttribute('data-mark');ghost.setAttribute('stroke',phaseColors[m.phase]||'#334155');ghost.setAttribute('stroke-width','4');ghost.setAttribute('opacity','.65');ghost.setAttribute('pointer-events','none');svg.append(ghost);
    hit.setPointerCapture(e.pointerId);
    const move=ev=>{let q=coord(ev);if(view==='round'){let a=Math.atan2(start.x-240,240-start.y),b=Math.atan2(q.x-240,240-q.y);let diff=Math.atan2(Math.sin(b-a),Math.cos(b-a));shift=Math.round(diff*n/(2*Math.PI));ghost.setAttribute('transform','rotate('+(shift*360/n)+' 240 240)')}else{let step=(svg.viewBox.baseVal.width-40)/(n-1);shift=Math.round((q.x-start.x)/step);if(m.direction==='direct'||m.type==='line')shift=Math.max(1-Math.min(m.a,m.b),Math.min(n-Math.max(m.a,m.b),shift));const wrap=i=>((i-1+shift)%n+n)%n+1;let preview={...state,marks:state.marks.map((v,j)=>j===index?{...m,a:wrap(m.a),b:wrap(m.b)}:v)};let temp=document.createElement('div');temp.innerHTML=drawingSVG(preview,view,true);const path=temp.querySelector('[data-mark="'+index+'"]');if(path)ghost.setAttribute('d',path.getAttribute('d'))}};
    const cleanup=()=>{hit.onpointermove=hit.onpointerup=hit.onpointercancel=null;ghost.remove()};
    hit.onpointermove=move;hit.onpointercancel=cleanup;hit.onpointerup=ev=>{move(ev);cleanup();if(!shift)return;const wrap=i=>view==='round'||(m.direction!=='direct'&&m.type!=='line')?((i-1+shift)%n+n)%n+1:i+shift;const next={...m,a:wrap(m.a),b:wrap(m.b)};commit(()=>{if(tool==='duplicate')state.marks.push(next);else state.marks[index]=next})};
  }});
 }
 function attachManual(){
  const canvas=el('canvas'),svg=canvas.querySelector('svg'),tool=el('tool').value;
  // Listen on the stable HTML container, rather than assigning events to the replaced SVG.
  canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null;
  const active=tool.startsWith('manual-')&&view==='flat';
  canvas.classList.toggle('manual-active',active);
  el('manual-start').classList.toggle('primary',tool==='manual-line'&&active&&!panEnabled);
  el('manual-start').setAttribute('aria-pressed',String(tool==='manual-line'&&active&&!panEnabled));
  el('manual-start').textContent=tool==='manual-line'&&active?(panEnabled?'✎ Wróć do rysowania':'✓ Rysowanie aktywne'):'✎ Rysuj połączenia';
  if(!active){if(tool.startsWith('manual-'))el('status').textContent='Wybierz schemat rozwinięty.';return}
  svg.classList.add('manual-mode');
  const base=Number(svg.dataset.baseY),box=svg.viewBox.baseVal,w=box.width,h=box.height;
  const status=()=>el('status').textContent=panEnabled?'PRZESUWANIE AKTYWNE — przesuń widok, a następnie wróć do rysowania.':tool==='manual-erase'?'Gumka: dotknij ręcznej linii lub oznaczenia.':tool==='manual-note'?'Oznaczenie: wpisz tekst u góry, następnie dotknij rysunku.':manualFirst?'Punkt początkowy wybrany — kliknij koniec odcinka.':'RYSOWANIE AKTYWNE — kliknij początek i koniec lub przeciągnij od początku do końca.';
  const local=e=>{
   const matrix=svg.getScreenCTM();if(!matrix)return null;
   const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
   const q=p.matrixTransform(matrix.inverse());
   if(!Number.isFinite(q.x)||!Number.isFinite(q.y)||q.x<0||q.x>w||q.y<0||q.y>h)return null;
   return {x:Math.round(q.x/w*100000)/100000,y:Math.round(q.y-base)};
  };
  const px=p=>p.x*w,py=p=>base+p.y,ns='http://www.w3.org/2000/svg';
  function preview(start=null,end=null){
   svg.querySelectorAll('.manual-preview').forEach(n=>n.remove());
   if(!start)return;
   const scale=Math.hypot(svg.getScreenCTM()?.a||1,svg.getScreenCTM()?.b||0)||1;
   const dot=document.createElementNS(ns,'circle');
   for(const [k,v] of Object.entries({class:'manual-preview',cx:px(start),cy:py(start),r:6/scale,fill:'#e8a719',stroke:'#172033','stroke-width':1.5/scale,'pointer-events':'none'}))dot.setAttribute(k,v);
   svg.append(dot);
   if(end){const line=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({class:'manual-preview',x1:px(start),y1:py(start),x2:px(end),y2:py(end),stroke:manualColors[el('manual-color').value]||manualColors.N,'stroke-width':3/scale,'stroke-dasharray':6/scale+' '+3/scale,'pointer-events':'none'}))line.setAttribute(k,v);svg.append(line)}
  }
  let gesture=null;
  function addSegment(a,b){
   if(state.manual.length>=2000){toast('Osiągnięto limit ręcznych elementów');return}
   if(a.x===b.x&&a.y===b.y){manualFirst=a;status();preview(a);return}
   commit(()=>state.manual.push({type:'segment',a,b,color:el('manual-color').value}));
  }
  status();preview(manualFirst);
  canvas.onpointerdown=e=>{
   if(e.button!==0||gesture)return;
   const p=local(e);if(!p)return;
   e.preventDefault();
   gesture={id:e.pointerId,p,x:e.clientX,y:e.clientY,target:e.target.closest?.('[data-manual]')};
   try{canvas.setPointerCapture(e.pointerId)}catch{}
   if(tool==='manual-line')preview(manualFirst||p);
  };
  canvas.onpointermove=e=>{
   if(tool!=='manual-line')return;
   const p=local(e);if(!p)return;
   if(gesture&&gesture.id===e.pointerId)preview(manualFirst||gesture.p,p);
   else if(manualFirst)preview(manualFirst,p);
  };
  canvas.onpointerup=e=>{
   if(!gesture||gesture.id!==e.pointerId)return;
   const g=gesture;gesture=null;
   const p=local(e);if(!p){status();preview(manualFirst);return}
   if(tool==='manual-erase'){if(g.target)commit(()=>state.manual.splice(Number(g.target.dataset.manual),1));return}
   if(tool==='manual-note'){const text=el('text').value.trim();if(!text){toast('Wpisz oznaczenie');return}if(state.manual.length>=2000){toast('Osiągnięto limit ręcznych elementów');return}commit(()=>state.manual.push({type:'note',a:p,color:el('manual-color').value,text}));return}
   const dragged=Math.hypot(e.clientX-g.x,e.clientY-g.y)>=5;
   if(manualFirst){addSegment(manualFirst,p);return}
   if(dragged){addSegment(g.p,p);return}
   manualFirst=g.p;status();preview(manualFirst);
  };
  const cancel=e=>{if(gesture&&gesture.id===e.pointerId){gesture=null;status();preview(manualFirst)}};
  canvas.onpointercancel=cancel;canvas.onlostpointercapture=cancel;
 }
 function zoomLayout(){
  const c=el('canvas'),svg=c.querySelector('svg'),v=svg.viewBox.baseVal;
  const mobile=window.matchMedia('(max-width:600px)').matches;
  const fit=Math.min(Math.max(1,c.clientWidth-2),(mobile?325:440)*v.width/v.height);
  svg.style.setProperty('--zoom-width',Math.round(fit*zoomLevel/100)+'px');
  c.classList.toggle('drawing-zoom',zoomLevel>100);
  el('scale').value=String(zoomLevel);el('percent').textContent=zoomLevel+'%';
  el('minus').disabled=zoomLevel<=100;el('plus').disabled=zoomLevel>=600;
  el('zoom').textContent=zoomLevel>100?'Dopasuj do ekranu':'Powiększ rysunek';
  el('zoom').setAttribute('aria-pressed',String(zoomLevel>100));
 }
 function setZoom(value,anchor=null,focusSlots=false){
  const c=el('canvas'),svg=c.querySelector('svg'),v=svg.viewBox.baseVal;
  const old=svg.getBoundingClientRect(),cr=c.getBoundingClientRect();
  const a=anchor||{x:cr.left+c.clientWidth/2,y:cr.top+c.clientHeight/2};
  const clamp=x=>Math.max(0,Math.min(1,x));
  let fx=clamp((a.x-old.left)/Math.max(1,old.width)),fy=clamp((a.y-old.top)/Math.max(1,old.height));
  if(focusSlots){fx=.5;fy=view==='round'?.5:clamp(Number(svg.dataset.baseY)/v.height)}
  zoomLevel=Math.max(100,Math.min(600,Math.round(value/25)*25));
  zoomLayout();
  if(zoomLevel===100){c.scrollLeft=c.scrollTop=0;return}
  const next=svg.getBoundingClientRect(),bounds=c.getBoundingClientRect();
  const target=anchor&&!focusSlots?a:{x:bounds.left+c.clientWidth/2,y:bounds.top+c.clientHeight/2};
  c.scrollLeft+=next.left+fx*next.width-target.x;
  c.scrollTop+=next.top+fy*next.height-target.y;
 }
 function togglePan(on){
  panEnabled=on;el('canvas').classList.toggle('pan-active',on);
  el('pan').classList.toggle('primary',on);el('pan').setAttribute('aria-pressed',String(on));
  el('pan').textContent=on?'✓ Przesuwanie aktywne':'✥ Przesuń widok';
  attachManual();
 }
 const drawingCanvas=el('canvas');let panGesture=null;
 drawingCanvas.addEventListener('pointerdown',e=>{
  if(!panEnabled||e.button!==0||panGesture)return;
  e.preventDefault();e.stopImmediatePropagation();
  panGesture={id:e.pointerId,x:e.clientX,y:e.clientY,left:drawingCanvas.scrollLeft,top:drawingCanvas.scrollTop};
  try{drawingCanvas.setPointerCapture(e.pointerId)}catch{}
 },true);
 drawingCanvas.addEventListener('pointermove',e=>{
  if(!panGesture||e.pointerId!==panGesture.id)return;e.preventDefault();e.stopImmediatePropagation();
  drawingCanvas.scrollLeft=panGesture.left+panGesture.x-e.clientX;
  drawingCanvas.scrollTop=panGesture.top+panGesture.y-e.clientY;
 },true);
 const finishPan=e=>{if(panGesture&&e.pointerId===panGesture.id){panGesture=null;e.stopImmediatePropagation()}};
 drawingCanvas.addEventListener('pointerup',finishPan,true);drawingCanvas.addEventListener('pointercancel',finishPan,true);drawingCanvas.addEventListener('lostpointercapture',finishPan,true);
 drawingCanvas.addEventListener('click',e=>{if(panEnabled){e.preventDefault();e.stopImmediatePropagation()}},true);
 drawingCanvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(zoomLevel+(e.deltaY<0?25:-25),{x:e.clientX,y:e.clientY})}},{passive:false});
 el('minus').onclick=()=>setZoom(zoomLevel-25);el('plus').onclick=()=>setZoom(zoomLevel+25);
 el('scale').oninput=()=>setZoom(Number(el('scale').value));el('reset-zoom').onclick=()=>setZoom(100);
 el('focus').onclick=()=>setZoom(Math.max(350,zoomLevel),null,true);
 el('pan').onclick=()=>togglePan(!panEnabled);
 function paint(){el('height').value=String(state.workHeight);el('n').value=state.slots;el('connection').value=state.connection;const scrollX=el('canvas').scrollLeft,scrollY=el('canvas').scrollTop;el('canvas').innerHTML=drawingSVG(state,view,true);const fit=el('canvas').querySelector('svg'),vb=fit.viewBox.baseVal;fit.style.setProperty('--fit-width',Math.round(440*vb.width/vb.height)+'px');fit.style.setProperty('--fit-mobile',Math.round(325*vb.width/vb.height)+'px');zoomLayout();el('canvas').scrollLeft=scrollX;el('canvas').scrollTop=scrollY;if(!el('tool').value.startsWith('manual-'))el('canvas').querySelectorAll('[data-slot]').forEach(x=>x.onclick=()=>pick(+x.dataset.slot));el('slots').innerHTML=Array.from({length:state.slots},(_,i)=>'<button type="button" data-i="'+(i+1)+'" class="'+(first===i+1?'primary':'')+'">'+(i+1)+'</button>').join('');el('slots').querySelectorAll('button').forEach(x=>x.onclick=()=>pick(+x.dataset.i));el('status').textContent=first===null?'Wybierz pierwszy żłobek.':'Wybrano '+first+' — wybierz drugi żłobek.';el('terminal').innerHTML=terminalSVG(state,true);el('terminal').querySelectorAll('[data-terminal]').forEach(x=>x.onclick=()=>terminalPick(+x.dataset.terminal));el('terminal-status').textContent=terminalFirst===null?'Wybierz pierwszy punkt.':'Wybrano punkt '+(terminalFirst+1)+'.';if(selected>=state.marks.length)selected=-1;el('elements').innerHTML='<option value=>Wybierz element…</option>'+state.marks.map((m,i)=>'<option value="'+i+'">'+esc((i+1)+'. '+(m.text||m.a+' → '+m.b)+' / '+m.phase)+'</option>').join('');el('elements').value=selected<0?'':String(selected);highlightSelection();el('undo').disabled=!undo.length;el('redo').disabled=!redo.length;attachDrag();attachManual();if(el('tool').value==='recolor')el('status').textContent='Wybierz kolor i kliknij linię. Przy skrzyżowaniu wybierz dokładny element z listy poniżej.';if(['move','duplicate'].includes(el('tool').value))el('status').textContent='Chwyć kolorową linię i przeciągnij. Puść, aby zatwierdzić.'}
 el('elements').onchange=()=>{selected=el('elements').value===''?-1:+el('elements').value;highlightSelection()};el('color-selected').onclick=()=>colorSelected(selected,el('phase').value);el('n').onchange=()=>{let n=+el('n').value;if(!Number.isInteger(n)||n<2||n>144){paint();return}if(state.marks.some(m=>m.a>n||m.b>n)&&!confirm('Zmniejszenie liczby żłobków usunie elementy poza zakresem. Kontynuować?')){paint();return}commit(()=>{state.slots=n;state.marks=state.marks.filter(m=>m.a<=n&&(!m.b||m.b<=n))})};
 el('zoom').onclick=()=>setZoom(zoomLevel>100?100:200);el('round').onclick=()=>{manualFirst=null;view='round';paint()};el('flat').onclick=()=>{manualFirst=null;view='flat';paint()};el('tool').onchange=()=>{togglePan(false);first=manualFirst=null;if(el('tool').value.startsWith('manual-'))view='flat';paint()};el('manual-start').onclick=()=>{if(panEnabled){togglePan(false);if(el('tool').value==='manual-line')return}el('tool').value='manual-line';el('tool').onchange()};el('manual-cancel').onclick=()=>{manualFirst=null;paint()};el('height').onchange=()=>{const newHeight=+el('height').value;const temp=document.createElement('div');temp.innerHTML=drawingSVG({...state,workHeight:newHeight},'flat');const svg=temp.querySelector('svg'),limit=svg.viewBox.baseVal.height-(+svg.dataset.baseY);if(state.manual.some(m=>m.a.y>limit||m.b?.y>limit)){toast('Nie można zmniejszyć pola: ręczne elementy znalazłyby się poza rysunkiem.');paint();return}commit(()=>state.workHeight=newHeight)};el('undo').onclick=()=>{if(undo.length){redo.push(JSON.stringify(state));state=JSON.parse(undo.pop());first=terminalFirst=manualFirst=null;paint()}};el('redo').onclick=()=>{if(redo.length){undo.push(JSON.stringify(state));state=JSON.parse(redo.pop());first=terminalFirst=manualFirst=null;paint()}};el('clear').onclick=()=>{if(confirm('Wyczyścić rysunek?'))commit(()=>{state.marks=[];state.manual=[]})};el('remove').onclick=()=>{if(el('elements').value!=='')commit(()=>state.marks.splice(+el('elements').value,1))};el('copy').onclick=()=>{if(el('elements').value!=='')commit(()=>state.marks.push({...state.marks[+el('elements').value]}))};el('connection').onchange=()=>{let v=el('connection').value;commit(()=>state.connection=v)};el('terminal-clear').onclick=()=>commit(()=>state.terminal=[]);
 el('png').onclick=()=>{let svg=el('canvas').querySelector('svg'),v=svg.viewBox.baseVal,img=new Image(),url=URL.createObjectURL(new Blob([drawingSVG(state,view,false)],{type:'image/svg+xml'}));img.onload=()=>{let c=document.createElement('canvas');c.width=v.width*2;c.height=v.height*2;c.getContext('2d').drawImage(img,0,0,c.width,c.height);let a=document.createElement('a');a.download='schemat.png';a.href=c.toDataURL();a.click();URL.revokeObjectURL(url)};img.onerror=()=>{URL.revokeObjectURL(url);toast('Nie udało się utworzyć PNG')};img.src=url};
 paint();return {get:()=>JSON.parse(JSON.stringify(state)),setSlots:n=>{if(Number.isInteger(n)&&n>=2&&n<=144&&!state.marks.length&&!state.manual.length)commit(()=>state.slots=n)}};
}
