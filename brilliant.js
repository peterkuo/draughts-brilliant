'use strict';

// International Draughts 10×10 Brilliant Move Engine (GPL-3.0)
// Detects signature FMJD 10×10 tactical fireworks:
// - Majority-Capture Sacrifice (Coup Royal / 1-for-3+ sweep)
// - Flying-King Long-Diagonal Sweep
// - Backward-Capture Combination (unique to 10×10 FMJD)
// - Sacrifice Crown Shot (forced promotion to Flying King)
// - Turkish Strike / Multi-Piece Chain Sweep
// - Only-Move Defense & Romantic/Active play styles
// Also builds multi-ply translucent cyan ghost paths (②③④) from Scan 3.1 PV or rollout.
const DraughtsBrilliant = (() => {
  const getEngine = () => (typeof DraughtsEngine !== 'undefined' ? DraughtsEngine : require('./engine.js'));

  const BRILLIANT_SETUPS = [
    {
      id: 'coup-royal-1for3',
      fen: 'W:W28,32,37,39:B9,12,17,19',
      hintMove: '28-22',
      title: {
        'zh-TW': '棄一吃三・衝冠大貫穿',
        'zh-CN': '弃一吃三・冲冠大贯穿',
        en: '1-for-3 Sacrifice Crown Sweep'
      },
      summary: {
        'zh-TW': '白方棄子 28-22!! 逼迫黑 17×28，隨即 32×3 連吃三子並直接昇變飛王！',
        'zh-CN': '白方弃子 28-22!! 逼迫黑 17×28，随即 32×3 连吃三子并直接升变飞王！',
        en: 'Sacrifice 28-22!! forcing 17×28, then unleash 32×3 capturing 3 pieces and crowning a Flying King!'
      }
    },
    {
      id: 'flying-king-sweep',
      fen: 'W:WK46,40:B11,13,20,28',
      hintMove: '46x16',
      title: {
        'zh-TW': '飛王長斜線・迴旋三連殺',
        'zh-CN': '飞王长斜线・回旋三连杀',
        en: 'Flying King Boomerang Sweep'
      },
      summary: {
        'zh-TW': '10×10 專屬飛王威力！白王 46×16 沿主對角線連轉兩次 90° 橫掃三子。',
        'zh-CN': '10×10 专属飞王威力！白王 46×16 沿主对角线连转两次 90° 横扫三子。',
        en: 'Pure 10×10 Flying King power! 46×16 turns two 90° corners to sweep 3 black pieces.'
      }
    },
    {
      id: 'backward-trap',
      fen: 'W:W23,30,48,49:B12,18,20,39',
      hintMove: '30-24',
      title: {
        'zh-TW': '倒吃陷阱・棄子反殺',
        'zh-CN': '倒吃陷阱・弃子反杀',
        en: 'Backward-Capture Trap'
      },
      summary: {
        'zh-TW': '善用國際跳棋「兵可倒吃」規則！30-24!! 誘導黑 18×29，隨即 24×44 倒吃連殺兩子。',
        'zh-CN': '善用国际跳棋“兵可倒吃”规则！30-24!! 诱导黑 18×29，随即 24×44 倒吃连杀两子。',
        en: 'Exploit FMJD backward man-capture! 30-24!! lures 18×29, then 24×44 sweeps 2 pieces backwards.'
      }
    },
    {
      id: 'double-sac-crown',
      fen: 'W:W27,31,36,38:B8,12,16,18',
      hintMove: '27-21',
      title: {
        'zh-TW': '邊路棄子・連跳成王',
        'zh-CN': '边路弃子・连跳成王',
        en: 'Flank Sacrifice Crown Shot'
      },
      summary: {
        'zh-TW': '27-21!! 精準棄子吸引 16×27，打開邊路通道 31×2 連吃三子直接成王！',
        'zh-CN': '27-21!! 精准弃子吸引 16×27，打开边路通道 31×2 连吃三子直接成王！',
        en: '27-21!! lures 16×27 to open the flank highway for 31×2 — a 3-piece crowning sweep!'
      }
    },
    {
      id: 'majority-capture-trick',
      fen: 'W:W33,39,42,44:B7,12,22,24',
      hintMove: '33-29',
      title: {
        'zh-TW': '中腹棄子・三連貫穿',
        'zh-CN': '中腹弃子・三连贯穿',
        en: 'Center Sacrifice 3-Piece Sweep'
      },
      summary: {
        'zh-TW': '33-29!! 迫使黑 24×33，隨即白 39×8 沿長斜線連吃三子打穿黑陣！',
        'zh-CN': '33-29!! 迫使黑 24×33，随即白 39×8 沿长斜线连吃三子打穿黑阵！',
        en: '33-29!! forces 24×33, opening 39×8 to slice through 3 black pieces!'
      }
    },
    {
      id: 'king-net-3v1',
      fen: 'W:WK5,K27,K46:BK17',
      hintMove: '27-22',
      title: {
        'zh-TW': '三王擒單王・主對角封鎖',
        'zh-CN': '三王擒单王・主对角封锁',
        en: '3K vs 1K Main-Diagonal Net'
      },
      summary: {
        'zh-TW': '國際跳棋經典勝定殘局！掌控 5–46 主對角線，逐步壓縮黑王逃生格。',
        'zh-CN': '国际跳棋经典胜定残局！掌控 5–46 主对角线，逐步压缩黑王逃生格。',
        en: 'Classic 10×10 winning endgame: dominate the 5–46 main diagonal to net the lone King.'
      }
    }
  ];

  function countSideMaterial(E, state, side) {
    let men = 0, kings = 0;
    for (let sq = 1; sq <= E.SQUARES; sq++) {
      const p = state.board[sq];
      if (p * side > 0) {
        if (Math.abs(p) === 2) kings++;
        else men++;
      }
    }
    return { men, kings, value: men * 100 + kings * 310 };
  }

  function isBackwardManCapture(E, state, move) {
    if (!move || !move.isCapture) return false;
    const piece = state.board[move.from];
    if (Math.abs(piece) !== 1) return false;
    const side = piece > 0 ? E.WHITE : E.BLACK;
    const path = move.path || [move.from, move.to];
    for (let i = 1; i < path.length; i++) {
      const r0 = E.sqToRC(path[i - 1])[0];
      const r1 = E.sqToRC(path[i])[0];
      // White normally moves up (r1 < r0); backward is r1 > r0
      if (side === E.WHITE && r1 > r0) return true;
      if (side === E.BLACK && r1 < r0) return true;
    }
    return false;
  }

  function isFlyingKingSweep(E, state, move) {
    if (!move || !move.isCapture) return false;
    const piece = state.board[move.from];
    if (Math.abs(piece) !== 2) return false;
    const capCount = move.captures ? move.captures.length : 0;
    if (capCount >= 2) return true;
    const [r0] = E.sqToRC(move.from);
    const [r1] = E.sqToRC(move.to);
    return Math.abs(r1 - r0) >= 4;
  }

  // Detect 1-ply sacrifice -> opponent forced capture -> our multi-piece reply sweep (Coup Royal / Shot)
  function detectSacrificeShot(E, state, move) {
    const side = state.turn;
    const next = E.applyMove(state, move);
    if (next.winner !== 0) {
      return { isShot: next.winner === side, sacrificed: 0, replyCap: 0, replyCrowns: false, replyMoves: [] };
    }
    const oppMoves = E.generateMoves(next);
    if (oppMoves.length === 0 || !oppMoves[0].isCapture) {
      return { isShot: false, sacrificed: 0, replyCap: 0, replyCrowns: false, replyMoves: [] };
    }
    // Opponent MUST capture! Check worst-case (min) our best counter-capture across all opponent forced captures.
    let minReplyCap = 99;
    let anyReplyCrown = false;
    let minSac = 99;
    let sampleOpp = oppMoves[0];
    let sampleReply = null;
    for (const om of oppMoves) {
      const sac = om.captures ? om.captures.length : 0;
      if (sac < minSac) minSac = sac;
      const afterOpp = E.applyMove(next, om);
      const myReplies = E.generateMoves(afterOpp);
      let bestCap = 0;
      let bestReply = null;
      for (const rm of myReplies) {
        const rc = rm.captures ? rm.captures.length : 0;
        if (rc > bestCap || (rc === bestCap && rm.promotes && (!bestReply || !bestReply.promotes))) {
          bestCap = rc;
          bestReply = rm;
        }
      }
      if (bestCap < minReplyCap) {
        minReplyCap = bestCap;
        sampleOpp = om;
        sampleReply = bestReply;
      }
      if (bestReply && bestReply.promotes) anyReplyCrown = true;
    }
    if (minReplyCap === 99) minReplyCap = 0;
    if (minSac === 99) minSac = 0;
    const netGain = minReplyCap - minSac + (anyReplyCrown ? 1.2 : 0);
    const isShot = minSac >= 1 && (minReplyCap >= 2 && netGain >= 0.8);
    return {
      isShot,
      sacrificed: minSac,
      replyCap: minReplyCap,
      replyCrowns: anyReplyCrown,
      replyMoves: sampleReply ? [sampleOpp, sampleReply] : [sampleOpp]
    };
  }

  function classifyMove(E, state, move, evalCp = 0, bestCp = 0, secondCp = -9999) {
    if (!move) return null;
    const capCount = move.captures ? move.captures.length : 0;
    const shot = detectSacrificeShot(E, state, move);
    const backwardCap = isBackwardManCapture(E, state, move);
    const flyingSweep = isFlyingKingSweep(E, state, move);
    const onlyMoveGap = bestCp - secondCp;
    const deltaFromBest = bestCp - evalCp;

    // 1. Sacrifice Coup (!!): offers >=1 piece into forced capture, replies with >=2 capture sweep
    if (shot.isShot && deltaFromBest <= 120) {
      return {
        badge: '!!',
        kind: shot.replyCrowns ? 'crown_shot' : 'coup_sacrifice',
        scoreBonus: 140 + shot.replyCap * 35,
        sacrificed: shot.sacrificed,
        replyCap: shot.replyCap,
        replyMoves: shot.replyMoves
      };
    }

    // 2. Flying King multi-piece sweep (!!)
    if (flyingSweep && capCount >= 2 && deltaFromBest <= 80) {
      return {
        badge: '!!',
        kind: 'flying_king_sweep',
        scoreBonus: 120 + capCount * 30,
        sacrificed: 0,
        replyCap: capCount,
        replyMoves: []
      };
    }

    // 3. 3+ piece chain sweep or backward multi-capture (!!)
    if ((capCount >= 3 || (backwardCap && capCount >= 2)) && deltaFromBest <= 80) {
      return {
        badge: '!!',
        kind: backwardCap ? 'backward_capture' : 'chain_sweep',
        scoreBonus: 110 + capCount * 25,
        sacrificed: 0,
        replyCap: capCount,
        replyMoves: []
      };
    }

    // 4. Crowning capture or unique forcing defense (!!)
    if (onlyMoveGap >= 180 && evalCp >= -40 && deltaFromBest <= 40) {
      return {
        badge: '!!',
        kind: move.promotes ? 'crown_shot' : 'only_move',
        scoreBonus: 95,
        sacrificed: 0,
        replyCap: capCount,
        replyMoves: []
      };
    }

    // 5. Active tactical move (◇)
    if (move.promotes || capCount >= 2 || backwardCap || flyingSweep) {
      return {
        badge: '◇',
        kind: move.promotes ? 'crown_shot' : (backwardCap ? 'backward_capture' : 'tactical'),
        scoreBonus: 45,
        sacrificed: 0,
        replyCap: capCount,
        replyMoves: []
      };
    }

    return {
      badge: '',
      kind: 'normal',
      scoreBonus: 0,
      sacrificed: 0,
      replyCap: capCount,
      replyMoves: []
    };
  }

  // Build multi-ply ghost path from PV tokens (from Scan 3.1) or fast rollout
  function buildGhostPath(E, state, pvTokens = [], maxPlies = 4, fallbackReplyMoves = []) {
    const limit = Math.max(0, Math.min(6, Number(maxPlies) || 0));
    if (limit === 0) return [];

    const steps = [];
    let cur = E.cloneState(state);

    // First try following Scan's PV tokens
    if (Array.isArray(pvTokens) && pvTokens.length > 0) {
      for (let i = 0; i < Math.min(limit, pvTokens.length); i++) {
        const mv = E.parseMove(cur, pvTokens[i]);
        if (!mv) break;
        steps.push({
          ply: i + 1,
          turn: cur.turn,
          from: mv.from,
          to: mv.to,
          path: mv.path || [mv.from, mv.to],
          captures: mv.captures || [],
          isCapture: !!mv.isCapture,
          promotes: !!mv.promotes,
          notation: E.formatMove(mv)
        });
        cur = E.applyMove(cur, mv);
        if (cur.winner !== 0) break;
      }
    }

    // If we have fewer than 2 steps and have explicit tactical reply moves (e.g. sacrifice -> forced capture -> sweep), extend!
    if (steps.length === 1 && Array.isArray(fallbackReplyMoves) && fallbackReplyMoves.length > 0) {
      for (const fm of fallbackReplyMoves) {
        if (steps.length >= limit || cur.winner !== 0) break;
        const legal = E.generateMoves(cur);
        const matched = legal.find(m => m.from === fm.from && m.to === fm.to && (m.captures || []).length === (fm.captures || []).length);
        if (!matched) break;
        steps.push({
          ply: steps.length + 1,
          turn: cur.turn,
          from: matched.from,
          to: matched.to,
          path: matched.path || [matched.from, matched.to],
          captures: matched.captures || [],
          isCapture: !!matched.isCapture,
          promotes: !!matched.promotes,
          notation: E.formatMove(matched)
        });
        cur = E.applyMove(cur, matched);
      }
    }

    // Rollout remaining plies if still short and LiteAI is available
    const lite = typeof DraughtsLiteAI !== 'undefined' ? DraughtsLiteAI : null;
    while (steps.length > 0 && steps.length < limit && cur.winner === 0 && lite) {
      const nextMv = lite.chooseMove(cur, 3);
      if (!nextMv) break;
      steps.push({
        ply: steps.length + 1,
        turn: cur.turn,
        from: nextMv.from,
        to: nextMv.to,
        path: nextMv.path || [nextMv.from, nextMv.to],
        captures: nextMv.captures || [],
        isCapture: !!nextMv.isCapture,
        promotes: !!nextMv.promotes,
        notation: E.formatMove(nextMv)
      });
      cur = E.applyMove(cur, nextMv);
    }

    return steps;
  }

  // Scan all legal moves in a position to find brilliant / romantic candidates
  function scanTacticalCandidates(E, state, liteAI, opts = {}) {
    const mode = opts.brilliantMode || 'prefer';
    const legal = E.generateMoves(state);
    if (legal.length === 0) return { best: null, brilliant: null, candidates: [] };

    // Evaluate each move quickly with liteAI if available, or static material + shot detector
    const scored = legal.map(mv => {
      const next = E.applyMove(state, mv);
      let cp = 0;
      if (liteAI && liteAI.evaluatePosition) {
        const ev = liteAI.evaluatePosition(next, { profile: 'fast' });
        cp = ev ? -ev.score : 0;
      } else {
        const myM = countSideMaterial(E, next, state.turn).value;
        const opM = countSideMaterial(E, next, -state.turn).value;
        cp = myM - opM;
      }
      return { move: mv, cp };
    });

    scored.sort((a, b) => b.cp - a.cp);
    const bestCp = scored[0].cp;
    const secondCp = scored.length > 1 ? scored[1].cp : bestCp - 200;

    const candidates = scored.map(item => {
      const cls = classifyMove(E, state, item.move, item.cp, bestCp, secondCp);
      const drop = bestCp - item.cp;
      // Mode-specific ranking score (with safety floor so Romantic never suicides!)
      let rankScore = item.cp;
      if (mode === 'prefer' && cls && cls.badge === '!!' && drop <= 60) {
        rankScore += cls.scoreBonus;
      } else if (mode === 'active' && cls && (cls.badge === '!!' || cls.badge === '◇') && drop <= 130) {
        rankScore += cls.scoreBonus * 1.3;
      } else if (mode === 'romantic' && cls && (cls.badge === '!!' || cls.badge === '◇') && drop <= 220 && item.cp > -260) {
        rankScore += cls.scoreBonus * 1.8;
      }
      return { ...item, cls, rankScore, drop };
    });

    candidates.sort((a, b) => b.rankScore - a.rankScore);
    const topBrilliant = candidates.find(c => c.cls && c.cls.badge === '!!') || null;
    return {
      best: candidates[0],
      brilliant: topBrilliant,
      candidates
    };
  }

  // Sparring helper: pick a move for the AI that sets up a tactical !! opportunity for the human player!
  function chooseSparringMove(E, state, liteAI) {
    const legal = E.generateMoves(state);
    if (legal.length <= 1) return legal[0] || null;
    let bestFeed = null;
    let bestFeedScore = -Infinity;

    for (const mv of legal) {
      const next = E.applyMove(state, mv);
      if (next.winner !== 0) continue;
      // Check if human has a !! sacrifice shot or multi-capture in `next`
      const humanLegal = E.generateMoves(next);
      let hasBrilliant = false;
      for (const hm of humanLegal) {
        const shot = detectSacrificeShot(E, next, hm);
        if (shot.isShot || (hm.captures && hm.captures.length >= 2)) {
          hasBrilliant = true;
          break;
        }
      }
      if (hasBrilliant) {
        // Prefer a feed that is plausible (not trivially losing 4 pieces immediately)
        const ev = liteAI ? liteAI.evaluatePosition(next, { profile: 'fast' }) : { score: 0 };
        const sc = 500 - Math.abs((ev ? ev.score : 0) - 180);
        if (sc > bestFeedScore) {
          bestFeedScore = sc;
          bestFeed = mv;
        }
      }
    }
    return bestFeed;
  }

  return {
    BRILLIANT_SETUPS,
    classifyMove,
    detectSacrificeShot,
    isBackwardManCapture,
    isFlyingKingSweep,
    buildGhostPath,
    scanTacticalCandidates,
    chooseSparringMove
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DraughtsBrilliant;
}
