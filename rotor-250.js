function rotorPdfBytes(jpeg,w,h){
 const pages=Array.isArray(jpeg)?jpeg:[jpeg]
 const enc=new TextEncoder(),blocks=[],offsets=[0];let size=0
 function put(data){const bytes=typeof data==='string'?enc.encode(data):data;blocks.push(bytes);size+=bytes.length}
 function obj(n,s){offsets[n]=size;put(n+' 0 obj\n'+s+'\nendobj\n')}
 put('%PDF-1.4\n')
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>')
 obj(2,'<< /Type /Pages /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] /Count '+pages.length+' >>')
 pages.forEach((jpeg,i)=>{
 const id=3+i*3
 obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /R '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>')
 offsets[id+1]=size;put((id+1)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n')
 put(jpeg);put('\nendstream\nendobj\n')
 const stream='q\n841.89 0 0 595.28 0 0 cm\n/R Do\nQ\n'
 obj(id+2,'<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream')
 })
 const pos=size
 put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n')
 return new Blob(blocks,{type:'application/pdf'})
}
function rotorCardTable(rows){
 if(!Array.isArray(rows)||!rows.length)return ''
 return '<table class="spec-table"><thead><tr><th>Lp.</th><th>Element</th><th>Dł. (mm)</th><th>Szer. / wym. (mm)</th></tr></thead><tbody>'+rows.filter(Array.isArray).map(row=>'<tr style="break-inside:avoid">'+row.slice(0,4).map(s=>'<td>'+esc(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function rotorImage(data){
 if(!data||typeof data.src!=='string'||!/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/.test(data.src))return ''
 return '<div style="background:white;color:#16344b;padding:10px;break-inside:avoid"><strong>'+esc(data.name)+'</strong><img alt="Rysunek wirnika" style="display:block;width:100%;height:auto;max-height:160mm;object-fit:contain" src="'+data.src+'"><small>Wymiary w mm · bez skali</small></div>'+rotorCardTable(data.rows)
}
function rotorView(showFolder=false){
const root=document.createElement('section');root.id='shaft';main.append(root)
const q=id=>root.querySelector('#sh'+id),key='shaft231.'+(guestMode?'guest':profile.id)
const tools={line:'Linia',pen:'Ołówek',rect:'Prostokąt',circle:'Okrąg',part:'＋ Element',dim:'Wymiar',text:'Opis',move:'Zaznacz / przesuń',pan:'Przesuń kartkę'}
const parts={shaft:['Czop',30,18],body:['Korpus',60,40],cone:['Stożek',20,24],step:['Stopień',30,24],slot:['Rowek wpustowy',30,6],ring:['Pierścień',6,28],cut:['Przekrój z rowkiem',24,24],axis:['Linia osiowa',80,1]}
const btn=(id,t)=>'<button type="button" id="sh'+id+'">'+t+'</button>'
root.innerHTML=`<style>
#shaft{padding:12px;min-width:0}#shaft h1{font-size:21px;margin:0 0 10px}#shaft .bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}#shaft button{padding:9px;font-size:14px;min-height:40px}#shaft button[aria-pressed=true],#shaft .save{background:#087873;color:white}#shaft button:disabled{opacity:.42}#shaft label{display:flex;gap:4px;font-size:13px;margin:0;flex:1;min-width:84px}#shaft label.check{flex-direction:row;align-items:center;min-width:96px}#shaft input,#shaft select{width:100%;min-width:0;font-size:16px;padding:8px}#shaft input[type=checkbox]{width:17px;height:17px;accent-color:#087873}#shaft [hidden]{display:none!important}#shaft .tray{background:var(--bg);padding:10px;border-radius:12px}#shboard{width:100%;height:clamp(265px,47vh,600px);display:block;touch-action:none;user-select:none;background:white;border:1px solid #99b5c3;border-radius:10px}#shhint{font-size:14px;margin:8px 0;color:var(--accent);font-weight:600}#shaft small{color:var(--muted)}#shaft:fullscreen{overflow:auto;background:var(--card);width:100%}#shaft .lib{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:5px}#shaft .lib svg{display:block;width:100%;height:34px}
#shtable{overflow:auto}#shtable table{border-collapse:collapse;width:100%;font-size:13px}#shtable th,#shtable td{padding:5px 3px;text-align:center;border-bottom:1px solid var(--line);overflow-wrap:anywhere}#shtable th{background:#15364b;color:white}#shtable button{color:var(--accent);border:0;background:transparent;padding:2px;font-size:13px}#shtable .picked{background:var(--bg)}#shtable input[type=checkbox]{width:21px;height:21px}
#shtable .mm{display:flex;align-items:center;justify-content:center;gap:2px;margin:2px auto}#shtable .mm input{width:clamp(54px,15vw,94px);padding:9px 2px;text-align:center;border:1px solid #78a7b0;border-radius:6px;font-size:16px}#shtable .mm input:focus{outline:2px solid #078681}#shtable .mm input[aria-invalid=true]{border:2px solid #de5423}#shcellInfo{font-size:14px;color:var(--accent);margin:5px 0}#shtable td:nth-child(2){min-width:60px}#shtable button{overflow-wrap:anywhere;max-width:100%}
#shaft{scroll-margin-top:74px}#shfolder{margin-left:auto}#shcount{font-size:14px;color:var(--muted)}
#shmodel{width:100%;height:clamp(265px,47vh,600px);border-radius:12px;touch-action:none;display:block}#shlength{color:var(--accent);font-weight:700;font-size:16px}#shaft .syncnote{font-size:13px;overflow-wrap:anywhere;flex:1;min-width:120px}#shaft #shswitch{background:#123b55;color:white}#shaft .probar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}#shaft .probar .check{min-width:135px}#shaft .probar strong{flex:1;min-width:170px}#shaft .offscreen{position:absolute!important;left:-200vw;visibility:hidden;width:90vw!important;pointer-events:none}
</style><div id="sharchive" hidden><div class="bar"><h1>📁 Moje rysunki</h1>${btn('return','Wróć do kreatora')}</div>
<p>Rysunki wirników. ${guestMode?'Goście tego urządzenia korzystają ze wspólnego folderu.':''}</p>
<div class="bar"><label style="min-width:180px">Szukaj po nazwie<input id="shfind" type="search" placeholder="Np. SG 180 lub wał" autocomplete="off"></label><label style="min-width:145px">Sortowanie<select id="shorder"><option value="recent">Ostatnio zapisane</option><option value="alpha">Nazwa A–Z</option></select></label></div>
<div class="bar"><span class="syncnote" role="status" id="shcloud"></span>${btn('sync','Synchronizuj')}</div><p id="shcount"  role="status"></p><div id="shresults"></div></div>
<div id="shworkspace"><div class="bar"><h1>Wirniki PRO</h1>${btn('folder','📁 Moje rysunki')}</div><div class="probar"><strong id="shlength"></strong>${btn('switch','Obróć w 3D')}</div>
<div class="bar">${btn('bear','Łożyska')+btn('slice','Przekroje A–A / B–B')+btn('detail','Detale wału')+btn('templates','Wzory')}</div>
<div class="tray" id="shworkshop" hidden>
<label id="shhostLabel">Wybierz część wału<select id="shhost"></select></label>
<div id="shbearPanel" hidden>
<div class="bar"><label>Oznaczenie<input type="search" id="shcode" inputmode="search" placeholder="np. 6205"></label><label>Łożysko<select id="shbearing"></select></label></div>
<p id="shspec"></p>
<div class="bar"><label>Od lewej krawędzi (mm)<input id="shoffset" inputmode="decimal" value="0"></label>${btn('mount','Wstaw na wał')}</div>
<div id="shmounted"></div>
<small>54 rozmiary · d × D × B [mm] · <a href="https://www.nsk.com/content/dam/nsk/am/en_us/documents/bearings-americas/Industrial-Motor-Bearings.pdf" rel="noopener" target="_blank">Katalog NSK</a>. Kontrola wymiarów nominalnych. Sprawdź pasowanie oddzielnie.</small></div>
<div id="shslicePanel" hidden><div class="bar"><label>Przekrój<select id="shletter"><option>A</option><option>B</option></select></label><label>Od lewej (mm)<input id="shplane" inputmode="decimal" placeholder="Auto"></label></div>
<small>Puste pole ustawia przekrój w środku rowka lub części. Wpisz położenie, aby wskazać inną płaszczyznę.</small>
<div class="bar">${btn('section','Utwórz przekrój')+btn('removeSection','Usuń wybrany')+btn('both','Wyznacz oba')}</div></div>
<div id="shdetailPanel" hidden><div class="bar"><label>Otwór osiowy Ø<input id="shbore" inputmode="decimal"></label><label>Faza 45° (mm)<input id="shbevel" inputmode="decimal"></label></div><div class="bar"><label>Strona fazy<select id="shside"><option value="R">Prawa</option><option value="L">Lewa</option><option value="LR">Obie</option></select></label><label>Oznaczenie gwintu<select id="shthread"></select></label></div><div class="bar">${btn('applyDetail','Zastosuj detale')}</div>
<small>Otwór przechodzi przez wybraną część. Gwint jest oznaczeniem umownym na całej części. Wpisz 0, by wyłączyć otwór lub fazę.</small>
<div id="shdepths"></div></div>
<div id="shtemplatesPanel" hidden><small>Wybierz wzór startowy. Wszystkie wymiary można później edytować.</small><div class="bar">${btn('sample1','Wał z łożyskami')+btn('sample2','Wał stopniowany')+btn('sample3','Wirnik ze stożkiem')}</div></div>
<p id="shfeedback" role="status"></p></div>
<div id="shflatTools"><div class="probar"><label class="check"><input type="checkbox" id="shjoin" checked>Łącz końce</label><label class="check"><input type="checkbox" id="shauto" checked>Auto wymiary</label>${btn('pack','Połącz bryły')}</div>
<div class="bar">${Object.entries(tools).map(([k,t])=>btn(k,t)).join('')}</div>
<div class="tray" id="shlib" hidden><div class="lib"></div></div>
<div id="shparams" class="tray" hidden></div>
<div class="bar"><label class="check"><input id="shgrid" type="checkbox" checked>Siatka 1 mm</label><label class="check"><input id="shsnap" type="checkbox" checked>Przyciągaj</label><label class="check"><input id="shortho" type="checkbox">Pion / poziom</label></div>
<div class="bar">${btn('undo','↶ Cofnij')+btn('redo','↷')+btn('minus','−')+btn('plus','＋')+btn('fit','Dopasuj')+btn('full','Pełny ekran')}</div>
<p id="shhint" role="status"></p></div><div id="shthreeTools" hidden><div class="bar">${btn('smaller','−')+btn('larger','＋')+btn('reset3','Resetuj widok')+btn('back3','↶ Cofnij')+btn('forward3','↷ Ponów')}</div><small>Obracaj palcem. Widok poglądowy. Rowki, gwinty i łożyska są uproszczone. Prostokąt jest traktowany jak walec.</small><canvas id="shmodel" aria-label="Obrotowy model wirnika"></canvas></div><svg id="shboard"  xmlns="http://www.w3.org/2000/svg"></svg><h3>Wymiary · mm</h3><p id="shcellInfo" role="status">Dotknij liczby, aby zmienić rozmiar w mm.</p><div id="shtable"></div><div id="shfeatures"></div><small>Dotknij nazwy, aby zaznaczyć element. Ø oznacza średnicę. Dla stożka i stopnia przełącznik dotyczy prawej strony.</small>
<div class="bar">${btn('cancel','Anuluj punkt')+btn('copy','Powiel')+btn('del','Usuń wybrany')+btn('clear','Nowy rysunek')}</div>
<small>Wymiary w mm. Zmiana rozmiaru aktualizuje wymiary rozpięte między krawędziami. Po przesunięciu sprawdź pomiary.</small>
<div class="bar"><label>Nazwa projektu<input id="shname" maxlength="60" placeholder="Mój wirnik"></label>${btn('save','Zapisz')}</div>
<div class="bar"><select aria-label="Projekty" id="shlist"></select>${btn('browse','📁 Szukaj')+btn('load','Otwórz')+btn('drop','Usuń zapis')+btn('export','Pobierz SVG')}</div>
<div class="bar">${btn('pdf','Zapisz PDF')+btn('print','Drukuj')}</div>
${guestMode?'<small>Zaloguj się, aby dołączyć rysunek do karty.</small>':'<div class="tray"><label>Karta przezwojenia<select id="shtarget"></select></label><div class="bar">'+btn('attach','Dodaj do karty przezwojenia')+'</div><small>W karcie zapiszesz kopię rysunku. W folderze pozostanie edytowalny projekt.</small></div>'}
<div class="bar"><span class="syncnote" role="status" id="shcloud2"></span>${btn('sync2','Synchronizuj')}</div><small> ${guestMode?'Goście urządzenia współdzielą projekty.':''} Eksport SVG zawiera rysunek bez siatki.</small></div>`
let items=[],undo=[],redo=[],mode='line',kind='shaft',sel=-1,pts=[],drag=null,ghost=null,cx=0,cy=0,width=150,projects=[]
const board=q('board'),round=n=>Math.round(n*1000)/1000,fmt=n=>String(round(n)).replace('.',','),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const clone=x=>JSON.parse(JSON.stringify(x))
const catalog={"6000":[10,26,8],"6001":[12,28,8],"6002":[15,32,9],"6003":[17,35,10],"6004":[20,42,12],"6005":[25,47,12],"6006":[30,55,13],"6007":[35,62,14],"6008":[40,68,15],"6009":[45,75,16],"6010":[50,80,16],"6011":[55,90,18],"6012":[60,95,18],"6013":[65,100,18],"6014":[70,110,20],"6015":[75,115,20],"6016":[80,125,22],"6017":[85,130,22],"6018":[90,140,24],"6019":[95,145,24],"6020":[100,150,24],"6200":[10,30,9],"6201":[12,32,10],"6202":[15,35,11],"6203":[17,40,12],"6204":[20,47,14],"6205":[25,52,15],"6206":[30,62,16],"6207":[35,72,17],"6208":[40,80,18],"6209":[45,85,19],"6210":[50,90,20],"6211":[55,100,21],"6212":[60,110,22],"6213":[65,120,23],"6214":[70,125,24],"6215":[75,130,25],"6216":[80,140,26],"6217":[85,150,28],"6300":[10,35,11],"6301":[12,37,12],"6302":[15,42,13],"6303":[17,47,14],"6304":[20,52,15],"6305":[25,62,17],"6306":[30,72,19],"6307":[35,80,21],"6308":[40,90,23],"6309":[45,100,25],"6310":[50,110,27],"6311":[55,120,29],"6312":[60,130,31],"6313":[65,140,33],"6314":[70,150,35]}
function samples(n){
 const cyl=(x,w,h,k='shaft')=>({k,a:[x,0],w,h})
 const a=cyl(-86,36,25),b=cyl(-50,90,64,'body'),d=cyl(40,54,25),slot=cyl(61,26,6,'slot')
 slot.depth=3.5
 if(n===1){
 a.br=[{code:'6205',off:17}];d.br=[{code:'6205',off:2}]
 a.planes={B:'auto'};d.planes={A:'auto'};d.chamfer=2;d.side='R'
 return [a,b,d,slot]
 }
 if(n===2)return [cyl(-80,35,20),cyl(-45,40,30),cyl(-5,25,40),cyl(20,60,25),{...cyl(30,34,6,'slot'),depth:3.5}]
 return [a,b,{...cyl(40,24,36,'cone'),d:25},cyl(64,34,25)]
}
function journal(t){return ['shaft','body','rect','ring'].includes(t?.k)?box(t):null}
function grooves(t,data){
 const b=journal(t);if(!b)return []
 return data.filter(v=>v.k==='slot'&&v.a[0]>=b.x-.001&&v.a[0]+v.w<=b.x+b.w+.001&&Math.abs(v.a[1]-b.y)+v.h/2<=b.h/2+.001)
}
function sectionOffset(t,v,data){
 const g=grooves(t,data)[0],b=journal(t)
 return v==='auto'?(g?g.a[0]-b.x+g.w/2:b.w/2):v
}
function compatible(t,w,h){
 for(const a of t.br||[]){
 const [d,D,B]=catalog[a.code]
 if(!near(d,h)||a.off+B>w+.001)throw Error('Zdejmij łożysko przed zmianą średnicy lub skróceniem tego czopa.')
 }
 for(const v of Object.values(t.planes||{}))if(v!=='auto'&&v>w)throw Error('Przesuń przekrój przed skróceniem części.')
 const f=t.chamfer||0
 if(f*(t.side==='LR'?2:1)>=w||f*2+(t.bore||0)>=h)throw Error('Otwór lub faza nie mieści się w części.')
 if(t.br?.some(a=>a.off<(t.side?.includes('L')?f:0)||a.off+catalog[a.code][2]>w-(t.side?.includes('R')?f:0)))throw Error('Łożysko nachodzi na fazę.')
 if(t.thread&&!near(t.thread,h))throw Error('Wyłącz gwint przed zmianą średnicy.')
}
let workshop=''
const host=()=>items[Number(q('host').value)]
const say=msg=>q('feedback').textContent=msg
function decimal(id){
 const raw=q(id).value.trim().replace(',','.')
 if(!/^\d+(\.\d{1,3})?$/.test(raw))throw Error('Wpisz wartość w mm, do trzech miejsc po przecinku.')
 return Number(raw)
}
function bearingSpec(){
 const a=catalog[q('bearing').value]
 q('spec').textContent=a?'Otwór Ø'+a[0]+' · zewn. Ø'+a[1]+' · szer. '+a[2]+' mm':'Brak oznaczenia w katalogu'
}
function searchBearing(){
 const term=q('code').value.trim().match(/\d{1,4}/)?.[0]||''
 const b=journal(host())
 const codes=Object.keys(catalog).filter(k=>k.includes(term)).sort((a,c)=>Number(catalog[c][0]===b?.h)-Number(catalog[a][0]===b?.h))
 q('bearing').innerHTML=codes.map(c=>'<option value="'+c+'">'+c+' · Ø'+catalog[c][0]+'</option>').join('')
 bearingSpec()
}
function targetInfo(){
 const t=host(),b=journal(t)
 q('mounted').innerHTML=(t?.br||[]).map((v,j)=>'<button type="button" data-unmount="'+j+'">Zdejmij '+esc(v.code)+' · '+fmt(v.off)+' mm</button>').join('')
 q('bore').value=fmt(t?.bore||0);q('bevel').value=fmt(t?.chamfer||0);q('side').value=t?.side||'R'
 q('thread').innerHTML='<option value="0">Bez gwintu</option>'+[4,5,6,8,10,12,14,16,18,20,22,24,27,30,33,36,39,42,45,48,52,56,60,64].map(v=>'<option value="'+v+'" '+(v===t?.thread?'selected':'')+'>M'+v+'</option>').join('')
 q('depths').innerHTML=grooves(t,items).map(v=>'<div class="bar"><label>Głębokość rowka nr '+(items.indexOf(v)+1)+' (mm)<input id="shdepth'+items.indexOf(v)+'" inputmode="decimal" value="'+(v.depth?fmt(v.depth):'')+'" placeholder="Nie podano"></label></div>').join('')
 if(!b&&workshop!=='templates')say('Dodaj czop, korpus, pierścień lub prostokąt.')
 searchBearing()
}
function targets(){
 const old=q('host').value
 const list=items.map((t,i)=>({i,b:journal(t)})).filter(o=>o.b)
 q('host').innerHTML=list.map(({i,b})=>'<option value="'+i+'">'+(i+1)+'. '+(parts[items[i].k]?.[0]||'Prostokąt')+' · '+fmt(b.w)+' × Ø'+fmt(b.h)+'</option>').join('')
 if(list.some(x=>String(x.i)===old))q('host').value=old
 targetInfo()
}
for(const id of ['bear','slice','detail','templates'])q(id).onclick=()=>{
 workshop=workshop===id?'':id;q('workshop').hidden=!workshop
 for(const name of ['bear','slice','detail','templates'])q(name+'Panel').hidden=workshop!==name
 q('hostLabel').hidden=id==='templates';say('')
 if(workshop){targets();if(journal(items[sel])){q('host').value=String(sel);targetInfo()}}
}
q('host').onchange=()=>{say('');targetInfo()}
q('code').oninput=searchBearing;q('bearing').onchange=bearingSpec
function updatePart(fn){
 const before=clone(items)
 try{
 if(!journal(host()))throw Error('Wybierz część wału.')
 fn(host(),journal(host()))
 checkpoint(before);choose('move',Number(q('host').value));q('fit').click();targetInfo();say('Zaktualizowano rysunek.')
 }catch(err){items=before;say(err.message)}
}
q('mount').onclick=()=>updatePart((t,b)=>{
 const code=q('bearing').value,off=decimal('offset')
 if(!catalog[code])throw Error('Wybierz łożysko.')
 const [d,D,B]=catalog[code]
 if(!near(d,b.h))throw Error('Otwór Ø'+d+' mm nie odpowiada średnicy Ø'+fmt(b.h)+' mm.')
 if(off+B>b.w+.001)throw Error('Za mało miejsca. Potrzeba '+B+' mm szerokości.')
 if((t.br||[]).some(a=>off<a.off+catalog[a.code][2]&&off+B>a.off))throw Error('Łożyska nachodzą na siebie.')
 if(grooves(t,items).some(g=>b.x+off<g.a[0]+g.w&&b.x+off+B>g.a[0]))throw Error('W tym miejscu jest rowek. Zmień odległość od krawędzi.')
 ;(t.br??=[]).push({code,off});compatible(t,b.w,b.h)
})
q('mounted').onclick=e=>{if(e.target.dataset.unmount!==undefined)updatePart(t=>t.br.splice(Number(e.target.dataset.unmount),1))}
q('applyDetail').onclick=()=>updatePart((t,b)=>{
 t.bore=decimal('bore');t.chamfer=decimal('bevel');t.side=q('side').value;t.thread=Number(q('thread').value)
 if(t.thread&&!near(t.thread,b.h))throw Error('Oznaczenie M musi odpowiadać średnicy części.')
 compatible(t,b.w,b.h)
 for(const v of grooves(t,items)){
 const id='depth'+items.indexOf(v)
 if(!q(id).value){delete v.depth;continue}
 const d=decimal(id),r=b.h/2
 if(d<=r-Math.sqrt(Math.max(0,r*r-(v.h/2+Math.abs(v.a[1]-b.y))**2))||d>=r-t.bore/2)throw Error('Głębokość rowka nie pasuje do przekroju.')
 v.depth=d
 }
})
function removePlane(k){for(const v of items)if(v.planes)delete v.planes[k]}
q('section').onclick=()=>updatePart((t,b)=>{
 const k=q('letter').value,value=q('plane').value.trim()?decimal('plane'):'auto'
 if(value!=='auto'&&value>b.w)throw Error('Położenie przekracza długość części.')
 removePlane(k);(t.planes??={})[k]=value
})
q('removeSection').onclick=()=>updatePart(()=>removePlane(q('letter').value))
q('both').onclick=()=>updatePart(()=>{
 const list=solids(items).filter(({t})=>journal(t))
 removePlane('A');removePlane('B')
 const a=list.find(v=>grooves(v.t,items).length)||list[0],b=list.find(v=>v!==a)||a
 a.t.planes={A:'auto'};if(b!==a)b.t.planes={B:'auto'};else a.t.planes.B=a.b.w*(sectionOffset(a.t,'auto',items)<a.b.w/2 ? .75 : .25)
})
for(const n of [1,2,3])q('sample'+n).onclick=()=>{
 if(items.length&&!confirm('Wczytać wzór zamiast bieżącego rysunku?'))return
 checkpoint();items=samples(n);q('name').value='';choose('line');q('fit').click();say('Wczytano wzór.')
}
function accessories(data){
 const e=ext(data)
 if(!e)return ''
 let result='',maxY=e.bottom,minY=e.top,planes=[]
 const text=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="#133953" stroke="none" font-family="sans-serif" font-size="4">'+esc(t)+'</text>'
 for(const {t,b} of e.rows){
 if(!journal(t))continue
 const {x,y,w,h}=b
 for(const a of t.br||[]){
 const [d,D,B]=catalog[a.code],X=x+a.off,r=(D-d)/2
 maxY=Math.max(maxY,y+D/2);minY=Math.min(minY,y-D/2)
 for(const Y of [y-D/2,y+d/2]){
 result+='<rect x="'+X+'" y="'+Y+'" width="'+B+'" height="'+r+'" fill="#e1eef2"/><path d="M'+X+' '+(Y+r*.2)+'h'+B+'m0 '+r*.6+'h-'+B+'"/><circle cx="'+(X+B/2)+'" cy="'+(Y+r/2)+'" r="'+Math.min(B*.34,r*.3)+'" fill="white"/>'
 }
 result+=text(X+B/2,y+D/2+5,a.code)
 }
 if(t.bore)result+='<path d="M'+x+' '+(y-t.bore/2)+'h'+w+'m0 '+t.bore+'h-'+w+'" stroke-dasharray="2 1"/>'
 if(t.thread)result+=text(x+w/2,y-1,'M'+t.thread)
 for(const [letter,off] of Object.entries(t.planes||{}))planes.push({letter,t,b,X:x+sectionOffset(t,off,data)})
 }
 let cursor=e.l, level=maxY+38+8*data.filter(t=>t.k==="slot").length+Math.max(0,...planes.map(({b,t})=>Math.max(b.h,...(t.br||[]).map(a=>catalog[a.code][1]))))/2
 for(const {letter,t,b,X} of planes.sort((a,b)=>a.letter.localeCompare(b.letter))){
 const R=b.h/2,Y=level
 const outer=Math.max(R,...(t.br||[]).map(a=>catalog[a.code][1]/2)),C=cursor+Math.max(18,outer)
 cursor+=Math.max(36,2*outer)+22
 result+='<path d="M'+X+' '+(minY-6)+'V'+(maxY+6)+'" stroke-dasharray="5 1 1 1"/>'+text(X+3,minY-2,letter)+text(X+4,maxY+3,letter)+text(C,Y-outer-5,letter+'–'+letter+'   Ø'+fmt(b.h))
 const g=grooves(t,data).find(v=>X>=v.a[0]&&X<=v.a[0]+v.w)
 let label=''
 if(g?.depth){
 const half=g.h/2,dx=Math.max(0,half-Math.min(X-g.a[0],g.a[0]+g.w-X)),hh=Math.sqrt(Math.max(0,half*half-dx*dx)),delta=g.a[1]-b.y
 const y1=delta-hh,y2=delta+hh,x1=Math.sqrt(Math.max(0,R*R-y1*y1)),x2=Math.sqrt(Math.max(0,R*R-y2*y2))
 if(hh>.001&&R-g.depth<Math.min(x1,x2)&&R-g.depth>(t.bore||0)/2){
 result+='<path d="M'+(C+x1)+' '+(Y+y1)+'A'+R+' '+R+' 0 1 0 '+(C+x2)+' '+(Y+y2)+'H'+(C+R-g.depth)+'V'+(Y+y1)+'Z" fill="url(#shaftHatch)"/>'
 label=fmt(hh*2)+' × '+fmt(g.depth)+' mm'
 }else label='Sprawdź rowek'
 }
 if(!label||label==='Sprawdź rowek')result+='<circle cx="'+C+'" cy="'+Y+'" r="'+R+'" fill="url(#shaftHatch)"/>'
 if(t.bore)result+='<circle cx="'+C+'" cy="'+Y+'" r="'+t.bore/2+'" fill="white"/>'
 if(g&&!g.depth)label='Brak głębokości'
 if(label)result+=text(C,Y+R+6,label)
 const br=t.br?.find(a=>X>=b.x+a.off&&X<=b.x+a.off+catalog[a.code][2])
 if(br){const D=catalog[br.code][1];result+='<circle cx="'+C+'" cy="'+Y+'" r="'+D/2+'" stroke-dasharray="2 1"/>'}
 }
 return result?'<g class="measures" stroke="#146379" stroke-width=".48" fill="none" pointer-events="none">'+result+'</g>':''
}
function featureRows(){
 const rows=[]
 items.forEach((t,i)=>{
 const b=journal(t),num=String(i+1)
 if(t.k==='slot'&&t.depth)rows.push([num,'Głębokość rowka','—',fmt(t.depth)])
 if(!b)return
 for(const a of t.br||[]){const [d,D,B]=catalog[a.code];rows.push([num,'Łożysko '+a.code+' · od lewej '+fmt(a.off),fmt(B),'Ø'+d+' / Ø'+D])}
 for(const [k,v] of Object.entries(t.planes||{}))rows.push([num,'Przekrój '+k+'–'+k+' · od lewej',fmt(sectionOffset(t,v,items)),'Ø'+fmt(b.h)])
 if(t.chamfer)rows.push([num,'Faza 45° · '+({L:'lewa',R:'prawa',LR:'obie'})[t.side],fmt(t.chamfer),'—'])
 if(t.bore)rows.push([num,'Otwór osiowy',fmt(b.w),'Ø'+fmt(t.bore)])
 if(t.thread)rows.push([num,'Gwint',fmt(b.w),'M'+t.thread])
 })
 return rows
}

function solid(t){
 if(t?.k==='rect'||['shaft','body','ring'].includes(t?.k))return box(t)
 if(['step','cone'].includes(t?.k))return {x:t.a[0],y:t.a[1],w:t.w,h:Math.max(t.h,t.d)}
}
function solids(data){return data.map((t,i)=>({t,i,b:solid(t)})).filter(s=>s.b).sort((a,b)=>a.b.x-b.b.x)}
function ext(data){
 const rows=solids(data)
 if(!rows.length)return null
 const l=rows[0].b.x,r=Math.max(...rows.map(({b})=>b.x+b.w)),top=Math.min(...rows.map(({b})=>b.y-b.h/2)),bottom=Math.max(...rows.map(({b})=>b.y+b.h/2))
 let gap=false,overlap=false,offset=false,end=l
 for(const {b} of rows){
 if(b.x>end+.001)gap=true
 if(b.x<end-.001)overlap=true
 if(!near(b.y,rows[0].b.y))offset=true
 end=Math.max(end,b.x+b.w)
 }
 return {rows,l,r,top,bottom,gap,overlap,offset,length:round(r-l)}
}
function joinNear(t,skip=-1){
 const b=solid(t)
 if(!b||!q('join').checked)return t
 let best=null,limit=Math.max(.1,Math.min(10,width*24/Math.max(board.clientWidth,1)))
 for(const {b:o,i} of solids(items)){
 if(i===skip)continue
 for(const dx of [o.x+o.w-b.x,o.x-b.x-b.w]){
 const delta=[dx,o.y-b.y],d=Math.hypot(...delta)
 if(d>limit||best&&d>=best.d)continue
 const x=b.x+dx
 if(solids(items).some(({b:v,i:j})=>j!==skip&&Math.abs(v.y-o.y)<(v.h+b.h)/2&&Math.min(x+b.w,v.x+v.w)>Math.max(v.x,x)+.001))continue
 best={delta,d}
 }
 }
 return best?shift(t,best.delta):t
}
function autoLines(data){
 const e=ext(data)
 if(!e||!q('auto').checked)return ''
 const {rows,l,r}=e;let {top,bottom}=e;for(const {t,b} of rows)for(const a of t.br||[]){const R=catalog[a.code][1]/2;top=Math.min(top,b.y-R);bottom=Math.max(bottom,b.y+R+5)}
 const labels=[],sides=[[],[]]
 function dim(a,b,z,axis='h',dia=false,s=''){labels.push(geometry({k:'dim',a,b,z,axis,dia,s}))}
 let next=-Infinity,lane=0
 const leftD=t=>['cone','step'].includes(t.k)?t.h:solid(t).h
 const rightD=t=>['cone','step'].includes(t.k)?t.d:solid(t).h
 rows.forEach(({b,t},i)=>{
 const {x,y,w}=b,h=leftD(t),dh=rightD(t)
 const manual=axis=>data.some(v=>v.k==='dim'&&v.axis===axis&&matchesBox(v,b))
 if(!manual('h')){
 if(x<next)lane++;else lane=0
 dim([x,y-h/2],[x+w,y-dh/2],top-8-lane*7)
 next=x+Math.max(w,fmt(w).length*3+5)
 }
 if(manual('v'))return
 const side=x+w/2<(l+r)/2?0:1
 if(!near(h,dh)){
 const prev=rows[i-1],after=rows[i+1]
 if(!prev||!near(prev.b.x+prev.b.w,x)||!near(rightD(prev.t),h)||!near(leftD(prev.t),h))sides[0].push({x,y,h})
 if(!t.showPhi&&(!after||!near(x+w,after.b.x)||!near(leftD(after.t),dh)))sides[1].push({x:x+w,y,h:dh})
 }else if(!t.showPhi)sides[side].push({x:side?x+w:x,y,h})
 })
 sides.forEach((v,side)=>v.sort((a,b)=>a.h-b.h).forEach(({x,y,h},i)=>dim([x,y-h/2],[x,y+h/2],side?r+8+i*9:l-8-i*9,'v',true)))
 let level=0
 for(const t of data.filter(t=>t.k==='slot')){
 const b=box(t)
 if(data.some(v=>matchesBox(v,b)&&v.axis==='h'))continue
 const y=b.y+b.h/2
 dim([b.x,y],[b.x+b.w,y],bottom+10+level++*8)
 }
 if(rows.length>1)dim([l,rows[0].b.y+rows[0].b.h/2],[r,rows.at(-1).b.y+rows.at(-1).b.h/2],bottom+12+level*8,'h',false,'L = '+fmt(e.length))
 return '<g class="measures" stroke="#226183" fill="none" color="#164966" pointer-events="none">'+labels.join('')+'</g>'
}
function tiny(p){
 const coords=p.items.flatMap(t=>t.k==='pen'?t.p:anchors(t)).filter(a=>a&&a.every(Number.isFinite))
 let l=Infinity,r=-Infinity,u=Infinity,b=-Infinity
 for(const [x,y] of coords){l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);b=Math.max(b,y)}
 if(!coords.length)return ''
 const margin=Math.max(7,(r-l)*.08)
 return '<svg aria-label="Podgląd" style="background:white;border-radius:8px;width:144px;height:85px" viewBox="'+[l-margin,u-margin,r-l+2*margin,b-u+2*margin].join(' ')+'" stroke="#13445d" color="#13445d" fill="none" stroke-width="'+Math.max(.5,(r-l)/160)+'">'+p.items.map(geometry).join('')+'</svg>'
}
function pack(){
 const rows=solids(items)
 if(rows.length<2)return toast('Wstaw przynajmniej dwie bryły.')
 if(!confirm('Ustawić bryły od lewej do prawej na wspólnej osi bez przerw? Sprawdź później niezależne opisy i wymiary.'))return
 checkpoint()
 const before=clone(items),used=new Set()
 let x=rows[0].b.x
 for(const {b,i} of rows){
 const delta=[x-b.x,rows[0].b.y-b.y]
 items[i]=shift(clone(before[i]),delta)
 before.forEach((v,j)=>{
 if(used.has(j))return
 const s=v.k==='slot'&&box(v)
 if(matchesBox(v,b)||s&&s.x>=b.x&&s.x+s.w<=b.x+b.w&&Math.abs(s.y-b.y)+s.h/2<=b.h/2){
 used.add(j);items[j]=shift(clone(v),delta)
 }
 })
 x+=b.w
 }
 choose('move');q('fit').click()
}
q('pack').onclick=pack
q('auto').onchange=()=>{draw();if(items.length)q('fit').click()}
let lastOptions=''
function proStatus(){
 if(workshop&&!drag&&!cellEdit){
 const now=JSON.stringify(items.map(t=>[journal(t),t.br,t.depth,t.bore,t.chamfer,t.thread,t.k]))
 if(now!==lastOptions){lastOptions=now;targets()}
 }
 const e=ext(items)
 q('length').textContent=e?'Długość całkowita  '+fmt(e.length)+' mm'+(e.gap?' · z przerwami':'')+(e.overlap?' · bryły nachodzą na siebie':'')+(e.offset?' · różne osie':''):'Długość całkowita  —'
 if(is3D)paint3D()
}
let is3D=false,yaw=.44,pitch=-.24,roll=0,zoom3=1,spin=null
const model=q('model')
function paint3D(){
 const W=Math.max(280,model.clientWidth),H=Math.max(220,model.clientHeight),ratio=Math.min(2,window.devicePixelRatio||1)
 model.width=Math.round(W*ratio);model.height=Math.round(H*ratio)
 const c=model.getContext('2d')
 c.scale(ratio,ratio)
 const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#112c41');bg.addColorStop(1,'#081822')
 c.fillStyle=bg;c.fillRect(0,0,W,H)
 const e=ext(items)
 c.fillStyle='#cee5ec';c.font='13px sans-serif';c.textAlign='center'
 if(!e){c.fillText('Wstaw korpus, czop lub prostokąt w 2D.',W/2,H/2);return}
 let {l,r,top,bottom}=e;for(const {t,b} of e.rows)for(const br of t.br||[]){const rad=catalog[br.code][1]/2;top=Math.min(top,b.y-rad);bottom=Math.max(bottom,b.y+rad)}
 const cyaw=Math.cos(yaw),syaw=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
 const scale=zoom3*Math.min((W-36)/Math.max(.01,(r-l)*Math.abs(cyaw)+(bottom-top)*Math.abs(syaw)),(H-56)/Math.max(.01,(r-l)*Math.abs(sp*syaw)+(bottom-top)*(1+Math.abs(sp))))
 function rotate(x,y,z){return [x*cyaw-z*syaw,y*cp-(x*syaw+z*cyaw)*sp,y*sp+(x*syaw+z*cyaw)*cp]}
 function vertex(x,y,z){const [u,v,w]=rotate(x-(l+r)/2,y-(top+bottom)/2,z);return [W/2+scale*u,H/2+scale*v,w]}
 function face(points,normal,base,shade=1){
 const [a,b,z]=normal
 if(z<0)return
 const spec=Math.pow(Math.max(0,-.18*a-.46*b+.87*z),22)
 const k=shade*(.45+.53*Math.max(0,-.33*a-.77*b+.54*z))
 const color='rgb('+base.map(v=>Math.min(255,Math.round(v*k+spec*85))).join(',')+')'
 c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 c.fillStyle=c.strokeStyle=color;c.lineWidth=.65;c.fill();c.stroke()
 }
 const parts3=[]
 for(const {t,b,i} of e.rows){
 const {x,y,w,h}=b
 const color=i===sel?[68,211,197]:t.k==='body'?[106,173,191]:[185,204,217]
 function piece(X,W,L,R,base=color,hole=t.bore||0,kind='shaft'){
 if(W>0)parts3.push({x:X,y,w:W,d1:L,d2:R,color:base,hole,kind,t})
 }
 if(t.k==='step'){piece(x,w/2,t.h,t.h);piece(x+w/2,w/2,t.d,t.d);continue}
 if(t.k==='cone'){piece(x,w,t.h,t.d);continue}
 const L=t.side?.includes('L')?t.chamfer:0,R=t.side?.includes('R')?t.chamfer:0
 piece(x,L,h-2*L,h)
 let start=x+L
 for(const a of [...(t.br||[])].sort((a,b)=>a.off-b.off)){
 const [d,D,B]=catalog[a.code],X=x+a.off
 piece(start,X-start,h,h)
 piece(X,B,D,D,[183,198,214],d,'bearing')
 start=X+B
 }
 piece(start,x+w-R-start,h,h)
 piece(x+w-R,R,h,h-2*R)
 }
 if(syaw<0)parts3.reverse()
 for(const {x,y,w,d1,d2,color,hole,kind,t:owner} of parts3){
 const n=96
 const ring=(X,D)=>Array.from({length:n+1},(_,j)=>vertex(X,y+Math.cos(j*2*Math.PI/n)*D/2,Math.sin(j*2*Math.PI/n)*D/2))
 function strip(A,B,slope,base,inner=1){
 const norm=Math.hypot(1,slope)
 for(let j=0;j<n;j++){
 const t=(j+.5)*2*Math.PI/n
 face([A[j],A[j+1],B[j+1],B[j]],rotate(slope/norm,inner*Math.cos(t)/norm,inner*Math.sin(t)/norm),base)
 }
 }
 const a=ring(x,d1),b=ring(x+w,d2),slope=(d1-d2)/(2*w)
 const front=syaw>=0?x+w:x,end=syaw>=0?d2:d1,normal=rotate(syaw>=0?1:-1,0,0)
 const rim=(D,d,base)=>{
 const outer=ring(front,D)
 if(!d)return face(outer,normal,base,.92)
 const inner=ring(front,d)
 for(let j=0;j<n;j++)face([outer[j],outer[j+1],inner[j+1],inner[j]],normal,base,.95)
 }
 if(hole&&kind!=='bearing')strip(ring(x,hole),ring(x+w,hole),0,[56,80,89],-1)
 strip(a,b,slope,color)
 if(kind==='bearing'){
 const gap=end-hole
 rim(end,end-gap*.22,[213,223,236]);rim(end-gap*.22,hole+gap*.23,[60,90,116]);rim(hole+gap*.23,hole,[193,219,235])
 rim(hole,owner.bore||0,[150,172,184])
 for(const f of [.09,.86])strip(ring(x+w*f,end+.03),ring(x+w*(f+.035),end+.03),0,[70,98,118])
 }else{
 if(owner.thread){
 const pitch=Math.max(1,w/50)
 for(let u=x;u<x+w-pitch;u+=pitch)strip(ring(u,d1),ring(u+pitch*.28,d1),0,[85,109,130])
 }
 for(const v of grooves(owner,items)){
 if(v.a[0]<x-.001||v.a[0]+v.w>x+w+.001||d1!==d2)continue
 const radius=d1/2,rr=v.h/2,edge=[],floor=[]
 for(let j=0;j<66;j++){
 const left=j>32,angle=(-.5+(j%33)/32+(left?1:0))*Math.PI
 const X=v.a[0]+(left?rr:v.w-rr)+Math.cos(angle)*rr
 const Y=v.a[1]-y+Math.sin(angle)*rr,Z=Math.sqrt(Math.max(0,radius*radius-Y*Y))
 edge.push(vertex(X,y+Y,Z));floor.push(vertex(X,y+Y,radius-(v.depth||0)))
 }
 const N=rotate(0,0,1)
 if(N[2]>.01){
 face(edge,N,[35,57,69],.54)
 if(v.depth){
 c.save();c.clip()
 face(floor,N,[105,132,147],.79);c.restore()
 }
 }
 }
 rim(end,hole,color)
 }
 }
 c.fillStyle='#b9dade';c.fillText('L = '+fmt(e.length)+' mm',W/2,H-13)
}
q('back3').onclick=()=>q('undo').click()
q('forward3').onclick=()=>q('redo').click()
function switch3D(on){
 is3D=on;model.hidden=!on;board.classList.toggle('offscreen',on);q('threeTools').hidden=!on;q('flatTools').hidden=on
 q('switch').textContent=on?'Wróć do 2D':'Obróć w 3D'
 if(on)paint3D();else {draw();q('fit').click()}
}
q('switch').onclick=()=>switch3D(!is3D)
model.onpointerdown=e=>{model.setPointerCapture(e.pointerId);spin=[e.clientX,e.clientY,yaw,pitch]}
model.onpointermove=e=>{if(!spin)return;yaw=spin[2]+(e.clientX-spin[0])*.012;pitch=Math.max(-1.5,Math.min(1.5,spin[3]+(e.clientY-spin[1])*.012));paint3D()}
model.onpointerup=model.onpointercancel=()=>{spin=null}
q('larger').onclick=()=>{zoom3=Math.min(5,zoom3*1.25);paint3D()}
q('smaller').onclick=()=>{zoom3=Math.max(.25,zoom3/1.25);paint3D()}
q('reset3').onclick=()=>{zoom3=1;yaw=.44;pitch=-.24;paint3D()}
if(window.ResizeObserver)new ResizeObserver(()=>{if(is3D&&model.isConnected&&model.clientWidth)paint3D()}).observe(model)

function geometry(t){
 if(t.chamfer&&journal(t)){
 const {x,y,w,h}=journal(t),l=t.side.includes('L')?t.chamfer:0,r=t.side.includes('R')?t.chamfer:0,T=y-h/2,B=y+h/2
 return '<path d="M'+[[x,T+l],[x+l,T],[x+w-r,T],[x+w,T+r],[x+w,B-r],[x+w-r,B],[x+l,B],[x,B-l]].map(p=>p.join(' ')).join('L')+'Z"/>'
 }
 const {a,b,k,w,h,d}=t,x=a[0],y=a[1],l=y-h/2,r=y+h/2
 const path=p=>'<path d="M'+p.map(v=>v.join(' ')).join('L')+'"/>'
 const rect=(X,Y,W,H,R=0)=>'<rect x="'+X+'" y="'+Y+'" width="'+W+'" height="'+H+'" rx="'+R+'"/>'
 const label=(p,s,angle=0)=>'<text transform="translate('+p+') rotate('+angle+')" stroke="none" fill="currentColor" text-anchor="middle" font-family="sans-serif" font-size="4">'+esc(s)+'</text>'
 if(k==='line')return path([a,b])
 if(k==='pen')return path(t.p)
 if(k==='rect')return rect(Math.min(x,b[0]),Math.min(y,b[1]),Math.abs(x-b[0]),Math.abs(y-b[1]))
 if(k==='circle')return '<circle cx="'+x+'" cy="'+y+'" r="'+dist(a,b)+'"/>'
 if(k==='text')return label(a,t.s)
 if(k==='dim'){
 const vert=t.axis==='v',u=vert?y:x,v=vert?b[1]:b[0],z=t.z,L=Math.abs(v-u),mid=(v+u)/2
 const P=(m,f)=>vert?[f,m]:[m,f],A=P(u,z),B=P(v,z),sign=Math.sign(v-u)*(L<8?-1:1)
 const arrow=(m,s)=>path([P(m+s*2.4,z-.7),P(m,z),P(m+s*2.4,z+.7)])
 return '<g stroke-width=".34">'+path([a,A,B,b])+arrow(u,sign)+arrow(v,-sign)+label(P(mid,z-1.6),(t.dia?'Ø':'')+(t.s||fmt(L)),vert?-90:0)+'</g>'
 }
 if(k==='axis')return '<path d="M'+x+' '+y+'h'+w+'" stroke-dasharray="6 1 1 1" stroke-width=".3"/>'
 if(k==='cut'){
 const R=w/2,X=x+R,H=d/2,Q=Math.sqrt(R*R-H*H)
 return '<path d="M'+(X+Q)+' '+(y-H)+'a'+R+' '+R+' 0 1 0 0 '+d+'H'+(x+w-t.depth)+'v-'+d+'Z" fill="url(#shaftHatch)"/>'
 }
 if(k==='cone'||k==='step'){
 const p=[[x,l],[x+(k==='step'?w/2:w),k==='step'?l:y-d/2],[x+w/2,y-d/2],[x+w,y-d/2],[x+w,y+d/2],[x+w/2,y+d/2],[x+w/2,r],[x,r],[x,l]]
 return k==='cone'?path([p[0],p[3],p[4],p[7],p[8]]):path(p)+path([p[2],p[5]])
 }
 return rect(x,l,w,h,k==='slot'?h/2:0)+(k==='ring'?path([[x,y],[x+w,y]]):'')
}
const hatch='<defs><pattern id="shaftHatch" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0" stroke="#79909d" stroke-width=".23"/></pattern></defs>'
const sample=k=>({k,a:[0,0],w:parts[k][1],h:parts[k][2],d:k==='cut'?6:16,depth:3.5})
q('lib').firstChild.innerHTML=Object.entries(parts).map(([k,[title,w,h]])=>'<button data-k="'+k+'"><svg viewBox="-4 '+(-h/2-3)+' '+(w+8)+' '+(h+6)+'" fill="none" stroke="currentColor" stroke-width=".9">'+geometry(sample(k))+'</svg>'+title+'</button>').join('')
function anchors(t){
 const {a,b,k,w,h,d}=t,[x,y]=a
 if(k==='pen')return [a,t.p.at(-1)]
 if(k==='circle'){const r=dist(a,b);return [a,[x-r,y],[x+r,y],[x,y-r],[x,y+r]]}
 if(k==='rect')return [a,b,[x,b[1]],[b[0],y]]
 if(b)return [a,b]
 if(!w)return [a]
 if(k==='axis')return [a,[x+w,y]]
 if(k==='cut')return [a,[x+w,y],[x+w/2,y-w/2],[x+w/2,y+w/2],[x+w/2,y],[x+w-t.depth,y-d/2],[x+w-t.depth,y+d/2]];const H=h,J=['cone','step'].includes(k)?d:H
 const mid=k==='cone'?(H+J)/2:H;return [a,[x+w,y],[x,y-H/2],[x,y+H/2],[x+w,y-J/2],[x+w,y+J/2],[x+w/2,y-mid/2],[x+w/2,y+mid/2]]
}
function group(t,i,live=false){
 const active=i>=0&&cellEdit&&Number(cellEdit.input.dataset.row)===i;const color=active?'#008681':live?'#d56821':i===sel?'#008681':'#17354b'
 return '<g data-index="'+i+'" stroke="'+color+'" color="'+color+'" fill="'+(active&&box(t)?'#d5f6ef':'none')+'" fill-opacity="'+(active?'.55':'1')+'" stroke-width=".55" stroke-linejoin="round" stroke-linecap="round">'+geometry(t)+autoDiameter(t)+'</g>'
}
function autoDiameter(t){
 if(!t.showPhi)return ''
 const b=box(t)
 let x,y,h
 if(b){x=b.x+b.w;y=b.y;h=b.h}
 else if(t.k==='circle'){x=t.a[0];y=t.a[1];h=dist(t.a,t.b)*2}
 else if(['step','cone','cut'].includes(t.k)){x=t.a[0]+(t.k==='cut'?t.w/2:t.w);y=t.a[1];h=t.k==='cut'?t.w:t.d}
 else return ''
 return geometry({k:'dim',axis:'v',a:[x,y-h/2],b:[x,y+h/2],z:x+8+(t.k==='circle'||t.k==='cut'?h/2:0),dia:true})
}
function rotorRows(){
 const rows=[]
 items.forEach((t,i)=>{
 const b=box(t),k=t.k,phi=t.showPhi?'Ø':''
 let name=parts[k]?.[0]||({rect:'Prostokąt',line:'Linia',circle:'Okrąg',dim:t.axis==='v'?'Wymiar pionowy':'Wymiar poziomy'})[k]
 if(!name)return
 let len='—',val='—',can=true
 if(b){len=fmt(b.w);val=phi+fmt(b.h)}
 else if(k==='line'){len=fmt(dist(t.a,t.b));can=false}
 else if(k==='axis'){len=fmt(t.w);can=false}
 else if(k==='circle')val=phi+fmt(2*dist(t.a,t.b))
 else if(k==='cut'){val=phi+fmt(t.w);name+=' ('+fmt(t.d)+' × '+fmt(t.depth)+')'}
 else if(k==='step'||k==='cone'){len=fmt(t.w);val='Ø'+fmt(t.h)+' → '+phi+fmt(t.d)}
 else if(k==='dim'){const d=t.axis==='v'?1:0;val=(t.dia?'Ø':'')+(t.s||fmt(Math.abs(t.a[d]-t.b[d])))}
 rows.push({i,cells:[String(i+1),name,len,val],can,checked:k==='dim'?t.dia:t.showPhi})
 })
 return rows
}
let cellEdit=null
function fieldValue(t,key){
 const b=box(t)
 if(b)return b[key]
 if(key==='measure'){const j=t.axis==='v'?1:0;return Math.abs(t.b[j]-t.a[j])}
 if(key==='distance')return dist(t.a,t.b)*(t.k==='circle'?2:1)
 return t[key]
}
function numericCell(i,n,value){
 const t=items[i],k=t.k
 function input(key,label,phi=false){
 const v=fmt(fieldValue(t,key))
 return '<span class="mm">'+(phi?'Ø':'')+'<input autocomplete="off" inputmode="decimal" aria-label="'+label+' w mm, pozycja '+(i+1)+'" data-row="'+i+'" data-key="'+key+'" value="'+v+'"></span>'
 }
 if(n===2&&value!=='—')return input(k==='line'?'distance':'w','Długość')
 if(n!==3||value==='—')return esc(value)
 if(k==='dim')return input('measure','Wymiar',t.dia)+(t.s?'<small>Opis: '+esc(t.s)+'</small>':'')
 if(k==='step'||k==='cone')return input('h','Średnica lewa',true)+input('d','Średnica prawa',t.showPhi)
 return input(k==='circle'?'distance':k==='cut'?'w':'h','Szerokość lub średnica',t.showPhi)
}
function matchesBox(v,b){
 if(!b||v.k!=='dim')return false
 const j=v.axis==='v'?1:0,lo=[b.x,b.y-b.h/2],size=[b.w,b.h]
 return near(Math.min(v.a[j],v.b[j]),lo[j])&&near(Math.max(v.a[j],v.b[j]),lo[j]+size[j])&&[v.a,v.b].every(p=>p[1-j]>=lo[1-j]-.001&&p[1-j]<=lo[1-j]+size[1-j]+.001)
}
function tableResize(base,i,key,n,fixed){
 const src=base[i]
 let idx=i
 if(key==='measure'){
 const matches=[]
 base.forEach((v,j)=>{if(matchesBox(src,box(v)))matches.push(j)})
 if(matches.length!==1)throw Error(matches.length?'Kilka elementów pasuje do wymiaru. Zmień rozmiar w wierszu elementu.':'Pomiar nie obejmuje całego elementu. Zmień rozmiar w jego wierszu.')
 idx=matches[0];key=src.axis==='v'?'h':'w'
 }
 const b=box(base[idx])||(key==="w"?solid(base[idx]):null)
 if(b){
 const touches=right=>base.some((v,j)=>{const a=solid(v)||box(v);return j!==idx&&a&&v.k!=='slot'&&Math.abs(a.y-b.y)<(a.h+b.h)/2&&near(right?a.x:a.x+a.w,right?b.x+b.w:b.x)})
 const right=fixed?fixed==='right':touches(true)&&!touches(false)
 const next=box(base[idx])?resizeSet(base,idx,key==='w'?n:b.w,key==='h'?n:b.h,right):clone(base)
 if(!box(base[idx])){next[idx].w=n;if(right)next[idx].a[0]+=b.w-n}
 if(src.k==='dim')next[i].s=''
 if(key==='w'&&base[idx].k!=='slot'){
 const dx=(right?-1:1)*(n-b.w),queue=[idx],moved=new Set([idx])
 while(queue.length){
 const current=solid(base[queue.shift()])
 base.forEach((other,j)=>{
 const o=solid(other)
 if(!o||moved.has(j)||other.k==='slot'||Math.abs(o.y-current.y)>=(o.h+current.h)/2||!near(right?o.x+o.w:o.x,right?current.x:current.x+current.w))return
 moved.add(j);queue.push(j);next[j]=shift(clone(other),[dx,0])
 base.forEach((v,m)=>{
 if(moved.has(m))return
 const slot=v.k==='slot'&&box(v)
 if(matchesBox(v,o)||(slot&&slot.x>=o.x&&slot.x+slot.w<=o.x+o.w&&Math.abs(slot.y-o.y)+slot.h/2<=o.h/2)){
 moved.add(m);next[m]=shift(clone(v),[dx,0])
 }
 })
 })
 }
 }
 return next
 }
 const next=clone(base),t=next[idx]
 if(key==='distance'){
 const ratio=n/fieldValue(t,key)
 if(!Number.isFinite(ratio))throw Error('Odcinek ma zerową długość.')
 t.b=t.b.map((x,j)=>t.a[j]+(x-t.a[j])*ratio)
 }else t[key]=n
 if(t.k==='cut'&&(t.d>=t.w||t.depth>=t.w/2||t.depth<=(t.w-Math.sqrt(t.w*t.w-t.d*t.d))/2))throw Error('Rowek nie mieści się w przekroju.')
 return next
}
function syncCells(active){
 for(const input of q('table').querySelectorAll('input[data-row]')){
 if(input===active)continue
 const t=items[Number(input.dataset.row)]
 if(!t)continue
 input.value=fmt(fieldValue(t,input.dataset.key))
 const caption=input.parentElement.nextElementSibling
 if(input.dataset.key==='measure'&&caption?.tagName==='SMALL')caption.textContent=t.s?'Opis: '+t.s:''
 }
}
const tableHost=q('table')
function startCell(e,selectText=true){
 const input=e.target
 if(!input.dataset.key)return
 cellEdit={input,base:clone(items),saved:false,fixed:mode==='move'?q('fixed')?.value:null}
 paintBoard();if(selectText)input.select()
}
tableHost.addEventListener('focusin',e=>startCell(e))
tableHost.addEventListener('input',e=>{
 if(!e.target.dataset.key)return
 if(cellEdit?.input!==e.target)startCell(e,false)
 const input=e.target,edit=cellEdit
 if(!edit||edit.input!==input)return
 const i=Number(input.dataset.row),raw=input.value.trim().replace(',','.')
 try{
 if(!/^\d+(\.\d{1,3})?$/.test(raw)||+raw<.001||+raw>10000)throw Error('Podaj od 0,001 do 10 000 mm, maksymalnie trzy miejsca po przecinku.')
 const next=tableResize(edit.base,i,input.dataset.key,+raw,sel===i?edit.fixed:null)
 if(!edit.saved){checkpoint(edit.base);edit.saved=true}
 items=next
 input.removeAttribute('aria-invalid')
 const b=box(items[i])
 q('cellInfo').textContent='Pozycja '+(i+1)+' · '+(b?fmt(b.w)+' × '+(items[i].showPhi?'Ø':'')+fmt(b.h):fmt(+raw))+' mm'
 if(mode==='move'){panel();if(edit.fixed&&q('fixed'))q('fixed').value=edit.fixed}
 draw()
 const [left,top,bw,bh]=bounds(),[vx,vy,vw,vh]=view()
 if(left<vx||top<vy||left+bw>vx+vw||top+bh>vy+vh){
 cx=left+bw/2;cy=top+bh/2;width=Math.max(width,bw*1.12,bh*1.12*board.clientWidth/Math.max(1,board.clientHeight));paintBoard()
 }
 }catch(err){input.setAttribute('aria-invalid','true');q('cellInfo').textContent=err.message}
})
tableHost.addEventListener('focusout',e=>{
 if(!cellEdit||cellEdit.input!==e.target)return
 if(e.target.getAttribute('aria-invalid')==='true'){
 if(cellEdit.saved){items=cellEdit.base;undo.pop();if(mode==='move')panel();draw()}
 q('cellInfo').textContent+=' Przywrócono poprzednią wartość.'
 e.target.removeAttribute('aria-invalid')
 }
 cellEdit=null;syncCells(null);paintBoard();proStatus()
})
tableHost.onkeydown=e=>{
 if(!e.target.dataset.key)return
 if(e.key==='Escape'){e.target.setAttribute('aria-invalid','true');q('cellInfo').textContent='Anulowano.'}
 if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.target.blur()}
}

function showFeatures(){
 const rows=featureRows()
 q('features').innerHTML=rows.length?'<h3>Detale · mm</h3>'+rows.map(r=>'<p><b>'+esc(r[0])+'. '+esc(r[1])+'</b> · '+esc(r.slice(2).filter(v=>v!=='—').join(' · '))+'</p>').join(''):''
}
function drawTable(){
 showFeatures()
 if(cellEdit){syncCells(cellEdit.input);return}
 const rows=rotorRows()
 q('table').innerHTML=rows.length?'<table><thead><tr><th>Lp.</th><th>Element</th><th>Dł.</th><th>Szer. / wym.</th><th>Ø</th></tr></thead><tbody>'+rows.map(({i,cells,can,checked})=>'<tr '+(i===sel?'class="picked"':'')+'>'+cells.map((s,n)=>'<td>'+(n===1?'<button type="button" data-pick="'+i+'">'+esc(s)+'</button>':numericCell(i,n,s))+'</td>').join('')+'<td>'+(can?'<input type="checkbox" aria-label="Średnica dla pozycji '+(i+1)+'" data-phi="'+i+'" '+(checked?'checked':'')+'>':'—')+'</td></tr>').join('')+'</tbody></table>':'<small>Narysuj element lub dodaj wymiar, aby wypełnić tabelę.</small>'
}
q('table').onchange=e=>{
 const i=Number(e.target.dataset.phi),t=items[i]
 if(!t)return
 checkpoint()
 if(t.k==='dim')t.dia=e.target.checked
 else t.showPhi=e.target.checked
 if(mode==='move')panel()
 draw()
}
q('table').onclick=e=>{const i=Number(e.target.dataset.pick);if(items[i]){choose('move',i);q('params').scrollIntoView({block:'nearest'})}}

function view(){const H=width*board.clientHeight/(board.clientWidth||350);return [cx-width/2,cy-H/2,width,H]}
function paintBoard(){
 const [x,y,w,h]=view();board.setAttribute('viewBox',[x,y,w,h].join(' '))
 const grid=q('grid').checked?'<defs><pattern id="shGrid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" stroke="#bcd1de" stroke-width=".22" fill="none"/><path d="M1 0V5M2 0V5M3 0V5M4 0V5M0 1H5M0 2H5M0 3H5M0 4H5" stroke="#e0eaf0" stroke-width=".09"/></pattern></defs><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#shGrid)"/>':''
 board.innerHTML=hatch+grid+'<path d="M'+x+' 0h'+w+'" stroke="#7392a3" stroke-width=".3" stroke-dasharray="5 2 1 2"/>'+items.map((t,i)=>group(t,i)).join('')+autoLines(items)+accessories(items)+(ghost?group(ghost,-2,true):'')+pts.map(([X,Y])=>'<circle cx="'+X+'" cy="'+Y+'" r="'+w/95+'" fill="#e6762f"/>').join('')
}
function draw(){
 paintBoard()
 proStatus();if(!drag)drawTable()
 q('back3').disabled=!undo.length;q('forward3').disabled=!redo.length;q('undo').disabled=!undo.length;q('redo').disabled=!redo.length;q('copy').disabled=q('del').disabled=sel<0
 q('cancel').disabled=!pts.length
 q('hint').textContent=({line:pts.length?'Wskaż koniec odcinka.':'Dotknij początku i końca linii lub przeciągnij palcem.',rect:pts.length?'Wskaż drugi narożnik.':'Wskaż dwa przeciwległe narożniki.',circle:pts.length?'Wskaż punkt na obwodzie.':'Wskaż środek, potem punkt na obwodzie.',pen:'Rysuj swobodnie palcem.',move:'Dotknij konturu, aby zaznaczyć. Przeciągnij, aby przesunąć.',pan:'Przeciągnij kartkę palcem.',part:'Dotknij kartki, aby wstawić element od środka jego lewej krawędzi.',text:'Wpisz opis i dotknij kartki.',dim:['Wskaż pierwszy punkt pomiaru.','Wskaż drugi punkt.','Dotknij miejsca na linię wymiarową.'][pts.length]})[mode]
}
function box(t){
 if(t?.k==='rect')return {x:Math.min(t.a[0],t.b[0]),y:(t.a[1]+t.b[1])/2,w:Math.abs(t.b[0]-t.a[0]),h:Math.abs(t.b[1]-t.a[1])}
 if(['shaft','body','slot','ring'].includes(t?.k))return {x:t.a[0],y:t.a[1],w:t.w,h:t.h}
}
const near=(a,b)=>Math.abs(a-b)<.001
function resizeSet(base,index,w,h,right){
 const out=clone(base),t=out[index],old=box(t),x=right?old.x+old.w-w:old.x,y=old.y
 if(journal(t))compatible(t,w,h)
 if(t.k==='slot'&&w<h)throw Error('Długość rowka musi wynosić co najmniej tyle co szerokość.')
 if(t.k==='rect'){t.a=[x,y-h/2];t.b=[x+w,y+h/2]}
 else {t.a=[x,y];t.w=w;t.h=h}
 const pairs=[[old,box(t)]]
 if(t.k!=='slot')base.forEach((v,i)=>{
 if(v.k!=='slot')return
 const b=box(v),off=Math.abs(b.y-y)+b.h/2
 if(b.x<old.x-.001||b.x+b.w>old.x+old.w+.001||off>old.h/2+.001)return
 if(w<b.w||off>h/2+.001)throw Error('Rowek nie mieści się w nowych wymiarach. Zmniejsz go lub przesuń.')
 out[i].a[0]=Math.max(x,Math.min(x+w-b.w,b.x+(right?old.w-w:w-old.w)))
 pairs.push([b,box(out[i])])
 })
 for(const v of out){
 if(v.k!=='dim')continue
 const j=v.axis==='v'?1:0
 for(const [a,b] of pairs){
 const lo=[a.x,a.y-a.h/2],size=[a.w,a.h],next=[b.x,b.y-b.h/2],ns=[b.w,b.h]
 const ends=[v.a,v.b]
 if(!near(Math.min(v.a[j],v.b[j]),lo[j])||!near(Math.max(v.a[j],v.b[j]),lo[j]+size[j]))continue
 if(!ends.every(p=>p[1-j]>=lo[1-j]-.001&&p[1-j]<=lo[1-j]+size[1-j]+.001))continue
 if(v.s&&near(Number(v.s.replace(',','.')),size[j]))v.s=''
 const offset=v.z-(lo[1-j]+size[1-j]/2)
 if(Math.abs(offset)>=size[1-j]/2)v.z=next[1-j]+ns[1-j]/2+Math.sign(offset)*(Math.abs(offset)-size[1-j]/2+ns[1-j]/2)
 for(const p of ends)for(const d of [0,1])p[d]=round(next[d]+(p[d]-lo[d])*ns[d]/size[d])
 break
 }
 }
 return out
}
function sizePanel(el,t,field){
 const b=box(t),idx=sel,base=clone(items)
 const attached=side=>base.some((v,i)=>{const a=box(v);return i!==idx&&a&&Math.abs(a.y-b.y)<(a.h+b.h)/2&&near(side?a.x:a.x+a.w,side?b.x+b.w:b.x)})
 const right=attached(true)&&!attached(false)
 el.hidden=false
 el.innerHTML='<strong>'+ (parts[t.k]?.[0]||'Prostokąt')+' · wymiary w mm</strong><div class="bar">'+field('w','Długość',b.w)+field('h',['shaft','body','ring'].includes(t.k)?'Szerokość (Ø)':'Szerokość',b.h)+'</div><label>Nieruchomy koniec<select id="shfixed"><option value="left">Lewy</option><option value="right">Prawy</option></select></label><p role="status" id="shstatus">Zmień liczbę, a rysunek dopasuje się od razu.</p>'
 q('fixed').value=right?'right':'left'
 let saved=false
 function update(){
 if(mode!=='move'||sel!==idx)return
 try{
 const values=['fw','fh'].map(id=>Number(q(id).value.trim().replace(',','.')))
 if(!values.every(n=>n>=.001&&n<=10000))throw Error('Wpisz dwie dodatnie wartości w mm do 10 000.')
 const next=tableResize(tableResize(base,idx,'w',values[0],q('fixed').value),idx,'h',values[1],q('fixed').value)
 if(!saved){checkpoint(base);saved=true}
 items=next;draw()
 q('status').textContent='Na rysunku: '+values.map(fmt).join(' × ')+' mm'
 }catch(e){q('status').textContent=e.message+' Rysunek zachowuje ostatni poprawny rozmiar.'}
 }
 q('fw').oninput=q('fh').oninput=q('fixed').onchange=update
}

function panel(){
 const el=q('params'),t=mode==='part'?sample(kind):mode==='move'?items[sel]:null
 const field=(k,l,v)=>'<label>'+l+'<input id="shf'+k+'" inputmode="decimal" value="'+fmt(v)+'"></label>'
 if(mode==="move"&&box(t))return sizePanel(el,t,field)
 const desc=v=>'<label>Tekst<input id="shdesc" maxlength="40" value="'+esc(v||'')+'"></label>'
 const dimPanel=t=>'<label>Kierunek<select id="shdir"><option value="h">Poziomy</option><option value="v" '+(t?.axis==='v'?'selected':'')+'>Pionowy</option></select></label><label class="check"><input type="checkbox" id="shdia" '+(t?.dia?'checked':'')+'>Ø średnica</label><label>Opis zamiast wyniku<input id="shdesc" maxlength="30" placeholder="Auto" value="'+esc(t?.s||'')+'"></label>'
 let s=''
 if(t&&parts[t.k]){
 const k=t.k
 s='<strong>'+parts[k][0]+' · mm</strong><div class="bar">'+field('w',k==='cut'?'Średnica':'Długość',t.w)
 if(k!=='axis'&&k!=='cut')s+=field('h',k==='slot'?'Szerokość':['cone','step'].includes(k)?'Ø lewa':'Średnica',t.h)
 if(['cut','step','cone'].includes(k))s+=field('d',k==='cut'?'Szer. rowka':'Ø prawa',t.d)
 if(k==='cut')s+=field('depth','Głębokość',t.depth)
 s+='</div>'
 }else if(mode==='dim'||t?.k==='dim')s=dimPanel(t)
 else if(mode==='text'||t?.k==='text')s=desc(t?.s)
 else if(t?.k==='line')s=field('length','Długość linii (mm)',dist(t.a,t.b))
 else if(t?.k==='circle')s=field('diameter','Średnica (mm)',2*dist(t.a,t.b))
 el.hidden=!s;el.innerHTML=s?'<div class="bar">'+s+(mode==='move'?btn('apply','Zastosuj'):'')+'</div>':''
 if(q('apply'))q('apply').onclick=()=>{try{const next=read(clone(t));checkpoint();if(['step','cone'].includes(next.k)){items=tableResize(items,sel,'w',next.w);next.a=items[sel].a}items[sel]=next;panel();draw()}catch(e){toast(e.message)}}
}
function read(t){
 const val=k=>{const n=Number(q('f'+k).value.replace(',','.'));if(!(n>=.001&&n<=10000))throw Error('Podaj wymiar od 0,001 do 10 000 mm.');return n}
 for(const k of ['w','h','d','depth'])if(q('f'+k))t[k]=val(k)
 if(t.k==='slot'&&t.w<t.h)throw Error('Rowek jest krótszy niż jego szerokość.')
 if(t.k==='cut'&&(t.d>=t.w||t.depth>=t.w/2||t.depth<=(t.w-Math.sqrt(t.w*t.w-t.d*t.d))/2))throw Error('Sprawdź szerokość i głębokość rowka.')
 if(q('desc'))t.s=q('desc').value.trim()
 if(t.k==='text'&&!t.s)throw Error('Wpisz tekst opisu.')
 if(t.k==='dim'){
 const axis=q('dir').value
 if(t.axis!==axis)t.z=axis==='v'?t.a[0]-10:t.a[1]-10
 t.axis=axis;t.dia=q('dia').checked
 const i=axis==='v'?1:0
 if(Math.abs(t.a[i]-t.b[i])<.001)throw Error('Zerowy wymiar. Zmień kierunek lub wybierz inne punkty.')
 }
 if(t.k==='line'||t.k==='circle'){
 const ratio=(t.k==='line'?val('length'):val('diameter')/2)/dist(t.a,t.b)
 t.b=t.b.map((x,i)=>t.a[i]+(x-t.a[i])*ratio)
 }
 return t
}
function choose(k,index=-1){
 mode=k;sel=index;pts=[];ghost=null;drag=null
 for(const name in tools)q(name).setAttribute('aria-pressed',String(name===k))
 q('lib').hidden=k!=='part'
 q('lib').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===kind)))
 panel();draw()
}
for(const k in tools)q(k).onclick=()=>choose(k)
q('lib').querySelectorAll('button').forEach(b=>b.onclick=()=>{kind=b.dataset.k;choose('part')})
function checkpoint(old=items){undo.push(clone(old));if(undo.length>60)undo.shift();redo=[]}
function add(t){checkpoint();items.push(joinNear(t));pts=[];draw();if(solid(t)&&board.clientWidth){const [x,y,w,h]=bounds(),[a,b,c,d]=view();if(x<a||y<b||x+w>a+c||y+h>b+d)q('fit').click()}}
function shift(t,delta){
 const move=p=>p.map((x,i)=>x+delta[i])
 t.a=move(t.a);if(t.b)t.b=move(t.b);if(t.p)t.p=t.p.map(move)
 if(t.k==='dim')t.z+=delta[t.axis==='v'?0:1]
 return t
}
function point(e){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse())
 return [p.x,p.y]
}
function snap(p,exclude=-1){
 if(!q('snap').checked)return p.map(round)
 let best=width/board.clientWidth*7,out=p.map(Math.round)
 items.forEach((t,i)=>{if(i!==exclude)for(const a of anchors(t)){const d=dist(a,p);if(d<best){best=d;out=a.slice()}}})
 return out
}
function end(a,b){
 if(mode==='line'&&q('ortho').checked){b=b.slice();const i=Math.abs(a[0]-b[0])>Math.abs(a[1]-b[1])?1:0;b[i]=a[i]}
 return b
}
function tap(p){
 try{
 if(mode==='part'){const t=read(sample(kind));t.a=p;add(t);return}
 if(mode==='text'){add(read({k:'text',a:p}));return}
 if(mode==='dim'){
 if(pts.length<2){pts.push(p);draw();return}
 const t=read({k:'dim',a:pts[0],b:pts[1]});t.z=p[t.axis==='v'?0:1];add(t);return
 }
 if(!pts.length){pts=[p];draw();return}
 const a=pts[0],b=end(a,p)
 if(dist(a,b)<.001||mode==='rect'&&(a[0]===b[0]||a[1]===b[1]))return toast('Wybierz inny punkt.')
 add({k:mode,a,b})
 }catch(e){toast(e.message)}
}
function hit(p){
 let best=width*11/board.clientWidth,idx=-1
 Array.from(board.querySelectorAll('g[data-index]')).reverse().forEach(g=>{
 const i=Number(g.dataset.index)
 for(const el of g.querySelectorAll('path,rect,circle,text')){
 if(el.tagName==='text'){const b=el.getBoundingClientRect(),s=new DOMPoint(...p).matrixTransform(board.getScreenCTM());if(s.x>=b.left&&s.x<=b.right&&s.y>=b.top&&s.y<=b.bottom&&best>0){best=0;idx=i}continue}
 const len=el.getTotalLength(),count=Math.min(900,Math.ceil(len/(width/160))+1)
 for(let j=0;j<=count;j++){const v=el.getPointAtLength(j*len/count),d=dist(p,[v.x,v.y]);if(d<best){best=d;idx=i}}
 }
 })
 return idx
}
board.onpointerdown=e=>{
 if(drag||e.button!==0)return
 board.setPointerCapture(e.pointerId)
 const p=point(e)
 drag={id:e.pointerId,p,x:e.clientX,y:e.clientY,cx,cy,start:snap(p)}
 if(mode==='move'){sel=hit(p);drag.old=clone(items);draw()}
 if(mode==='pen')ghost={k:'pen',a:p,p:[p]}
}
board.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)<4&&!drag.moved)return
 drag.moved=true
 const p=point(e)
 if(mode==='pan'){cx=drag.cx-dx*width/board.clientWidth;cy=drag.cy-dy*width/board.clientWidth}
 else if(mode==='pen'){if(dist(p,ghost.p.at(-1))>width/900)ghost.p.push(p)}
 else if(mode==='move'&&sel>=0){
 const t=clone(drag.old[sel]),target=snap(t.a.map((x,i)=>x+p[i]-drag.p[i]),sel)
 items[sel]=joinNear(shift(t,target.map((x,i)=>x-t.a[i])),sel)
 }else if(['line','circle','rect'].includes(mode)){const a=pts[0]||drag.start;ghost={k:mode,a,b:end(a,snap(p))}}
 draw()
}
board.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const d=drag,p=snap(point(e)),g=ghost;drag=null;ghost=null
 if(mode==='move'){if(d.moved&&sel>=0)checkpoint(d.old);panel()}
 else if(mode==='pen'){if(g.p.length>1)add(g)}
 else if(mode!=='pan'){
 if(d.moved&&!pts.length&&['line','circle','rect'].includes(mode))pts=[d.start]
 tap(p)
 }
 draw()
}
board.onpointercancel=()=>{if(drag?.old)items=drag.old;drag=null;ghost=null;draw()}
q('grid').onchange=draw;q('cancel').onclick=()=>{pts=[];draw()}
q('undo').onclick=()=>{if(undo.length){redo.push(items);items=undo.pop();choose(mode)}}
q('redo').onclick=()=>{if(redo.length){undo.push(items);items=redo.pop();choose(mode)}}
q('copy').onclick=()=>{const copied=clone(items[sel]);delete copied.planes;add(shift(copied,[5,5]));choose('move',items.length-1)}
q('del').onclick=()=>{checkpoint();items.splice(sel,1);choose('move')}
q('clear').onclick=()=>{if(items.length&&!confirm('Wyczyścić kartkę?'))return;checkpoint();items=[];q('name').value='';cx=cy=0;width=150;choose('line')}
q('plus').onclick=()=>{width=Math.max(8,width/1.5);draw()}
q('minus').onclick=()=>{width=Math.min(50000,width*1.5);draw()}
function bounds(){
 const group=board.querySelectorAll('g[data-index],g.measures')
 let l=Infinity,r=-Infinity,u=Infinity,b=-Infinity
 group.forEach(g=>{const a=g.getBBox();l=Math.min(l,a.x);r=Math.max(r,a.x+a.width);u=Math.min(u,a.y);b=Math.max(b,a.y+a.height)})
 return group.length?[l-6,u-6,r-l+12,b-u+12]:[-75,-50,150,100]
}
q('fit').onclick=()=>{const [x,y,w,h]=bounds();cx=x+w/2;cy=y+h/2;width=Math.max(w,h*board.clientWidth/board.clientHeight);draw()}
q('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}catch{toast('Pełny ekran niedostępny w tej przeglądarce.')}}
q('redo').title='Ponów';root.onfullscreenchange=()=>{q('full').textContent=document.fullscreenElement?'Zamknij pełny ekran':'Pełny ekran';draw()}
if(window.ResizeObserver)new ResizeObserver(()=>{if(board.isConnected)draw()}).observe(board)
const list=q('list')
try{projects=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
function normalizeName(text){
 return String(text).toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z0-9]+/g,'')||String(text).trim().toLowerCase()
}
function renderFolder(){
 const term=normalizeName(q('find').value)
 const rows=projects.map((p,i)=>({p,i})).filter(({p})=>normalizeName(p.name).includes(term))
 if(q('order').value==='alpha')rows.sort((a,b)=>a.p.name.localeCompare(b.p.name,'pl',{numeric:true}))
 q('count').textContent='Znaleziono '+rows.length+' z '+projects.length
 q('results').innerHTML=rows.map(({p,i})=>'<div class="bar tray">'+tiny(p)+'<div style="flex:1;min-width:120px;overflow-wrap:anywhere"><strong>'+esc(p.name)+'</strong><br><small>Elementy: '+p.items.length+(p.savedAt?' · '+new Date(p.savedAt).toLocaleDateString('pl-PL'):'')+'</small></div><button type="button" class="save" data-open="'+i+'">Otwórz</button><button type="button" data-rename="'+i+'">Zmień nazwę</button></div>').join('')||(projects.length?'<p>Brak dopasowań. Wpisz krótszy fragment nazwy.</p>':'<p>Folder jest pusty. W kreatorze wpisz nazwę projektu i naciśnij „Zapisz”.</p>')
}
function folderMode(on){
 q('workspace').hidden=on;q('archive').hidden=!on
 if(on){q('find').value='';renderFolder();syncFolder()}else draw()
 root.scrollIntoView?.({block:'start'})
}
root.openFolder=folderMode
q('folder').onclick=q('browse').onclick=()=>folderMode(true)
q('return').onclick=()=>folderMode(false)
q('find').oninput=q('order').onchange=renderFolder
q('results').onclick=e=>{
 const {open,rename}=e.target.dataset
 if(open!==undefined){openProject(Number(open));return}
 if(rename===undefined)return
 const i=Number(rename),old=projects[i],name=prompt('Nowa nazwa rysunku',old.name)?.trim()
 if(!name||name===old.name)return
 if(name.length>60)return toast('Nazwa może mieć do 60 znaków.')
 if(projects.some(p=>p.name===name))return toast('Ta nazwa jest już zajęta.')
 const data=projects.map((p,j)=>j===i?{...p,name}:p)
 if(store(data)){if(q('name').value===old.name)q('name').value=name;renderFolder()}
}
function openProject(i){
 const p=projects[i]
 if(!p)return
 if(items.length&&!projects.some(v=>v.name===q('name').value.trim()&&JSON.stringify(v.items)===JSON.stringify(items))&&!confirm('Otworzyć rysunek i zastąpić niezapisane zmiany?'))return
 checkpoint();items=clone(p.items);q('name').value=p.name;list.selectedIndex=i
 folderMode(false);choose('line');q('fit').click()
}

