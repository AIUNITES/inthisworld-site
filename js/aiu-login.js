/**
 * AIUNITES sign-in with an emailed one-time code (Supabase). There are no passwords.
 * The same file is used by every AIUNITES site: change it in all of them together.
 * What people make on a site still lives in their own browser; this only says who they are.
 */
(function () {
  // Both values are public by design. NEVER put a secret or service_role key here.
  const URL_ = 'https://qcmsgdyvarkprmavevzq.supabase.co';
  const KEY = 'sb_publishable_oXJ7R244ZtGaRrTjCLImQw_HwjxcBCo';
  const TOKEN = 'sb-qcmsgdyvarkprmavevzq-auth-token';
  const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
  const SRI = 'sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV';
  const DEMO = ['demo', 'claude', 'explorer'];
  let client = null, loading = null;

  // The library is fetched only when someone actually signs in.
  function connect() {
    if (client) return Promise.resolve(client);
    if (!loading) loading = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = LIB; s.integrity = SRI; s.crossOrigin = 'anonymous';
      s.onload = () => { client = window.supabase.createClient(URL_, KEY); ok(client); };
      s.onerror = () => { loading = null; s.remove(); no(new Error('Failed to fetch')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  async function oldHash(p) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(p + 'aiunites-2026'));
    return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  }

  function explain(err) {
    const code = err && err.code, msg = (err && err.message) || '';
    if (code === 'over_email_send_rate_limit' || (err && err.status === 429)) return 'Too many codes were requested. Wait a minute, then try again.';
    if (code === 'otp_expired' || /expired|invalid/i.test(msg)) return 'That code is wrong or has expired. Check it, or send a new one.';
    if (/fetch|network/i.test(msg)) return 'Could not reach the sign-in service. Check your connection and try again.';
    return msg || 'Something went wrong. Please try again.';
  }

  const CSS = `
    .aiu-login{text-align:left;font-size:1rem;line-height:1.45}
    .aiu-login [hidden]{display:none!important}
    .aiu-login p{margin:0 0 14px;opacity:.85;overflow-wrap:anywhere}
    .aiu-login label{display:block;margin:0 0 6px;font-size:.9rem}
    .aiu-login input:not([type=checkbox]),.aiu-login select{display:block;width:100%;box-sizing:border-box;padding:12px;margin:0 0 14px;border:1px solid rgba(128,128,128,.55);border-radius:8px;background:rgba(128,128,128,.14);color:inherit;font:inherit}
    .aiu-login option{color:#111;background:#fff}
    .aiu-login input.aiu-code{font-size:1.5rem;letter-spacing:.35em;text-align:center}
    .aiu-login .aiu-check{display:flex;gap:10px;align-items:flex-start;margin-bottom:14px}
    .aiu-login .aiu-check input{width:18px;height:18px;flex:none;margin:2px 0 0}
    .aiu-login .aiu-go{display:block;width:100%;padding:12px;border:0;border-radius:8px;background:#6d28d9;color:#fff;font:inherit;font-weight:700;cursor:pointer}
    .aiu-login .aiu-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-top:12px}
    .aiu-login .aiu-link{background:none;border:0;padding:6px 0;color:inherit;font:inherit;font-size:.9rem;text-decoration:underline;cursor:pointer}
    .aiu-login button:disabled{opacity:.55;cursor:default}
    .aiu-login :focus-visible{outline:2px solid #22d3ee;outline-offset:2px}
    .aiu-login a{color:inherit}
    .aiu-login .aiu-msg{padding:10px 12px;border-radius:8px;margin:0 0 14px;font-size:.92rem;background:#7f1d1d;color:#fff}
    .aiu-login .aiu-msg.ok{background:#14532d}`;

  const HTML = `
    <div class="aiu-msg" role="status" aria-live="polite" hidden></div>
    <form data-s="email">
      <p>No password needed. We'll email you a one-time code. New here? This creates your account.</p>
      <label>Email<input type="email" name="email" autocomplete="email" placeholder="you@example.com" required></label>
      <button class="aiu-go">Email me a code</button>
    </form>
    <form data-s="code" hidden>
      <p>We sent a 6-digit code to <b data-to></b>. If it isn't there, look in your spam folder.</p>
      <label>6-digit code<input class="aiu-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]*" maxlength="12" required></label>
      <button class="aiu-go">Sign in</button>
      <div class="aiu-row"><button type="button" class="aiu-link" data-a="again">Send a new code</button><button type="button" class="aiu-link" data-a="change">Use a different email</button></div>
    </form>
    <form data-s="name" hidden>
      <label>Name to show on this site<input name="name" autocomplete="nickname" minlength="2" maxlength="40" required></label>
      <div data-claim hidden>
        <label>Already have work saved in this browser?<select name="old"></select></label>
        <label data-oldpw hidden>Old password for that account<input type="password" name="oldpw" autocomplete="off"></label>
      </div>
      <label class="aiu-check" data-news><input type="checkbox" name="news"><span>Email me news about AIUNITES sites. Optional. <a href="https://aiunites.com/legal.html#privacy" target="_blank" rel="noopener">Privacy</a></span></label>
      <button class="aiu-go">Continue</button>
    </form>
    <p class="aiu-note" style="margin:14px 0 0;font-size:.85rem">Your work is saved in this browser, not online.</p>`;

  const L = {
    /** For sites whose Storage keeps users in an object keyed by username. */
    mapAdapter(S, opts) {
      const read = () => JSON.parse(localStorage.getItem(S.KEYS.USERS) || '{}');
      const write = m => localStorage.setItem(S.KEYS.USERS, JSON.stringify(m));
      return Object.assign({
        usersKey: S.KEYS.USERS,
        all: () => Object.values(read()),
        save(rec) { const m = read(); m[rec.username.toLowerCase()] = rec; write(m); },
        create: d => S.createUser(d),
        setCurrent: rec => S.setCurrentUser(rec.username),
        nameField: 'displayName'
      }, opts || {});
    },

    /** Old accounts: no plain-text password stays in the browser. Keeps a hash only so its owner can claim the account once. */
    async tidy(A) {
      for (const u of A.all()) {
        if (u.password === undefined && !(u.aiuId && u.passwordHash)) continue;
        if (typeof u.password === 'string' && u.password && !u.passwordHash && !u.aiuId && !DEMO.includes(u.username)) u.passwordHash = await oldHash(u.password);
        if (u.aiuId) delete u.passwordHash;
        delete u.password;
        A.save(u);
      }
    },

    hasWork(A, u) {
      if (A.hasWork) return A.hasWork(u);
      return Object.keys(localStorage).some(k => k !== A.usersKey && k !== TOKEN && (localStorage.getItem(k) || '').includes('"' + u.id + '"'));
    },

    claimable(A) {
      return A.all().filter(u => !u.aiuId && u.passwordHash && !DEMO.includes(u.username) && (u.username !== 'admin' || L.hasWork(A, u)));
    },

    freeUsername(A, name, email) {
      let base = (name || email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
      if (base.length < 3) base = (base + 'user').slice(0, 20);
      const taken = new Set(A.all().map(u => u.username.toLowerCase()).concat(DEMO, 'admin'));
      let n = base, i = 2;
      while (taken.has(n)) n = base + i++;
      return n;
    },

    /** Finds or makes this site's local account for the signed-in person. */
    link(A, user, name, claimed) {
      const email = (user.email || '').toLowerCase();
      let rec = L.known(A, user) || claimed;
      if (!rec) rec = A.create({ displayName: name, name, username: L.freeUsername(A, name, email), email });
      rec.aiuId = user.id;
      rec.email = email;
      if (name) rec[A.nameField] = name;
      if (user.app_metadata && user.app_metadata.role === 'admin') rec.isAdmin = true;
      delete rec.password; delete rec.passwordHash;
      A.save(rec);
      A.setCurrent(rec);
      return rec;
    },

    known(A, user) {
      const email = (user.email || '').toLowerCase(), all = A.all();
      return all.find(u => u.aiuId === user.id) || (email && all.find(u => !u.aiuId && !DEMO.includes(u.username) && (u.email || '').toLowerCase() === email)) || null;
    },

    signOut() {
      localStorage.removeItem(TOKEN);
      if (client) client.auth.signOut({ scope: 'local' }).catch(() => {});
    },

    /** Puts the sign-in form inside el. onDone(record) runs once the person is signed in. */
    mount(el, o) {
      if (!el || el.dataset.aiu) return;
      el.dataset.aiu = '1';
      if (!document.getElementById('aiu-login-css')) {
        const st = document.createElement('style'); st.id = 'aiu-login-css'; st.textContent = CSS; document.head.appendChild(st);
      }
      el.classList.add('aiu-login');
      el.innerHTML = HTML;
      const A = o.adapter, $ = q => el.querySelector(q), form = s => $('form[data-s="' + s + '"]');
      const msg = $('.aiu-msg'), again = $('[data-a="again"]');
      let email = '', user = null, timer = null;
      L.tidy(A).catch(e => console.warn('[AIULogin]', e));

      const show = (s, focus) => { ['email', 'code', 'name'].forEach(x => { form(x).hidden = x !== s; }); if (focus) form(s).querySelector('input').focus(); };
      const say = (t, ok) => { msg.hidden = !t; msg.textContent = t || ''; msg.classList.toggle('ok', !!ok); };
      const run = async (btn, work) => {
        say(''); btn.disabled = true;
        try { await work(); } catch (e) { console.warn('[AIULogin]', e); say(explain(e)); }
        finally { if (btn !== again || !timer) btn.disabled = false; }
      };
      const hold = () => { // one code a minute for each address
        let left = 60; clearInterval(timer); again.disabled = true; again.textContent = 'Send a new code (60s)';
        timer = setInterval(() => { left--; again.textContent = left > 0 ? 'Send a new code (' + left + 's)' : 'Send a new code'; if (left <= 0) { clearInterval(timer); timer = null; again.disabled = false; } }, 1000);
      };
      const reset = () => { form('email').reset(); form('code').reset(); form('name').reset(); say(''); show('email'); };
      const done = rec => { reset(); o.onDone(rec); };

      async function afterSignIn(u) {
        user = u; await L.tidy(A);
        const meta = u.user_metadata || {}, rec = L.known(A, u);
        const asked = meta.news_opt_in !== undefined;
        if (rec && asked) return done(L.link(A, u, ''));
        const old = rec ? [] : L.claimable(A), f = form('name');
        f.elements.name.value = (rec && rec[A.nameField]) || meta.display_name || '';
        $('[data-news]').hidden = asked;
        $('[data-claim]').hidden = !old.length;
        const sel = f.elements.old; sel.innerHTML = '';
        sel.add(new Option('No, start fresh', ''));
        old.forEach(x => sel.add(new Option('Yes, bring over "' + x.username + '"', x.username)));
        $('[data-oldpw]').hidden = true;
        if (!rec && !old.length && asked && meta.display_name) return done(L.link(A, u, meta.display_name));
        show('name', true);
      }

      form('email').addEventListener('submit', e => { e.preventDefault(); run(e.target.querySelector('.aiu-go'), async () => {
        email = form('email').elements.email.value.trim().toLowerCase();
        const c = await connect(), s = (await c.auth.getSession()).data.session;
        if (s && (s.user.email || '').toLowerCase() === email) return afterSignIn(s.user);
        const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
        if (error) throw error;
        $('[data-to]').textContent = email; form('code').reset(); show('code', true); hold();
      }); });
      form('code').addEventListener('submit', e => { e.preventDefault(); run(e.target.querySelector('.aiu-go'), async () => {
        const { data, error } = await (await connect()).auth.verifyOtp({ email, token: form('code').elements.code.value.replace(/\D/g, ''), type: 'email' });
        if (error) throw error;
        await afterSignIn(data.session.user);
      }); });
      again.addEventListener('click', () => run(again, async () => {
        const { error } = await (await connect()).auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
        if (error) throw error;
        say('A new code is on its way. Only the newest code works.', true); hold();
      }));
      $('[data-a="change"]').addEventListener('click', () => { say(''); show('email', true); });
      form('name').elements.old.addEventListener('change', e => { $('[data-oldpw]').hidden = !e.target.value; });
      form('name').addEventListener('submit', e => { e.preventDefault(); run(e.target.querySelector('.aiu-go'), async () => {
        const f = form('name').elements, name = f.name.value.trim();
        if (name.length < 2) throw new Error('Please enter a name with at least 2 characters.');
        let claimed = null;
        if (f.old.value) {
          claimed = L.claimable(A).find(u => u.username === f.old.value);
          if (!claimed || claimed.passwordHash !== await oldHash(f.oldpw.value)) throw new Error('That old password does not match. Try again, or choose "No, start fresh".');
        }
        const data = { display_name: name };
        if (!$('[data-news]').hidden) Object.assign(data, { news_opt_in: f.news.checked, news_opt_in_at: new Date().toISOString(), news_opt_in_site: o.site });
        try { const r = await (await connect()).auth.updateUser({ data }); if (r.error) throw r.error; }
        catch (err) { console.warn('[AIULogin] name or news choice not saved online', err); }
        done(L.link(A, user, name, claimed));
      }); });
    }
  };
  window.AIULogin = L;
})();
