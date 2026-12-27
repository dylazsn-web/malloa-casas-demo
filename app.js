(function(){
var $=function(s){return document.querySelector(s)},$$=function(s){return [].slice.call(document.querySelectorAll(s))};
var quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
function plata(n){return '$'+String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function contar(el,a,b){
  if(el._id)cancelAnimationFrame(el._id);
  if(quieto){el.textContent=plata(b);return}
  var t0=performance.now();
  (function paso(t){var k=Math.min((t-t0)/550,1);k=1-Math.pow(1-k,3);el.textContent=plata(a+(b-a)*k);if(k<1)el._id=requestAnimationFrame(paso)})(t0);
}


/* primero la portada: el resto de las imágenes se pide cuando la página ya cargó */
var cargada=document.readyState==='complete';
function alCargar(f){if(cargada)f();else addEventListener('load',f)}
function ponerFoto(img,u){if(cargada)img.src=u;else img.dataset.src=u}
alCargar(function(){
  cargada=true;document.documentElement.classList.add('cargada');
  Array.prototype.forEach.call(document.querySelectorAll('img[data-src]'),function(i){i.src=i.dataset.src;i.removeAttribute('data-src')});
});

/* la animación son 40 fotos dibujadas en un lienzo, con los mismos controles que un video */
function secuencia(lienzo){
  var N=60,DUR=2,fotos=[],t=0,raf=0,corre=false,oyen={},pincel=lienzo.getContext('2d');
  function emitir(n){(oyen[n]||[]).forEach(function(f){f()})}
  function pintar(i){var m=fotos[i];if(!m||!m.complete||!m.naturalWidth)return false;pincel.drawImage(m,0,0,lienzo.width,lienzo.height);return true}
  function pedir(){
    if(fotos.length)return;
    for(var i=0;i<N;i++){var m=new Image();m.src='img/bloques/'+(i<10?'0':'')+i+'.jpg';fotos.push(m)}
  }
  alCargar(function(){
    if(window.IntersectionObserver)new IntersectionObserver(function(es,o){if(es[0].isIntersecting){o.disconnect();pedir()}},{rootMargin:'150% 0px'}).observe(lienzo);
    else pedir();
  });
  return {
    duration:DUR,readyState:1,
    get currentTime(){return t},
    set currentTime(v){t=v;if(!pintar(Math.round(v/DUR*(N-1))))pincel.clearRect(0,0,lienzo.width,lienzo.height)},
    get paused(){return !corre},get ended(){return t>=DUR},
    addEventListener:function(n,f){(oyen[n]=oyen[n]||[]).push(f)},
    querySelector:function(){return{addEventListener:function(){}}},
    pause:function(){corre=false;cancelAnimationFrame(raf)},
    play:function(){
      pedir();cancelAnimationFrame(raf);corre=true;t=0;var pedido=null,inicio=null;
      function paso(ahora){
        if(!corre)return;
        if(pedido===null)pedido=ahora;
        if(inicio===null){
          if(!fotos.every(function(m){return m.complete})&&ahora-pedido<1500){raf=requestAnimationFrame(paso);return}
          inicio=ahora;
        }
        t=Math.min((ahora-inicio)/1000,DUR);
        for(var i=Math.min(N-1,Math.floor(t/DUR*N));i>=0;i--)if(pintar(i))break;
        if(t>=DUR){corre=false;emitir('ended');return}
        raf=requestAnimationFrame(paso);
      }
      raf=requestAnimationFrame(paso);emitir('play');
    }
  };
}
/* el armado: se reproduce una vez al llegar y se queda en el final */
var video=secuencia($('#video')),cine=$('#cine'),pasos=$$('#pasos li'),auto=null;
var CORTES=[0,.02,.18,.30,.38,.58,.77,.97];
function marcar(t){
  var p=0;CORTES.forEach(function(v,n){if(t>=v)p=n});
  pasos.forEach(function(e,n){e.classList.toggle('ya',n===p);e.classList.toggle('ok',n<p)});
}
function luces(on){cine.classList.toggle('de-noche',on);$('#dn').setAttribute('aria-pressed',on);$('#dn').textContent=on?'☀ De día':'☾ De noche'}
function fin(){marcar(1);cine.classList.add('listo');clearTimeout(auto)}
function seguir(){marcar(video.duration?video.currentTime/video.duration:0);if(!video.paused&&!video.ended)requestAnimationFrame(seguir)}
function jugar(){
  clearTimeout(auto);luces(false);cine.classList.remove('listo');
  if(video.readyState>0)video.currentTime=0;
  var p=video.play();
  if(p)p.catch(function(){cine.classList.add('listo')});
}
video.addEventListener('play',function(){requestAnimationFrame(seguir)});
video.addEventListener('ended',fin);
video.querySelector('source').addEventListener('error',function(){luces(true);marcar(1)});
$('#otra').addEventListener('click',jugar);
$('#dn').addEventListener('click',function(){clearTimeout(auto);luces(!cine.classList.contains('de-noche'))});
marcar(0);
function alVer(el,parte,fn){
  if(!window.IntersectionObserver){fn();return}
  new IntersectionObserver(function(es,o){if(es[0].isIntersecting){o.disconnect();fn()}},{threshold:parte}).observe(el);
}
/* al llegar bajando, la página se detiene; el siguiente deslizamiento arma la casa y después sigue */
var pieza=$('.pieza'),aviso=$('#desliza'),raiz=document.documentElement,estado='libre',hecho=false,antes=null,salto=0,reloj2=null,ty=null;
function blanco(){return pieza.offsetHeight<=innerHeight-40?pieza:cine}
function centro(){var r=blanco().getBoundingClientRect();return r.top+r.height/2}
function medio(){return innerHeight/2+12}
function frenar(){
  estado='esperando';video.pause();cine.classList.remove('listo');marcar(0);if(video.readyState>0)video.currentTime=0;
  raiz.style.scrollBehavior='auto';scrollBy(0,centro()-medio());raiz.style.overflow='hidden';aviso.hidden=false;
}
function soltar(){
  clearTimeout(reloj2);estado='libre';raiz.style.overflow='';raiz.style.scrollBehavior='';aviso.hidden=true;antes=centro();
}
function armar(){
  estado='armando';hecho=true;aviso.hidden=true;jugar();reloj2=setTimeout(soltar,6000);
}
video.addEventListener('ended',function(){if(estado==='armando')setTimeout(soltar,250)});
function gesto(baja,e){
  if(estado==='libre')return;
  if(estado==='esperando'&&!baja){hecho=true;soltar();return}
  if(e.cancelable)e.preventDefault();
  var t=Date.now(),nuevo=e.type!=="wheel"||t-ultima>180;ultima=t;
  if(estado==="esperando"&&nuevo&&t-llegada>350)armar();
}
var llegada=0,ultima=0;
addEventListener('wheel',function(e){if(estado==='libre'){ultima=Date.now();return}gesto(e.deltaY>0,e)},{passive:false});
addEventListener('touchstart',function(e){ty=e.touches[0].clientY},{passive:true});
addEventListener('touchmove',function(e){if(estado==='libre'||ty===null)return;var d=ty-e.touches[0].clientY;if(Math.abs(d)<12){if(e.cancelable)e.preventDefault();return}gesto(d>0,e)},{passive:false});
addEventListener('keydown',function(e){
  if(estado==='libre')return;
  if(e.key==='Escape'){hecho=true;soltar();return}
  if(["ArrowDown","PageDown","End"," "].indexOf(e.key)>-1)gesto(true,e);
  if(["ArrowUp","PageUp","Home"].indexOf(e.key)>-1)gesto(false,e);
});
document.addEventListener('click',function(e){if(e.target.closest('a[href^="#"]')){salto=Date.now();if(estado!=='libre')soltar()}},true);
if(quieto){luces(true);marcar(1);cine.classList.add('listo')}
else addEventListener('scroll',function(){
  var c=centro(),previo=antes;antes=c;
  if(estado!=='libre')return;
  if(hecho){ /* se puede repetir cuando la sección queda otra vez abajo, fuera de pantalla */
    if(cine.getBoundingClientRect().top>innerHeight){hecho=false;cine.classList.remove('listo');marcar(0);if(video.readyState>0)video.currentTime=0}
    return;
  }
  if(previo===null||Date.now()-salto<1600)return;
  if(previo>medio()&&c<=medio()&&previo-c<innerHeight){llegada=Date.now();frenar()}
},{passive:true});

/* casas decoradas: la del centro nítida, las de los lados difuminadas, en círculo */
var casas=$$('#tira figure'),actual=0,reloj=null;
function ubicar(){
  var n=casas.length;
  casas.forEach(function(f,i){
    var d=(i-actual+n)%n;if(d>n/2)d-=n;
    f.className=d===0?'centro':d===1?'der':d===-1?'izq':d>0?'lejos-der':'lejos-izq';
    f.setAttribute('aria-hidden',d!==0);
    var a=f.querySelector('a');if(a)a.tabIndex=d===0?0:-1;
  });
}
function pasar(d){actual=(actual+d+casas.length)%casas.length;ubicar()}
function andar(){clearInterval(reloj);if(!quieto)reloj=setInterval(function(){pasar(1)},4200)}
$('#antes').addEventListener('click',function(){pasar(-1);andar()});
$('#sigue').addEventListener('click',function(){pasar(1);andar()});
casas.forEach(function(f,i){f.addEventListener('click',function(e){if(i!==actual){e.preventDefault();actual=i;ubicar();andar()}},true)});
var x0=null,tira=$('#tira');
tira.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;clearInterval(reloj)},{passive:true});
tira.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40)pasar(dx<0?1:-1);andar()},{passive:true});
ubicar();andar();
$$('[data-ir]').forEach(function(a){a.addEventListener('click',function(){$('[data-k=modelo] [data-v="'+a.dataset.ir+'"]').click()})});
$('#eq').addEventListener('error',function(){this.parentNode.remove()});

