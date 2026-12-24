(() => {
  const measurementId = 'G-HLTBHYJVXP';
  const storageKey = 'analytics-consent';
  const disableKey = 'ga-disable-' + measurementId;
  const banner = document.getElementById('cookie-banner');
  const settings = document.getElementById('cookie-settings');
  let tagLoaded = false;
  let preference;

  function applyPreference(choice) {
    preference = choice;
    const accepted = choice === 'accepted';
    const showBanner = !accepted && choice !== 'declined';
    banner.hidden = !showBanner;
    settings.setAttribute('aria-expanded', String(showBanner));
    window[disableKey] = !accepted;

    if (!accepted || tagLoaded) return;
    tagLoaded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('js', new Date());
    gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(script);
  }

  function savePreference(choice) {
    const revoked = preference === 'accepted' && choice === 'declined';
    try { localStorage.setItem(storageKey, choice); } catch {}
    applyPreference(choice);
    if (revoked) {
      for (const name of ['_ga', '_ga_' + measurementId.slice(2)]) {
        const expired = name + '=; Max-Age=0; Path=/';
        document.cookie = expired;
        document.cookie = expired + '; Domain=' + location.hostname;
        if (location.hostname.endsWith('.tisza.dev')) {
          document.cookie = expired + '; Domain=tisza.dev';
        }
      }
    }
    settings.focus({preventScroll: true});
  }

  settings.addEventListener('click', () => {
    banner.hidden = false;
    settings.setAttribute('aria-expanded', 'true');
    document.getElementById('cookie-title').focus();
  });
  document.getElementById('cookie-decline').addEventListener('click', () => savePreference('declined'));
  document.getElementById('cookie-accept').addEventListener('click', () => savePreference('accepted'));
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) applyPreference(event.newValue);
  });

  let savedChoice;
  try { savedChoice = localStorage.getItem(storageKey); } catch {}
  settings.hidden = false;
  applyPreference(savedChoice);
})();

