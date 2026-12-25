// Interaktywny przykład: jedna choroba w czterech momentach, widziana z domu i z gabinetu.
{
  // [godziny od wtorku 18:00, temperatura]
  const temps = [[0, 38.2], [2.5, 38.6], [4.5, 37.6], [8.2, 38.4], [10.5, 37.3], [13.5, 38.3], [15.5, 37.4]];

  // Wykres rysuje pierwszych n pomiarów, na stałej osi czasu do wizyty (18,3 h).
  const chart = (n, w) => {
    const h = 190, x = t => 12 + t / 18.3 * (w - 66), y = c => 24 + (39 - c) / 2 * 118;
    const seen = temps.slice(0, n), last = seen[n - 1];
    const label = `Temperatura, liczba pomiarów: ${n}. Ostatni pomiar ${String(last[1]).replace('.', ',')} °C.`;
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">
      ${[37, 38, 39].map(c => `<path d="M0 ${y(c)}H${w - 44}" stroke="${c === 38 ? 'var(--hot)' : 'var(--rule)'}" ${c === 38 ? 'stroke-dasharray="4 5"' : ''}/><text x="${w}" y="${y(c) + 5}" text-anchor="end">${c} °C</text>`).join('')}
      <path d="M${seen.map(p => x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--hot)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${seen.map((p, i) => `<circle cx="${x(p[0]).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="${i === n - 1 ? 7 : 4.5}" fill="${i === n - 1 ? 'var(--hot)' : '#fff'}" stroke="var(--hot)" stroke-width="2.5"/>`).join('')}
      ${[[0, '18:00'], [6, '0:00'], [12, '6:00'], [18.3, '12:20']].map(([t, s], i) => `<text x="${i ? x(t) : 0}" y="${h - 6}" text-anchor="${i ? 'middle' : 'start'}">${s}</text>`).join('')}
    </svg>`;
  };
  const rows = list => `<dl>${list.map(([a, b, on]) => `<div${on ? ' class="on"' : ''}><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;

  const steps = [
    {
      home: `<h3>Zosia ma 38,2 °C</h3><p>Mama zapisuje pierwszy pomiar. Zajmuje to kilka sekund.</p>${chart(1, 320)}<div class="act">Dodaj pomiar</div>`,
      clinic: `<h3>Gabinet nic jeszcze nie widzi</h3><p>Mama nie umówiła wizyty ani niczego nie udostępniła. Pomiar zostaje w jej telefonie.</p>${rows([['12:00', 'Tymon, 2 lata, kaszel od 10 dni'], ['12:20', 'Wolny termin'], ['12:40', 'Maja, 9 lat, astma, kontrola']])}`
    },
    {
      home: `<h3>Pokaż Zosię lekarzowi dzisiaj</h3><p class="say">Płacze i trzyma się za prawe ucho. Od wczoraj ma gorączkę.</p><small>To wskazówka, nie diagnoza. Wynika z bólu ucha i gorączki, która wraca.</small><small>Najbliższy termin: dziś, 12:20, dr Anna Maj.</small><div class="act">Umów i udostępnij pomiary</div>`,
      clinic: `<h3>Na 12:20 zapisuje się Zosia</h3><p>Razem z wizytą przychodzi opis mamy i pomiary z całej nocy.</p>${rows([['12:00', 'Tymon, 2 lata, kaszel od 10 dni'], ['12:20', 'Zosia, 4 lata, gorączka i ból ucha', 1], ['12:40', 'Maja, 9 lat, astma, kontrola']])}<small>Mama udostępniła dane na potrzeby tej wizyty.</small>`
    },
    {
      home: `<h3>Jesteście w gabinecie</h3><p>Dr Maj widzi już wszystkie pomiary. Nie trzeba odtwarzać nocy z pamięci.</p>${chart(7, 320)}`,
      clinic: `<h3>Zosia, 4 lata 2 miesiące</h3><p>Gorączka od wczoraj, najwyżej 38,6 °C. W badaniu zapalenie prawego ucha, bez wycieku.</p>${chart(7, 560)}<div class="act">Zobacz zalecenia i źródła</div>`
    },
    {
      home: `<h3>Plan od dr Maj</h3><p>Zosia ma zapalenie prawego ucha. Na razie obserwujemy.</p>${rows([['Czwartek', 'Krótkie pytanie, jak czuje się Zosia'], ['Piątek', 'Kontrola w gabinecie o 12:20']])}<div class="act">Napisz do przychodni</div>`,
      clinic: `<h3>Plan zatwierdzony o 12:41</h3><p>Dr Maj wybrała obserwację i kontrolę po dwóch dniach. Mama dostała plan, zanim wyszła z przychodni.</p>${rows([['Czwartek', 'Odpowiedź mamy trafi do dr Maj'], ['Piątek', 'Kontrola o 12:20, termin zarezerwowany', 1]])}<small>W karcie zostaje rozpoznanie, decyzja i źródło, na którym się oparła.</small>`
    }
  ];

  const tabs = [...document.querySelectorAll('.steps button')];
  const show = i => {
    tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    document.getElementById('home').innerHTML = steps[i].home;
    document.getElementById('clinic').innerHTML = steps[i].clinic;
    document.getElementById('duo').setAttribute('aria-labelledby', tabs[i].id);
  };
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => show(i));
    b.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = (i + d + tabs.length) % tabs.length;
      show(n);
      tabs[n].focus();
    });
  });
  show(1);
}