/* configurador */
var M=[{m:'42 m²',c:3600000,b:2800000,l:350000,n:'42'},{m:'54 m²',c:4500000,b:3700000,l:500000,n:'54'},{m:'72 m²',c:6000000,b:5000000,l:600000,n:'72'}];
var E={modelo:1,kit:'completo',forro:'tinglado',noche:false},visto=4500000;
function valor(){var m=M[E.modelo];return (E.kit==='basico'?m.b:m.c)+(E.forro==='media'?m.l:0)}
function foto(){return 'img/'+M[E.modelo].n+'-'+E.kit+'-'+E.forro+'-'+(E.noche?'noche':'dia')+'.jpg'}
function texto(){return M[E.modelo].m+', kit '+(E.kit==='basico'?'básico':'completo')+', '+(E.forro==='media'?'media luna':'tinglado')}
var turno=0;
function cambiarFoto(){
  var hayNoche=E.kit==='completo'&&E.forro==='tinglado';$('#luz').hidden=!hayNoche;
  if(!hayNoche&&E.noche){E.noche=false;$('#luz').setAttribute('aria-pressed','false');$('#luz').textContent='☾ Ver de noche'}
  var yo=++turno,m=new Image(),src=foto();
  m.onload=function(){if(yo!==turno)return;
    var a=$('#marco img.ya'),b=a.id==='va'?$('#vb'):$('#va');
    b.src=src;b.alt=a.alt||b.alt;requestAnimationFrame(function(){b.classList.add('ya');a.classList.remove('ya')})};
  m.src=src;
}
/* planos según sus afiches (planos.py) */
function plano(){
  $('#plano').innerHTML='<img '+(cargada?'src':'data-src')+'="img/plano-'+M[E.modelo].n+'.jpg" alt="Plano de la casa de '+M[E.modelo].m+'">';
}
function actualizar(que){
  var m=M[E.modelo],v=valor();
  contar($('#total'),visto,v);contar($('#bprecio'),visto,v);visto=v;
  $('#desc').textContent=texto().replace(/, kit |, /g,' · ');
  $('#bdesc').textContent=m.m+' '+(E.kit==='basico'?'básico':'completo');
  $('#ahorro').textContent='Ahorra '+plata(m.c-m.b);$('#extra').textContent='+ '+plata(m.l);
  $$('#lista [data-solo]').forEach(function(e){e.classList.toggle('no',E.kit==='basico')});
  $('#lista [data-plano]').classList.toggle('no',E.modelo===0);
    if(que==='modelo'){plano();}
  if(que)cambiarFoto();
  if($('#datos').children.length)ficha();
}
$$('.seg,.pest').forEach(function(s){s.addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;
  var k=s.dataset.k;E[k]=k==='modelo'?+b.dataset.v:b.dataset.v;
  $$('[data-k='+k+'] button').forEach(function(o){o.classList.toggle('on',o===b)});actualizar(k)})});
