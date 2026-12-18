// PLO двигател (Pot-Limit Omaha Sit & Go): правила, оценка на ръцете, шанс по Монте Карло, бот v0.
// Чист JS без DOM; ползва се и от страницата, и от Web Worker. Картите са числа 0..51: ранг = c >> 2 (0 = 2 … 12 = A), боя = c & 3.
export const PLO = (() => {
  const RANKS = '23456789TJQKA';
  const SUITS = '\u2660\u2665\u2666\u2663';
  const CAT = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
  const LEVELS = [[10, 20], [15, 30], [25, 50], [40, 80], [60, 120], [80, 160], [100, 200], [150, 300], [200, 400], [300, 600], [400, 800], [600, 1200], [800, 1600], [1000, 2000]];
  const PERSONAS = {
    red:    { name: 'Red',    style: 'maniac',               loose: 0.08,  aggr: 0.75, bluff: 0.30, callK: 0.85 },
    orange: { name: 'Orange', style: 'loose-aggressive',     loose: 0.04,  aggr: 0.60, bluff: 0.18, callK: 0.95 },
    yellow: { name: 'Yellow', style: 'balanced',             loose: 0.0,   aggr: 0.45, bluff: 0.10, callK: 1.0 },
    green:  { name: 'Green',  style: 'tight-aggressive',     loose: -0.03, aggr: 0.70, bluff: 0.08, callK: 1.05 },
    blue:   { name: 'Blue',   style: 'passive caller',       loose: 0.03,  aggr: 0.15, bluff: 0.03, callK: 0.75 },
    violet: { name: 'Violet', style: 'rock',                 loose: -0.07, aggr: 0.40, bluff: 0.02, callK: 1.15 },
  };
  const DIFF = { easy: { samples: 90, noise: 0.09 }, normal: { samples: 260, noise: 0.04 }, hard: { samples: 600, noise: 0 } };
  const HOLE2 = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  const BOARD3 = [[0, 1, 2], [0, 1, 3], [0, 1, 4], [0, 2, 3], [0, 2, 4], [0, 3, 4], [1, 2, 3], [1, 2, 4], [1, 3, 4], [2, 3, 4]];

  const cardStr = c => RANKS[c >> 2] + SUITS[c & 3];

  // 5-card evaluation: higher is better. Value = cat * 16^5 + kickers (straights: cat * 16^5 + top card).
  const cnt = new Int8Array(13);
  function eval5(a, b, c, d, e) {
    cnt.fill(0);
    cnt[a >> 2]++; cnt[b >> 2]++; cnt[c >> 2]++; cnt[d >> 2]++; cnt[e >> 2]++;
    const flush = ((a & 3) === (b & 3)) && ((a & 3) === (c & 3)) && ((a & 3) === (d & 3)) && ((a & 3) === (e & 3));
    const mask = (1 << (a >> 2)) | (1 << (b >> 2)) | (1 << (c >> 2)) | (1 << (d >> 2)) | (1 << (e >> 2));
    let straightHi = -1;
    if (popcount(mask) === 5) {
      const hi = 31 - Math.clz32(mask), lo = 31 - Math.clz32(mask & -mask);
      if (hi - lo === 4) straightHi = hi;
      else if (mask === 0b1000000001111) straightHi = 3; // A-2-3-4-5
    }
    if (straightHi >= 0) return ((flush ? 8 : 4) << 20) | straightHi;
    let v = 0, top = 0, second = 0, n = 0;
    for (let k = 4; k >= 1; k--) for (let r = 12; r >= 0; r--) if (cnt[r] === k) {
      if (n === 0) top = k; else if (n === 1) second = k;
      v = v * 16 + r; n++;
    }
    for (; n < 5; n++) v *= 16;
    let cat;
    if (top === 4) cat = 7;
    else if (top === 3 && second === 2) cat = 6;
    else if (flush) cat = 5;
    else if (top === 3) cat = 3;
    else if (top === 2 && second === 2) cat = 2;
    else if (top === 2) cat = 1;
    else cat = 0;
    return cat * 1048576 + v;
  }
  function popcount(m) { let n = 0; while (m) { m &= m - 1; n++; } return n; }

  // Omaha: exactly 2 from hole + 3 from board. board length 5.
  function omaha(h, b, o = 0) {
    let best = -1;
    for (let p = 0; p < 6; p++) {
      const x = h[o + HOLE2[p][0]], y = h[o + HOLE2[p][1]];
      for (let q = 0; q < 10; q++) {
        const t = BOARD3[q];
        const v = eval5(x, y, b[t[0]], b[t[1]], b[t[2]]);
        if (v > best) best = v;
      }
    }
    return best;
  }
  // Straights return cat<<20 | hi, others use cat*16^5 + kickers. 16^5 = 1<<20, so both share one scale.
  const category = v => Math.floor(v / (1 << 20));
  const handName = v => CAT[category(v)];

  function shuffle(a, rnd = Math.random) {
    for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Monte Carlo equity of hero vs nOpp random hands; ties split.
  function equity(hole, board, nOpp, samples, rnd = Math.random) {
    const used = new Set([...hole, ...board]);
    const rest = []; for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
    const need = 5 - board.length;
    let win = 0;
    const bd = board.slice();
    for (let s = 0; s < samples; s++) {
      // partial Fisher-Yates for the cards we need
      const take = nOpp * 4 + need;
      for (let i = 0; i < take; i++) { const j = i + ((rnd() * (rest.length - i)) | 0); const t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
      bd.length = board.length;
      for (let i = 0; i < need; i++) bd.push(rest[nOpp * 4 + i]);
      const me = omaha(hole, bd);
      let better = false, ties = 0;
      for (let o = 0; o < nOpp; o++) {
        const v = omaha(rest, bd, o * 4);
        if (v > me) { better = true; break; }
        if (v === me) ties++;
      }
      if (!better) win += 1 / (ties + 1);
    }
    return win / samples;
  }

  // ---------- Tournament state ----------
  function newTournament({ humanName = 'You', seats, chips = 1500, handsPerLevel = 8, difficulty = 'normal' } = {}) {
    const players = seats.map((p, i) => ({ id: i, name: p.name, persona: p.persona || null, human: !!p.human, chips, hole: [], folded: false, allin: false, bet: 0, total: 0, acted: false, out: false, place: 0, lastAction: '' }));
    return { players, button: -1, level: 0, handNo: 0, handsPerLevel, difficulty, board: [], deck: [], street: 0, toAct: -1, curBet: 0, lastRaise: 0, handOver: true, finished: false, log: [], hands: [], cur: null, winners: [] };
  }
  const alive = s => s.players.filter(p => !p.out);
  const nextSeat = (s, i, pred) => { const n = s.players.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (pred(s.players[j])) return j; } return -1; };
  const blinds = s => LEVELS[Math.min(s.level, LEVELS.length - 1)];
  const pot = s => s.players.reduce((a, p) => a + p.total, 0);

  function put(s, p, amt) {
    amt = Math.min(amt, p.chips);
    p.chips -= amt; p.bet += amt; p.total += amt;
    if (p.chips === 0) p.allin = true;
    return amt;
  }
  function say(s, text) { s.log.push(text); if (s.log.length > 200) s.log.shift(); }

  function startHand(s, rnd = Math.random) {
    const live = alive(s);
    if (live.length < 2) { s.finished = true; return; }
    s.handNo++;
    if (s.handNo > 1 && (s.handNo - 1) % s.handsPerLevel === 0) { s.level++; say(s, `New blinds: ${blinds(s)[0]}/${blinds(s)[1]}`); }
    for (const p of s.players) Object.assign(p, { hole: [], folded: p.out, allin: false, bet: 0, total: 0, acted: false, lastAction: '' });
    s.button = nextSeat(s, s.button < 0 ? s.players.length - 1 : s.button, p => !p.out);
    s.deck = shuffle([...Array(52).keys()], rnd);
    s.board = []; s.street = 0; s.handOver = false; s.winners = [];
    for (let r = 0; r < 4; r++) for (const p of s.players) if (!p.out) p.hole.push(s.deck.pop());
    const [sbv, bbv] = blinds(s);
    let sbi, bbi;
    if (live.length === 2) { sbi = s.button; bbi = nextSeat(s, sbi, p => !p.out); }
    else { sbi = nextSeat(s, s.button, p => !p.out); bbi = nextSeat(s, sbi, p => !p.out); }
    const sbPaid = put(s, s.players[sbi], sbv), bbPaid = put(s, s.players[bbi], bbv);
    s.curBet = Math.max(sbPaid, bbPaid, bbv); s.lastRaise = bbv;
    s.cur = { n: s.handNo, blinds: [sbv, bbv], button: s.button, players: s.players.filter(p => !p.out).map(p => ({ seat: p.id, name: p.name, persona: p.persona, stack: p.chips + p.total, hole: p.hole.map(cardStr) })), actions: [{ street: 'preflop', seat: sbi, type: 'sb', amount: sbPaid }, { street: 'preflop', seat: bbi, type: 'bb', amount: bbPaid }], board: [], result: [] };
    say(s, `Hand #${s.handNo} · blinds ${sbv}/${bbv}`);
    s.toAct = nextSeat(s, bbi, canAct);
    if (s.toAct < 0 || !needsAction(s, s.players[s.toAct])) endStreet(s);
  }
  const canAct = p => !p.out && !p.folded && !p.allin;
  const needsAction = (s, p) => canAct(p) && (!p.acted || p.bet < s.curBet);

  function legal(s, i = s.toAct) {
    const p = s.players[i];
    const toCall = Math.min(s.curBet - p.bet, p.chips);
    const potAfterCall = pot(s) + (s.curBet - p.bet);
    const maxTo = Math.min(p.bet + p.chips, s.curBet + potAfterCall);
    const minTo = Math.min(p.bet + p.chips, s.curBet + Math.max(s.lastRaise, blinds(s)[1]));
    const othersCanAct = s.players.some(q => q !== p && canAct(q));
    const canRaise = p.chips > toCall && maxTo > s.curBet && (othersCanAct || s.players.some(q => q !== p && !q.folded && !q.out && q.bet > s.curBet));
    return { toCall, canCheck: toCall === 0, minTo, maxTo, canRaise: canRaise && othersCanAct };
  }

  const STREETS = ['preflop', 'flop', 'turn', 'river'];
  function act(s, a) {
    const i = s.toAct, p = s.players[i], L = legal(s, i);
    let rec = { street: STREETS[s.street], seat: i, type: a.type, amount: 0 };
    if (a.type === 'fold') { p.folded = true; p.lastAction = 'Fold'; say(s, `${p.name}: fold`); }
    else if (a.type === 'check' || (a.type === 'call' && L.toCall === 0)) { rec.type = 'check'; p.lastAction = 'Check'; say(s, `${p.name}: check`); }
    else if (a.type === 'call' || !L.canRaise) { const v = put(s, p, L.toCall); rec.type = 'call'; rec.amount = v; p.lastAction = p.allin ? `All-in ${v}` : `Call ${v}`; say(s, `${p.name}: call ${v}${p.allin ? ' (all-in)' : ''}`); }
    else {
      const to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(a.to)));
      const wasBet = s.curBet === 0;
      put(s, p, to - p.bet);
      const inc = p.bet - s.curBet;
      if (inc >= s.lastRaise) { s.lastRaise = inc; for (const q of s.players) if (q !== p) q.acted = false; }
      s.curBet = Math.max(s.curBet, p.bet);
      rec.type = wasBet ? 'bet' : 'raise'; rec.amount = p.bet;
      const word = wasBet ? 'bets' : 'raises to';
      p.lastAction = `${wasBet ? 'Bet' : 'Raise to'} ${p.bet}${p.allin ? ' all-in' : ''}`;
      say(s, `${p.name}: ${word} ${p.bet}${p.allin ? ' (all-in)' : ''}`);
    }
    p.acted = true;
    s.cur.actions.push(rec);
    const inHand = s.players.filter(q => !q.out && !q.folded);
    if (inHand.length === 1) return finishFold(s, inHand[0]);
    const nxt = nextSeat(s, i, q => needsAction(s, q));
    if (nxt >= 0) s.toAct = nxt; else endStreet(s);
  }

  function endStreet(s) {
    for (const p of s.players) { p.bet = 0; p.acted = false; }
    s.curBet = 0; s.lastRaise = blinds(s)[1];
    const actors = s.players.filter(canAct).length;
    if (s.street === 3) return showdown(s);
    if (actors <= 1) { // run it out
      while (s.board.length < 5) s.board.push(s.deck.pop());
      s.street = 3; return showdown(s);
    }
    s.street++;
    if (s.street === 1) s.board.push(s.deck.pop(), s.deck.pop(), s.deck.pop()); else s.board.push(s.deck.pop());
    say(s, `${['', 'Flop', 'Turn', 'River'][s.street]}: ${s.board.map(cardStr).join(' ')}`);
    s.toAct = nextSeat(s, s.button, canAct);
  }

  function finishFold(s, w) {
    const amt = pot(s);
    w.chips += amt;
    s.winners = [{ seat: w.id, amount: amt, hand: '' }];
    say(s, `${w.name} wins ${amt}`);
    closeHand(s);
  }

  function showdown(s) {
    const ps = s.players;
    const score = ps.map(p => (!p.out && !p.folded) ? omaha(p.hole, s.board) : -1);
    const contrib = ps.map(p => p.total);
    const won = ps.map(() => 0);
    while (contrib.some(c => c > 0)) {
      const m = Math.min(...contrib.filter(c => c > 0));
      let layer = 0; const elig = [];
      ps.forEach((p, i) => { if (contrib[i] > 0) { layer += Math.min(contrib[i], m); contrib[i] -= Math.min(contrib[i], m); if (score[i] >= 0) elig.push(i); } });
      let pool = elig.length ? elig : ps.map((p, i) => i).filter(i => score[i] >= 0);
      const best = Math.max(...pool.map(i => score[i]));
      const ws = pool.filter(i => score[i] === best);
      // order winners from the left of the button for odd chips
      ws.sort((a, b) => ((a - s.button + ps.length) % ps.length) - ((b - s.button + ps.length) % ps.length));
      const share = Math.floor(layer / ws.length);
      ws.forEach((i, k) => { won[i] += share + (k < layer - share * ws.length ? 1 : 0); });
    }
    s.winners = [];
    ps.forEach((p, i) => { if (score[i] >= 0) say(s, `${p.name} shows ${p.hole.map(cardStr).join(' ')} · ${handName(score[i])}`); });
    ps.forEach((p, i) => { if (won[i] > 0) { p.chips += won[i]; s.winners.push({ seat: i, amount: won[i], hand: handName(score[i]) }); say(s, `${p.name} wins ${won[i]} with ${handName(score[i]).toLowerCase()}`); } });
    s.street = 4;
    closeHand(s);
  }

  function closeHand(s) {
    s.handOver = true; s.toAct = -1;
    s.cur.board = s.board.map(cardStr);
    s.cur.result = s.winners.map(w => ({ seat: w.seat, won: w.amount, hand: w.hand }));
    // eliminations: place = number of players still alive before this hand's busts, ties by stack at start
    const busted = s.players.filter(p => !p.out && p.chips === 0);
    const left = alive(s).length;
    busted.sort((a, b) => a.total - b.total);
    busted.forEach((p, k) => { p.out = true; p.place = left - k; say(s, `${p.name} is out in place ${p.place}`); });
    s.hands.push(s.cur);
    if (s.hands.length > 500) s.hands.shift();
    if (alive(s).length < 2) { s.finished = true; const w = alive(s)[0]; if (w) { w.place = 1; say(s, `${w.name} wins the tournament!`); } }
  }

  // ---------- Bot v0 ----------
  function gauss(rnd) { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  function botDecide(s, i = s.toAct, rnd = Math.random) {
    const p = s.players[i], per = PERSONAS[p.persona] || PERSONAS.yellow, dif = DIFF[s.difficulty] || DIFF.normal;
    const L = legal(s, i);
    const opps = s.players.filter(q => q !== p && !q.out && !q.folded).length;
    const eq = equity(p.hole, s.board, Math.min(opps, 5), dif.samples, rnd);
    const fair = 1 / (opps + 1);
    const raisesThisStreet = s.cur.actions.filter(a => a.street === STREETS[s.street] && (a.type === 'raise' || a.type === 'bet') && a.seat !== i).length;
    let eqA = eq + per.loose * (s.street === 0 ? 1 : 0.5) - 0.035 * raisesThisStreet + gauss(rnd) * dif.noise;
    const edge = (eqA - fair) / (1 - fair);
    const P = pot(s);
    const bb = blinds(s)[1];
    let need = L.toCall / (P + L.toCall);
    need *= per.callK;
    const aliveN = alive(s).length;
    if (aliveN <= 4 && L.toCall > 0.4 * p.chips) need += 0.04; // near the money: survival is worth more
    if (s.street === 0) need += 0.02; // preflop equities run close in PLO
    const strong = edge > (s.street === 0 ? 0.12 : 0.30);
    const good = edge > (s.street === 0 ? 0.03 : 0.10);
    const raiseTo = f => L.minTo + (L.maxTo - L.minTo) * Math.min(1, Math.max(0, f));
    const r = rnd();
    const short = p.chips + p.bet <= 10 * bb;

    if (L.canCheck) {
      if (L.canRaise && strong && r < per.aggr + 0.2) return { type: 'raise', to: raiseTo(short ? 1 : 0.45 + rnd() * 0.55), eq };
      if (L.canRaise && good && r < per.aggr * 0.6) return { type: 'raise', to: raiseTo(0.3 + rnd() * 0.4), eq };
      if (L.canRaise && s.street > 0 && opps <= 2 && r < per.bluff) return { type: 'raise', to: raiseTo(0.4 + rnd() * 0.4), eq };
      return { type: 'check', eq };
    }
    if (L.canRaise && strong && r < per.aggr) return { type: 'raise', to: raiseTo(short ? 1 : 0.5 + rnd() * 0.5), eq };
    if (eqA >= need) return { type: 'call', eq };
    if (L.canRaise && s.street > 0 && s.street < 3 && opps === 1 && r < per.bluff * 0.3) return { type: 'raise', to: raiseTo(1), eq };
    if (L.toCall <= bb * 0.5 && rnd() < 0.7) return { type: 'call', eq }; // small completes
    return { type: 'fold', eq };
  }

  return { RANKS, SUITS, CAT, LEVELS, PERSONAS, DIFF, cardStr, eval5, omaha, equity, handName, category, newTournament, startHand, legal, act, botDecide, pot, blinds, alive, shuffle };
})();