function refresh(){q('folder').textContent='📁 Moje rysunki ('+projects.length+')';list.innerHTML=projects.length?projects.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+'</option>').join(''):'<option>Brak projektów</option>';q('drop').disabled=q('load').disabled=!projects.length}
function store(data){try{localStorage.setItem(key,JSON.stringify(data));projects=data;refresh();syncFolder();toast('Zapisano w folderze Moje rysunki');return true}catch{toast('Brak miejsca lub dostępu do pamięci. Pobierz SVG.')}}
q('save').className='save'
q('save').onclick=()=>{const name=q('name').value.trim();if(!name)return toast('Wpisz nazwę projektu.');if(projects.some(p=>p.name===name)&&!confirm('Zastąpić projekt?'))return;store([{name,savedAt:Date.now(),items:clone(items)},...projects.filter(p=>p.name!==name)])}
q('load').onclick=()=>openProject(list.selectedIndex)
q('drop').onclick=()=>{if(confirm(guestMode?'Usunąć zapisany projekt?':'Usunąć zapisany projekt także na urządzeniach po synchronizacji?'))store(projects.filter((_,i)=>i!==list.selectedIndex))}
q('export').onclick=()=>{
 if(!items.length)return toast('Najpierw coś narysuj.')
 const [x,y,w,h]=bounds(),a=document.createElement('a')
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'mm" height="'+h+'mm" viewBox="'+[x,y,w,h].join(' ')+'">'+hatch+items.map(t=>group(t,-3)).join('')+autoLines(items)+accessories(items)+'</svg>'
 a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));a.download=(q('name').value.trim()||'Wirnik')+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function snapshot(){
 if(!items.length)throw Error('Najpierw narysuj wirnik.')
 const [x,y,w,h]=bounds(),ratio=w/h
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.max(1,Math.round(Math.min(3200,2100*ratio)))+'" height="'+Math.max(1,Math.round(Math.min(2100,3200/ratio)))+'" viewBox="'+[x,y,w,h].join(' ')+'">'+hatch+items.map(t=>group(t,-3)).join('')+autoLines(items)+accessories(items)+'</svg>'
 const bytes=new TextEncoder().encode(svg)
 let binary=''
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 const rows=rotorRows().map(r=>r.cells).concat(featureRows()),total=ext(items);if(total)rows.push(["","Długość całkowita",fmt(total.length),"—"]);return {rows,name:q('name').value.trim()||'Wirnik',src:'data:image/svg+xml;base64,'+btoa(binary)}
}
async function sheet(){
 const data=snapshot(),img=new Image()
 await new Promise((ok,fail)=>{img.onload=ok;img.onerror=()=>fail(Error('Nie udało się odczytać rysunku.'));img.src=data.src})
 const chunks=[data.rows.slice(0,7)]
 for(let i=7;i<data.rows.length;i+=21)chunks.push(data.rows.slice(i,i+21))
 function render(index){
 const rows=chunks[index]
 const c=document.createElement('canvas');c.width=3508;c.height=2480
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
 ctx.fillStyle='#15364b';ctx.font='bold 72px sans-serif';ctx.fillText(data.name,142,201,3130)
 ctx.fillRect(142,260,3224,4);ctx.fillRect(142,2216,3224,4)
 ctx.font='44px sans-serif';ctx.fillText('Rysunek wirnika   •   Wymiary w mm   •   Bez skali',142,2310)
 ctx.textAlign='right';ctx.fillText(new Date().toLocaleDateString('pl-PL')+'    '+(index+1)+' / '+chunks.length,3366,2310)
 const top=index?310:2170-(rows.length+1)*82
 if(!index){
 const scale=Math.min(3224/img.width,(top-315)/img.height),w=img.width*scale,h=img.height*scale
 ctx.drawImage(img,(3508-w)/2,280+(top-300-h)/2,w,h)
 }
 ctx.textAlign='left'
 if(rows.length)[['Lp.','Element','Długość (mm)','Szerokość / wymiar (mm)'],...rows].forEach((row,n)=>{
 const y=top+n*82
 ctx.fillStyle=n?(n%2?'#edf4f6':'#f9fbfc'):'#15364b';ctx.fillRect(142,y,3224,82)
 ctx.fillStyle=n?'#15364b':'white';ctx.font=(n?'':'bold ')+'46px sans-serif'
 row.forEach((s,j)=>ctx.fillText(s,[165,385,1560,2220][j],y+57,[200,1140,635,1100][j]))
 })
 return c
 }
 return {render,count:chunks.length,name:data.name}
}
q('pdf').onclick=async()=>{
 const button=q('pdf');button.disabled=true
 try{
 const {render,count,name}=await sheet(),pages=[]
 for(let i=0;i<count;i++){const c=render(i)
 const jpeg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.97))
 if(!jpeg)throw Error('Nie udało się zapisać obrazu.')
 pages.push(new Uint8Array(await jpeg.arrayBuffer()));c.width=1}
 const blob=rotorPdfBytes(pages,3508,2480)
 const link=document.createElement('a');link.download=name.replace(/[^\p{L}\d _.-]/gu,'_')+'.pdf';link.href=URL.createObjectURL(blob)
 root.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }catch(e){toast(e.message)}finally{button.disabled=false}
}
q('print').onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 const {render,count}=await sheet(),c=document.createElement('div')
 for(let i=0;i<count;i++){const page=render(i);page.style.cssText='display:block;width:100%;height:auto;max-height:99vh;object-fit:contain;'+(i?'break-before:page':'');c.append(page)}
 const style=document.createElement('style');style.textContent='@media print{@page{size:A4 landscape;margin:0}body>*:not(#shaftSheet){display:none!important}html,body{margin:0!important;padding:0!important;background:white!important;display:block!important}#shaftSheet{display:block!important;width:100%!important;height:auto!important;object-fit:contain}}'
 c.id='shaftSheet';c.style.display='none'
 document.getElementById('shaftSheet')?.remove()
 document.head.append(style);document.body.append(c)
 const clean=()=>{style.remove();c.remove()}
 window.addEventListener('afterprint',clean,{once:true})
 try{window.print()}catch(e){clean();throw e}
 }catch(e){toast(e.message)}
}
if(!guestMode){
 const cards=records.filter(r=>r.kind==='card'&&mine(r))
 q('target').innerHTML='<option value="">Nowa karta przezwojenia</option>'+cards.map((r,i)=>'<option value="'+i+'">'+esc(title(r))+'</option>').join('')
 q('attach').onclick=async()=>{
 try{
 const image=snapshot(),id=q('target').value,r=id===''?null:cards[Number(id)]
 if(r?.data?.rotor&&!confirm('Zastąpić poprzedni rysunek wirnika w formularzu?'))return
 if(document.fullscreenElement)await document.exitFullscreen()
 const name=q('name').value.trim()
 if(!name||!projects.some(p=>p.name===name&&JSON.stringify(p.items)===JSON.stringify(items))){
 let draftName=name||'Wirnik'
 for(let i=2;projects.some(p=>p.name===draftName);i++)draftName=(name||'Wirnik')+' ('+i+')'
 try{const data=[{name:draftName,savedAt:Date.now(),items:clone(items)},...projects];localStorage.setItem(key,JSON.stringify(data));projects=data;refresh();syncFolder()}
 catch{if(!confirm('Nie udało się zachować edytowalnego projektu lokalnie. Otworzyć kartę tylko z obrazem?'))return}
 }
 page='card';renderNav();cardForm(r,image)
 document.getElementById('cf-rotor').scrollIntoView({block:'center'})
 toast('Dodano rysunek do formularza. Wybierz „Zapisz kartę”.')
 }catch(e){toast(e.message)}
 }
}
const syncOwner=guestMode?null:profile.id
const syncKey=key+'.hash240'
let syncing=false,again=false
function cloudStatus(msg){for(const id of ['cloud','cloud2'])q(id).textContent=msg}
function canonical(value){return JSON.stringify(value,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v)}
async function signatures(data){
 return new Map(await Promise.all(data.map(async p=>{
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(p.items)))
 return [p.name,Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')]
 })))
}
async function mergeFolders(local,remote,base){
 const a=await signatures(local),b=await signatures(remote)
 const A=new Map(local.map(v=>[v.name,v])),B=new Map(remote.map(v=>[v.name,v]))
 const used=new Set([...a.keys(),...b.keys()]),out=[]
 let copies=0
 for(const name of Array.from(used).sort()){
 const x=a.get(name),y=b.get(name),z=base.get(name)
 let p
 if(x===y)p=A.get(name)
 else if(x===z)p=B.get(name)
 else if(y===z)p=A.get(name)
 else if(!x||!y)p=A.get(name)||B.get(name)
 else{
 p=B.get(name)
 let n=1,label
 do{label=name.slice(0,40)+' (kopia '+(n++)+')'}while(used.has(label))
 used.add(label);out.push({...A.get(name),name:label});copies++
 }
 if(p)out.push(p)
 }
 out.sort((a,b)=>(b.savedAt||0)-(a.savedAt||0)||a.name.localeCompare(b.name,'pl'))
 return {out,copies}
}
function validCloud(data){
 if(!Array.isArray(data))return false
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
 return data.every(p=>p&&typeof p.name==='string'&&Array.isArray(p.items)&&p.items.every(t=>{
 if(!t||!point(t.a)||typeof t.k!=='string')return false
 if(t.br&&(!Array.isArray(t.br)||!t.br.every(a=>a&&typeof a.code==='string'&&Object.hasOwn(catalog,a.code)&&Number.isFinite(a.off))))return false
 if(t.planes&&!Object.entries(t.planes).every(([k,v])=>['A','B'].includes(k)&&(v==='auto'||Number.isFinite(v))))return false
 if(['thread','depth','bore','chamfer'].some(k=>t[k]!=null&&!Number.isFinite(t[k])))return false
 if(t.chamfer&&!['L','R','LR'].includes(t.side))return false
 if(['rect','line','circle','dim'].includes(t.k)&&!point(t.b))return false
 if(t.k==='dim'&&!Number.isFinite(t.z))return false
 if(t.k==='pen'&&(!Array.isArray(t.p)||!t.p.length||!t.p.every(point)))return false
 if(Object.hasOwn(parts,t.k)&&(!Number.isFinite(t.w)||!Number.isFinite(t.h)))return false
 if(['cone','step','cut'].includes(t.k)&&!Number.isFinite(t.d))return false
 if(t.k==='cut'&&!Number.isFinite(t.depth))return false
 return ['line','circle','rect','pen','dim','text',...Object.keys(parts)].includes(t.k)
 }))
}
async function syncFolder(){
 if(!syncOwner||guestMode||profile?.id!==syncOwner)return
 if(syncing){again=true;return}
 syncing=true;cloudStatus('Synchronizacja…')
 try{
 for(let attempt=0;attempt<3;attempt++){
 const raw=localStorage.getItem(key),local=JSON.parse(raw||'[]')
 const base=new Map(JSON.parse(localStorage.getItem(syncKey)||'[]'))
 const table='rotor_folders_240',filter='?owner=eq.'+encodeURIComponent(syncOwner)
 const rows=await rest(table+filter+'&select=revision,projects')
 if(!Array.isArray(rows))throw Error()
 const row=rows[0],remote=row?.projects||[]
 if(!validCloud(remote)||!validCloud(local))throw Error()
 const {out,copies}=await mergeFolders(local,remote,base)
 const nextHash=JSON.stringify([...await signatures(out)])
 if(guestMode||profile?.id!==syncOwner)return
 if(raw!==localStorage.getItem(key))continue
 if(canonical(out)!==canonical(remote)){
 const body={owner:syncOwner,projects:out,revision:crypto.randomUUID()}
 let changed
 try{changed=await rest(table+(row?filter+'&revision=eq.'+encodeURIComponent(row.revision):''),row?'PATCH':'POST',body)}
 catch(err){if(!row&&attempt===0)continue;throw err}
 if(!changed?.length)continue
 }
 if(localStorage.getItem(key)!==raw)continue
 if(guestMode||profile?.id!==syncOwner)return
 const selected=projects[list.selectedIndex]?.name
 localStorage.setItem(key,JSON.stringify(out));localStorage.setItem(syncKey,nextHash)
 projects=out;refresh()
 const idx=projects.findIndex(p=>p.name===selected)
 if(idx>=0)list.selectedIndex=idx
 if(!q('archive').hidden)renderFolder()
 cloudStatus('Zsynchronizowano · '+projects.length+' proj. · '+new Date().toLocaleTimeString('pl-PL')+(copies?' · Zapisano obie wersje. Sprawdź kopie.':''))
 return
 }
 throw Error()
 }catch(err){cloudStatus('Brak synchronizacji. Sprawdź połączenie, miejsce na urządzeniu i instalację Wirniki-240.sql.')}
 finally{syncing=false;if(again){again=false;syncFolder()}}
}
q('sync').onclick=q('sync2').onclick=syncFolder
if(!syncOwner){q('sync').hidden=q('sync2').hidden=true;cloudStatus('Tryb gościa · zapis tylko na urządzeniu')}
else {syncFolder()}

refresh();choose('line');if(showFolder)folderMode(true)
}