$('#luz').addEventListener('click',function(){E.noche=!E.noche;this.setAttribute('aria-pressed',E.noche);this.textContent=E.noche?'☀ Ver de día':'☾ Ver de noche';cambiarFoto()});
plano();actualizar();

/* cotización: la página la arma y llega lista a WhatsApp */
function ficha(){
  var m=M[E.modelo];
  var r=$('#fmodelo input[value="'+E.modelo+'"]');if(r)r.checked=true;
  ponerFoto($('#fimg'),foto());
  var filas=[['Modelo',m.m],['Kit',E.kit==='basico'?'Básico':'Completo'],['Forro',E.forro==='media'?'Media luna':'Tinglado'],['Valor sin despacho',plata(valor())]];
  var d=$('#datos');d.textContent='';
  filas.forEach(function(f){var v=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=f[0];b.textContent=f[1];v.appendChild(a);v.appendChild(b);d.appendChild(v)});
}
ficha();
$('#fmodelo').addEventListener('change',function(e){$('[data-k=modelo] [data-v="'+e.target.value+'"]').click()});
/* el botón está gris hasta que esté todo */
function completo(){return !!($('#nombre').value.trim()&&$('#comuna').value.trim()&&$('input[name=terreno]:checked')&&$('input[name=cuando]:checked'))}
function boton(){var ok=completo();$('#fc .wa').classList.toggle('falta-info',!ok);$('#fc .wa').setAttribute('aria-disabled',!ok);if(ok)$('#falta').textContent=''}
$('#fc').addEventListener('input',boton);$('#fc').addEventListener('change',boton);boton();
$('#fc').addEventListener('submit',function(e){
  e.preventDefault();
  var nombre=$('#nombre').value.trim(),comuna=$('#comuna').value.trim(),te=$('input[name=terreno]:checked'),cu=$('input[name=cuando]:checked');
  var falta=!nombre?'su nombre':!comuna?'la comuna':!te?'si tiene terreno':!cu?'para cuándo la quiere':'';
  $('#falta').textContent=falta?'Falta indicar '+falta:'';
  if(falta)return;
  var t=['Hola, quiero cotizar una casa','','Nombre: '+nombre,'Modelo: '+M[E.modelo].m,'Kit: '+(E.kit==='basico'?'Básico':'Completo'),'Forro: '+(E.forro==='media'?'Media luna':'Tinglado'),
    'Valor visto: '+plata(valor())+' (sin despacho)','Terreno: '+te.value,'Comuna: '+comuna,'Plazo: '+cu.value].join('\n');
  (window.__abrir||function(u){location.href=u})('https://wa.me/56988228318?text='+encodeURIComponent(t));
});