(() => {
  const root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(root).getPropertyValue(n).trim();
  document.getElementById('yr').textContent = new Date().getFullYear();

  document.getElementById('theme').addEventListener('click', () => {
    const cur = root.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    root.dataset.theme = cur === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('theme', root.dataset.theme); } catch(e){}
    drawViz(false);
  });

  const nav = document.getElementById('nav'), sheet = document.getElementById('sheet'), mb = document.getElementById('menu'), mi = document.getElementById('mi');
  const onS = () => nav.classList.toggle('scrolled', scrollY > 10 || sheet.classList.contains('open'));
  addEventListener('scroll', onS, {passive:true}); onS();
  const setMenu = open => { sheet.classList.toggle('open', open); sheet.setAttribute('aria-hidden', !open); mb.setAttribute('aria-expanded', open);
    mi.setAttribute('d', open ? 'M6 6l12 12M18 6L6 18' : 'M4 8h16M4 16h16'); document.body.style.overflow = open ? 'hidden' : ''; onS(); };
  mb.addEventListener('click', () => setMenu(!sheet.classList.contains('open')));
  sheet.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }), {threshold:.1, rootMargin:'0px 0px -30px 0px'});
  document.querySelectorAll('.rv').forEach(el => io.observe(el));

  // highlight the menu link for the section in view
  const links = [...document.querySelectorAll('.links-d a')];
  const spy = new IntersectionObserver(es => es.forEach(e => {
    const link = links.find(a => a.hash === '#' + e.target.id);
    if (!link) return;
    link.classList.toggle('on', e.isIntersecting);
    if (e.isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
  }), {rootMargin:'-25% 0px -74% 0px'});
  document.querySelectorAll('main > section[id]').forEach(el => spy.observe(el));

  const rng = s => () => (s = (s*16807) % 2147483647, (s-1)/2147483646);
  const gauss = r => { let u=0,v=0; while(!u) u=r(); while(!v) v=r(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
  const series = (seed,n,starts,vol=.006) => { const r=rng(seed); return starts.map(s0=>{let v=s0,a=[];for(let i=0;i<n;i++){v+=gauss(r)*vol;a.push(v)}return a}); };

  // hero motif: past values on the left, a widening forecast band on the right
  (() => { const fan = document.getElementById('fan'), n = 90, now = .42, [v] = series(11, n, [0], 6);
    const X = i => i/(n-1)*1200, Y = i => 172 - i/n*42 + v[i]*(i/n > now ? .35 : 1) + (i/n > now ? v[Math.floor(n*now)]*.65 : 0);
    const sd = i => 3 + Math.max(0, i/n - now)*62, idx = [...Array(n).keys()];
    const line = pts => pts.map(([x,y],i) => (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1)).join('');
    fan.innerHTML = [1.6,1,.5].map(z => `<path d="${line([...idx.map(i => [X(i), Y(i)-z*sd(i)]), ...[...idx].reverse().map(i => [X(i), Y(i)+z*sd(i)])])}Z"/>`).join('')
      + `<path class="md" d="${line(idx.map(i => [X(i), Y(i)]))}"/>`;
    if (!reduce) fan.classList.add('draw'); })();

  const svg = document.getElementById('vizsvg'), VN = 80, vs = series(23, VN, [0.44, 0.36, 0.13]);
  const hungarian = root.lang === "hu";
  const chartNumber = new Intl.NumberFormat(root.lang, {minimumFractionDigits: 1, maximumFractionDigits: 1});
  function drawViz(animate){
    const t1 = css('--text'), t3 = css('--text-3'), acc = css('--accent');
    const cols = [acc, t1, t3], W=520, H=400, pL=52, pR=78, pT=56, pB=48, today=.7;
    const X = i => pL + i/(VN-1)*(W-pL-pR), Y = v => pT + (1 - v/.6)*(H-pT-pB);
    let o = '';
    [.1,.2,.3,.4,.5].forEach(g => o += `<line x1="${pL}" x2="${W-pR}" y1="${Y(g)}" y2="${Y(g)}" stroke="${t1}" stroke-opacity=".07"/><text x="${pL-10}" y="${Y(g)+4}" text-anchor="end" font-family="Geist Mono,monospace" font-size="11" fill="${t3}">${Math.round(g*100)}%</text>`);
    const tx = X(Math.floor(VN*today));
    o += `<line x1="${tx}" x2="${tx}" y1="${pT-8}" y2="${H-pB}" stroke="${t1}" stroke-opacity=".3" stroke-dasharray="3 4"/>
      <text x="${tx}" y="${H-pB+22}" text-anchor="middle" font-family="Geist Mono,monospace" font-size="11" fill="${t3}">${hungarian ? "MA" : "TODAY"}</text>
      <text x="${W-pR}" y="${H-pB+22}" text-anchor="end" font-family="Geist Mono,monospace" font-size="11" fill="${t3}">${hungarian ? "VÁLASZTÁS" : "ELECTION"}</text>`;
    const r = rng(5);
    vs.forEach((s,k) => {
      const sd = i => .012 + (i/VN>today ? (i/VN-today)*.16 : 0);
      [1.64,1].forEach((z,zi) => { let d=''; for(let i=0;i<VN;i++) d+=(i?'L':'M')+X(i)+','+Y(s[i]+z*sd(i)); for(let i=VN-1;i>=0;i--) d+='L'+X(i)+','+Y(s[i]-z*sd(i));
        o += `<path class="bd" d="${d}Z" fill="${cols[k]}" fill-opacity="${zi?.18:.09}"/>`; });
      for(let i=0;i<VN*today;i+=2) o += `<circle class="pt" cx="${X(i)}" cy="${Y(s[i]+gauss(r)*.022)}" r="2.2" fill="${cols[k]}" fill-opacity=".5"/>`;
      let d=''; for(let i=0;i<VN;i++) d+=(i?'L':'M')+X(i)+','+Y(s[i]);
      o += `<path class="ln" d="${d}" fill="none" stroke="${cols[k]}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
      o += `<text class="lb" x="${W-pR+10}" y="${Y(s[VN-1])+5}" font-family="Geist,sans-serif" font-weight="600" font-size="16" fill="${cols[k]}">${chartNumber.format(s[VN-1]*100)}%</text>`;
    });
    svg.innerHTML = o;
    if (animate && !reduce){
      svg.querySelectorAll('.ln').forEach((p,i) => { const L=p.getTotalLength(); p.style.strokeDasharray=L; p.style.strokeDashoffset=L; p.getBoundingClientRect(); p.style.transition=`stroke-dashoffset 1.8s cubic-bezier(.3,.7,.2,1) ${i*.15}s`; p.style.strokeDashoffset=0; });
      svg.querySelectorAll('.bd,.pt,.lb').forEach(el => { el.style.opacity=0; el.style.transition='opacity 1s ease 1s'; requestAnimationFrame(()=>requestAnimationFrame(()=>el.style.opacity=1)); });
    }
  }
  drawViz(false);
  const vio = new IntersectionObserver(es => { if (es[0].isIntersecting){ drawViz(true); vio.disconnect(); } }, {threshold:.3});
  vio.observe(document.getElementById('viz'));

  (() => { const s = document.getElementById('seats'), total=199, rows=7, cx=120, cy=116, r0=42, r1=110;
    const radii=[...Array(rows)].map((_,i)=>r0+(r1-r0)*i/(rows-1)), sum=radii.reduce((a,b)=>a+b,0); let left=total, pts=[];
    radii.forEach((r,i)=>{ const n=i===rows-1?left:Math.round(total*r/sum); left-=n; for(let j=0;j<n;j++){ const a=Math.PI*(1-j/(n-1)); pts.push({a,x:cx+r*Math.cos(a),y:cy-r*Math.sin(a)}); } });
    pts.sort((p,q)=>q.a-p.a);
    s.innerHTML = pts.map((p,i)=>`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" style="fill:${i<100?'var(--accent)':'var(--text)'};fill-opacity:${i<100?.9:.2}"/>`).join('')
      + `<text x="120" y="112" text-anchor="middle" font-family="Geist,sans-serif" font-weight="600" font-size="24" style="fill:var(--text)">199</text>`; })();
})();
