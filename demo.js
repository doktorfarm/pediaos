/* Zachowanie prototypu: wybór choroby, przebieg alarmu, dwie wersje wyniku, kopiowanie adresu.
   Teksty pochodzą z copy.json. Animacje dokłada osobny plik; stan jest w atrybutach data-*. */
const T={
 "people": {
  "szkola": {
   "waiting": "Alarm czeka na nią",
   "claimed": "Przejęła alarm",
   "missed": "Nie odpowiedziała",
   "nocontact": "Nie ma kontaktu z dzieckiem",
   "contact": "Ma kontakt z dzieckiem"
  },
  "mama": {
   "idle": "Widzi alarm, jest następna",
   "waiting": "Alarm czeka na nią",
   "claimed": "Przejęła alarm",
   "missed": "Nie odpowiedziała",
   "nocontact": "Nie ma kontaktu z dzieckiem",
   "contact": "Ma kontakt z dzieckiem",
   "informed": "Widzi, kto ma kontakt"
  },
  "dyzur": {
   "idle": "Dostanie alarm na końcu",
   "waiting": "Alarm czeka na dyżur",
   "claimed": "Przejął alarm",
   "missed": "Nie odpowiedział",
   "nocontact": "Nie ma kontaktu z dzieckiem",
   "contact": "Ma kontakt z dzieckiem",
   "informed": "Nie był potrzebny"
  }
 },
 "status": {
  "wait-szkola": "Alarm widać w szkole i na telefonie mamy. Najpierw czeka na opiekunkę.",
  "claimed-szkola": "Opiekunka wzięła alarm na siebie. To jeszcze nie znaczy, że jest przy dziecku.",
  "contact-szkola": "Opiekunka ma kontakt z dzieckiem. Mama widzi to u siebie i nie musi obdzwaniać szkoły.",
  "wait-mama": "Teraz alarm czeka na mamę.",
  "claimed-mama": "Mama wzięła alarm na siebie. Teraz próbuje skontaktować się z dzieckiem.",
  "contact-mama": "Mama ma kontakt z dzieckiem. Alarm nie idzie dalej.",
  "wait-dyzur": "Szkoła i mama nie mają kontaktu z dzieckiem. Alarm czeka na dyżur.",
  "claimed-dyzur": "Dyżur wziął alarm na siebie. Teraz próbuje skontaktować się z dzieckiem.",
  "contact-dyzur": "Dyżur ma kontakt z dzieckiem. Mama i szkoła to widzą.",
  "open": "Nikt nie ma kontaktu z dzieckiem, więc sprawa zostaje otwarta. System powiadamia wszystkich jeszcze raz."
 },
 "buttons": {
  "wait-szkola": [
   "Opiekunka odpowiada",
   "Opiekunka nie odpowiada"
  ],
  "claimed-szkola": [
   "Ma kontakt z dzieckiem",
   "Nie ma kontaktu"
  ],
  "wait-mama": [
   "Mama odpowiada",
   "Mama nie odpowiada"
  ],
  "claimed-mama": [
   "Ma kontakt z dzieckiem",
   "Nie ma kontaktu"
  ],
  "wait-dyzur": [
   "Dyżur odpowiada",
   "Dyżur nie odpowiada"
  ],
  "claimed-dyzur": [
   "Ma kontakt z dzieckiem",
   "Nie ma kontaktu"
  ],
  "end": "Od początku"
 },
 "live": {
  "lab": "Pokazano wersję dla lekarza",
  "rodzic": "Pokazano wersję dla rodzica"
 }
};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];

// Wybór choroby
const hero=$('#hero'),rows=$$('.row');
rows.forEach(d=>d.addEventListener('toggle',()=>{
  if(d.open)rows.forEach(o=>{if(o!==d)o.open=false});
  const on=rows.find(r=>r.open);
  if(on)hero.dataset.choice=on.dataset.id;else delete hero.dataset.choice;
}));
$$('.row-answer .btn').forEach(a=>a.addEventListener('click',()=>$(a.hash+' h2').focus({preventScroll:true})));

// Alarm
{const box=$('#alarm'),order=['szkola','mama','dyzur'],btn=$$('.acts button',box);let state='wait-szkola',out={};
 const render=()=>{
  const [kind,who]=state.split('-'),at=who?order.indexOf(who):3;
  box.dataset.state=state;box.style.setProperty('--at',Math.min(at,2));
  order.forEach((id,i)=>{
    const key=i<at?out[id]:i>at?(kind==='contact'?'informed':'idle'):{wait:'waiting',claimed:'claimed',contact:'contact'}[kind];
    const li=$(`[data-person=${id}]`,box);li.dataset.row=key;
    $('use',li).setAttribute('href','#i-'+key);$('.row-text',li).textContent=T.people[id][key];
  });
  $('.status',box).textContent=T.status[state];
  const l=T.buttons[state]||[T.buttons.end];
  if(!l[1]&&document.activeElement===btn[1])btn[0].focus();
  btn[0].textContent=l[0];btn[1].textContent=l[1]||'';btn[1].hidden=!l[1];
 };
 btn[0].onclick=()=>{const [k,w]=state.split('-');if(k==='wait')state='claimed-'+w;else if(k==='claimed')state='contact-'+w;else{state='wait-szkola';out={}}render()};
 btn[1].onclick=()=>{const [k,w]=state.split('-');out[w]=k==='wait'?'missed':'nocontact';const n=order[order.indexOf(w)+1];state=n?'wait-'+n:'open';render()};
 btn.forEach(b=>b.hidden=false);render();}

// Wynik w dwóch językach
{const p=$('#wynik');$$('input',p).forEach(i=>i.addEventListener('change',()=>{p.dataset.lang=i.value;$('[role=status]',p).textContent=T.live[i.value]}));
 $('input[value=lab]',p).checked=true;}

// Kopiowanie adresu
{const b=$('#kopiuj'),idle=b.textContent,s=$('.copy [role=status]');
 if(navigator.clipboard){b.hidden=false;b.onclick=async()=>{
  try{await navigator.clipboard.writeText($('.mail').textContent);b.textContent=s.textContent=b.dataset.done;s.className='sr'}
  catch{s.className='';s.textContent=b.dataset.error}
  setTimeout(()=>{b.textContent=idle;if(s.className)s.textContent=''},2000)}}}