/* cómo se compra: un paso a la vez, con pestañas, flechas y dedo */
var laminas=$$('#laminas .lamina'),pest=$$('.tabs button'),paso=0;
function irPaso(n){paso=(n+laminas.length)%laminas.length;laminas.forEach(function(l,i){l.classList.toggle('ya',i===paso)});pest.forEach(function(b,i){b.setAttribute('aria-selected',i===paso)})}
pest.forEach(function(b,i){b.addEventListener('click',function(){irPaso(i)})});
$('#p-antes').addEventListener('click',function(){irPaso(paso-1)});
$('#p-sigue').addEventListener('click',function(){irPaso(paso+1)});
var px=null;$('#laminas').addEventListener('touchstart',function(e){px=e.touches[0].clientX},{passive:true});
$('#laminas').addEventListener('touchend',function(e){if(px===null)return;var d=e.changedTouches[0].clientX-px;px=null;if(Math.abs(d)>40)irPaso(paso+(d<0?1:-1))},{passive:true});

/* barra de cotizar: solo cuando no hay otro precio o formulario a la vista */
function visible(sel,m){var r=$(sel).getBoundingClientRect();return r.top<innerHeight-m&&r.bottom>m}
function barra(){$('#barra').classList.toggle('ya',scrollY>innerHeight*.8&&!visible('.precio',40)&&!visible('#cotizar',120))}
addEventListener('scroll',barra,{passive:true});

/* portada: acercamiento suave mientras se baja */
var fondo=$('#fondo'),enCola=false;
function acercar(){enCola=false;var p=Math.min(Math.max(scrollY/innerHeight,0),1);fondo.style.transform='scale('+(1+p*.22).toFixed(4)+')'}
if(!quieto){addEventListener('scroll',function(){if(!enCola){enCola=true;requestAnimationFrame(acercar)}},{passive:true});acercar()}

/* barra de arriba: transparente sobre la portada, blanca al bajar */
function cabeza(){$('#cab').classList.toggle('blanca',scrollY>40)}
addEventListener('scroll',cabeza,{passive:true});cabeza();
})();
