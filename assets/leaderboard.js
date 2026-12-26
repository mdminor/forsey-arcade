// Forsey Arcade leaderboards: shared top-25 boards stored in Supabase.
// Used by the landing page (as assets/leaderboard.js) and inlined into each game.
const LB = (() => {
  const URL_ = 'https://ezrkozlbyrdtybjzziyd.supabase.co/rest/v1';
  const KEY = 'sb_publishable_9_G6xjwS61mCis4IWMQ5xA_1cffDwap';
  const H = { apikey: KEY };
  const TITLES = { 'forsey-drop': 'Forsey Drop', 'forsey-boost': 'Forsey Boost', 'boardroom-blast': 'Boardroom Blast', 'super-snap-brothers': 'Super Snap Brothers' };

  // ---- name rules: up to 20 letters, numbers, spaces and . ' _ - ; a small filter for obvious bad words ----
  const SUB = ['fuck', 'shit', 'bitch', 'cunt', 'pussy', 'nigg', 'whore', 'slut', 'penis', 'vagin', 'porn', 'nazi', 'twat', 'wank', 'asshole', 'dildo', 'retard', 'faggot', 'bastard', 'boner'];
  const WORD = ['ass', 'cum', 'sex', 'tit', 'tits', 'fag', 'dick', 'cock', 'rape', 'anal', 'hoe', 'damn', 'piss', 'kkk', 'hitler'];
  const norm = s => s.toLowerCase().replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't');
  function check(raw) {
    const name = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!name) return { err: 'Type a name first.' };
    if (name.length > 20) return { err: 'Keep it to 20 characters.' };
    if (!/^[A-Za-z0-9 .'_-]+$/.test(name)) return { err: 'Letters, numbers, spaces and . \' _ - only.' };
    const n = norm(name), squashed = n.replace(/[^a-z]/g, ''), words = n.split(/[^a-z]+/).filter(Boolean);
    if (SUB.some(w => squashed.includes(w)) || WORD.some(w => words.includes(w) || squashed === w)) return { err: 'Let’s keep it work-friendly. Try another name.' };
    return { name };
  }
  const saved = { get() { try { return localStorage.getItem('arcade.name') || ''; } catch (e) { return ''; } }, set(v) { try { localStorage.setItem('arcade.name', v); } catch (e) {} } };

  // ---- data ----
  async function top(game, n = 25) {
    const r = await fetch(`${URL_}/leaderboard?game=eq.${game}&select=name,score,level&order=score.desc,first_played.asc&limit=${n}`, { headers: H });
    if (!r.ok) throw new Error('top ' + r.status); return r.json();
  }
  async function count(game, above) {
    const q = above == null ? '' : `&score=gt.${above}`;
    const r = await fetch(`${URL_}/leaderboard?game=eq.${game}${q}&select=game`, { headers: { ...H, Prefer: 'count=exact', Range: '0-0' } });
    if (!r.ok && r.status !== 206) throw new Error('count ' + r.status);
    const cr = r.headers.get('content-range') || ''; const n = parseInt(cr.split('/')[1], 10); return isNaN(n) ? 0 : n;
  }
  async function submit(game, name, score, level) {
    const r = await fetch(`${URL_}/scores`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ game, name, score: Math.round(score), level }) });
    if (!r.ok) { let body = ''; try { body = await r.text(); } catch (e) {} const err = new Error('post ' + r.status); err.status = r.status; err.body = body; throw err; }
  }

  // ---- UI (styles are injected so every page gets the same board) ----
  const css = `
.lb-modal{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,10,20,.72);font-family:inherit;opacity:0;pointer-events:none;transition:opacity .2s}
.lb-modal.on{opacity:1;pointer-events:auto}
.lb-box{width:100%;max-width:420px;max-height:88vh;display:flex;flex-direction:column;background:#141B2E;color:#fff;border:3px solid var(--lb-accent,#FFC83D);border-radius:24px;box-shadow:0 0 40px rgba(0,0,0,.5);overflow:hidden}
.lb-head{padding:18px 20px 12px;text-align:center;border-bottom:1px solid rgba(255,255,255,.12)}
.lb-head small{display:block;font-size:12px;letter-spacing:3px;text-transform:uppercase;opacity:.7;font-weight:700}
.lb-head b{display:block;font-size:26px;line-height:1.1;margin-top:4px;color:var(--lb-accent,#FFC83D)}
.lb-list{overflow-y:auto;padding:8px 12px;flex:1;-webkit-overflow-scrolling:touch}
.lb-row{display:grid;grid-template-columns:34px minmax(0,1fr) auto 44px;gap:8px;align-items:center;padding:9px 8px;border-radius:12px;font-size:17px}
.lb-row:nth-child(odd){background:rgba(255,255,255,.05)}
.lb-row .r{font-weight:800;text-align:center;opacity:.8}
.lb-row .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.lb-row .s{font-weight:800;font-variant-numeric:tabular-nums}
.lb-row .l{font-size:12px;opacity:.6;text-align:right;font-weight:700}
.lb-row.top1 .r,.lb-row.top2 .r,.lb-row.top3 .r{font-size:20px;opacity:1}
.lb-row.me{background:var(--lb-accent,#FFC83D)!important;color:#141B2E}
.lb-row.me .l{opacity:.8}
.lb-msg{padding:28px 16px;text-align:center;opacity:.8;font-size:16px;line-height:1.4}
.lb-foot{padding:12px;border-top:1px solid rgba(255,255,255,.12);text-align:center}
.lb-foot button{font:inherit;font-weight:800;font-size:18px;padding:10px 28px;border-radius:14px;border:0;background:var(--lb-accent,#FFC83D);color:#141B2E;cursor:pointer}
.lb-post{margin-top:16px;text-align:center}
.lb-post .row{display:flex;gap:8px}
.lb-post input{flex:1;min-width:0;font:inherit;font-size:24px;font-weight:700;padding:10px 14px;border-radius:14px;border:3px solid currentColor;background:#fff;color:#141B2E;-webkit-user-select:text;user-select:text}
.lb-post button{font:inherit;font-size:22px;font-weight:800;padding:10px 16px;border-radius:14px;border:0;background:var(--lb-accent,#FFC83D);color:#141B2E;cursor:pointer;white-space:nowrap}
.lb-post button:disabled{opacity:.5}
.lb-post .st{font-size:17px;font-weight:600;margin-top:8px;min-height:22px;line-height:1.3}
.lb-post .see{background:none;border:0;color:inherit;text-decoration:underline;font:inherit;font-size:17px;font-weight:700;margin-top:4px;cursor:pointer;padding:4px}
`;
  let modal = null;
  function ensure() {
    if (modal) return modal;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    modal = document.createElement('div'); modal.className = 'lb-modal';
    modal.innerHTML = '<div class="lb-box"><div class="lb-head"><small>Top 25</small><b></b></div><div class="lb-list"></div><div class="lb-foot"><button type="button">Close</button></div></div>';
    document.body.appendChild(modal);
    const close = () => modal.classList.remove('on');
    modal.querySelector('.lb-foot button').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    ['pointerdown', 'touchstart', 'keydown'].forEach(t => modal.addEventListener(t, e => e.stopPropagation()));
    return modal;
  }
  const fmt = n => Number(n).toLocaleString();
  const MAXL = { 'forsey-drop': 7, 'forsey-boost': 5, 'boardroom-blast': 9 };
  const lvl = (game, l) => l == null ? '' : l >= (MAXL[game] || 5) ? 'MAX' : 'L' + l;
  async function openBoard(game, opts = {}) {
    const m = ensure(); if (opts.accent) m.style.setProperty('--lb-accent', opts.accent);
    m.querySelector('.lb-head b').textContent = opts.title || TITLES[game] || game;
    const list = m.querySelector('.lb-list'); list.innerHTML = '<div class="lb-msg">Loading…</div>'; m.classList.add('on');
    try {
      const rows = await top(game, 25);
      if (!rows.length) { list.innerHTML = '<div class="lb-msg">No scores yet. Be the first on the board!</div>'; return; }
      list.innerHTML = '';
      const me = (opts.me || saved.get()).toLowerCase();
      rows.forEach((r, i) => {
        const d = document.createElement('div'); d.className = 'lb-row' + (i < 3 ? ' top' + (i + 1) : '') + (me && r.name.toLowerCase() === me ? ' me' : '');
        const cells = [i < 3 ? ['🥇', '🥈', '🥉'][i] : String(i + 1), r.name, fmt(r.score), lvl(game, r.level)];
        ['r', 'n', 's', 'l'].forEach((c, k) => { const s = document.createElement('span'); s.className = c; s.textContent = cells[k]; d.appendChild(s); });
        list.appendChild(d);
      });
      const mine = list.querySelector('.me'); if (mine) mine.scrollIntoView({ block: 'center' });
    } catch (e) { list.innerHTML = '<div class="lb-msg">The leaderboard can’t be reached right now. Check your connection and try again.</div>'; }
  }
  // the "post your score" box shown at the end of a run
  function mountPost(el, o) {
    if (!el) return; ensure(); el.className = 'lb-post'; el.style.setProperty('--lb-accent', o.accent || '#FFC83D');
    el.innerHTML = '<div class="row"><input maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="send" placeholder="Your name" aria-label="Your name for the leaderboard"><button type="button">POST</button></div><div class="st"></div><button type="button" class="see">See the top 25</button>';
    const inp = el.querySelector('input'), btn = el.querySelector('.row button'), st = el.querySelector('.st');
    inp.value = saved.get(); st.textContent = o.score > 0 ? `Post ${fmt(o.score)} to the leaderboard?` : 'Score some points to get on the board.';
    if (!(o.score > 0)) { inp.disabled = btn.disabled = true; }
    ['pointerdown', 'touchstart', 'keydown'].forEach(t => el.addEventListener(t, e => e.stopPropagation()));
    const go = async () => {
      const c = check(inp.value); if (c.err) { st.textContent = c.err; return; }
      btn.disabled = inp.disabled = true; st.textContent = 'Posting…'; saved.set(c.name);
      try {
        await submit(o.game, c.name, o.score, o.level);
        const [above, total] = await Promise.all([count(o.game, o.score), count(o.game)]);
        const rank = above + 1;
        st.textContent = rank <= 25 ? `You’re #${rank} of ${fmt(total)} on the board!` : `You’re #${fmt(rank)} of ${fmt(total)}. Top 25 needs more!`;
        o.onPosted && o.onPosted(rank);
      } catch (e) {
        btn.disabled = inp.disabled = false; const b = (e && e.body) || '';
        st.textContent = /scores_name_check/.test(b) ? 'The leaderboard turned down that name. It may be too long for the board right now; try 12 characters or fewer.'
          : /plausible_score/.test(b) ? 'The leaderboard turned down that score: it’s above the limit the board allows.'
          : e && e.status ? `The leaderboard said no (error ${e.status}). Try again in a moment.`
          : 'Couldn’t reach the leaderboard. Check your connection and try again.';
      }
    };
    btn.addEventListener('click', go); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    el.querySelector('.see').addEventListener('click', () => openBoard(o.game, { accent: o.accent, me: inp.value }));
  }
  return { top, count, submit, check, openBoard, mountPost, TITLES };
})();
