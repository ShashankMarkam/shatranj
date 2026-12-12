// Level 1, units U09 (check), U10 (checkmate), U11 (castling, en passant, promotion) and U12 (draws): lessons 04 and 05.
// Every accepted move is computed by chess.js. Keep prompts under 60 and explanations under 80 characters.
import { better, chk, esc, lessonDef, legal, mate, mv, pos, tapC } from '../content-dsl.mjs';

const T = (en, hi) => [en, hi];

const R_STALE = T('This is stalemate: Black has no move and is not in check. A draw.', 'यह स्टेलमेट है: काले के पास कोई चाल नहीं और शह भी नहीं। ड्रॉ।');
const R_MATE = T('This is checkmate: the king has no escape. White wins.', 'यह शह और मात है: राजा बच नहीं सकता। सफ़ेद जीता।');
const P_WIN = T('One move wins and one only draws. Which wins?', 'एक चाल जीतती है और एक सिर्फ़ ड्रॉ कराती है। कौन-सी जीतती है?');
const E_STALE = T('Before you move, check your opponent still has a legal move.', 'चलने से पहले देखें कि विरोधी के पास अभी भी कोई चाल है।');
/** One mating move against one stalemating move. */
const duel = (spec, mateMove, staleMove, mateFirst) => {
  const fen = pos(spec);
  return mateFirst
    ? better(fen, [mateMove, staleMove], 0, R_MATE, R_STALE, E_STALE, { claims: ['mate', 'stalemate'], prompt: P_WIN })
    : better(fen, [staleMove, mateMove], 1, R_STALE, R_MATE, E_STALE, { claims: ['stalemate', 'mate'], prompt: P_WIN });
};

const EP_PROMPT = T('Capture the black pawn en passant.', 'काले प्यादे को आँ पासाँ से मारें।');
const EP_HINT = T('The black pawn just jumped two squares past yours. Take it as if it moved one.', 'काला प्यादा अभी दो खाने कूदा है। उसे ऐसे मारें जैसे वह एक खाना चला हो।');
const ep = (spec, move, sq, gone) =>
  mv(pos(spec[0], { ep: spec[1] }), [move], EP_PROMPT, EP_HINT, T(`Your pawn lands on ${sq} and the pawn on ${gone} is removed.`, `आपका प्यादा ${sq} पर पहुँचता है और ${gone} का प्यादा हट जाता है।`));
const PROMO_PROMPT = T('Move the pawn to the last rank as a queen.', 'प्यादे को आख़िरी रैंक पर रानी बनाकर ले जाएँ।');
const PROMO_HINT = T('At the far end a pawn becomes another piece. Pick the queen.', 'दूर के छोर पर प्यादा दूसरा मोहरा बन जाता है। रानी चुनें।');
const PROMO_EXPLAIN = T('The pawn became a queen, the strongest piece.', 'प्यादा रानी बन गया, सबसे ताक़तवर मोहरा।');

export const lessons = [
  // ---------- U09 check ----------
  lessonDef('L1-U09-04', ['Block, capture or run', 'रोकें, मारें या हटें'], [
    esc(pos('Kh1 rh8 Qd4 ka8'), T('Run, block on the h-file, or capture the rook.', 'हटें, h फ़ाइल पर रोकें, या हाथी को मार दें।')),
    esc(pos('Ke1 bb4 Nb1 rf8 ka8'), T('The knight can block, or the king can step aside.', 'घोड़ा रोक सकता है, या राजा हट सकता है।')),
    esc(pos('Kg1 qg5 Rd1 ka8'), T('Nothing can block here, so the king must run.', 'यहाँ कोई रोक नहीं सकता, इसलिए राजा को हटना होगा।')),
    esc(pos('Kc1 nb3 Qd2 ka8'), T('You can capture the knight that gives check.', 'शह देने वाले घोड़े को मारा जा सकता है।')),
    esc(pos('Kd1 qd8 Ra2 Bf3 kh7 re8'), T('The bishop or the rook can step in between.', 'ऊँट या हाथी बीच में आ सकता है।')),
    esc(pos('Ka1 rh1 Nc3 Rb4 kh8'), T('Blocking on b1 or taking the rook are both fine.', 'b1 पर रोकना या हाथी को मारना, दोनों ठीक हैं।')),
    esc(pos('Kg1 bc5 Re2 Pg2 Ph2 kh8'), T('You can block with Re3 or run.', 'आप Re3 से रोक सकते हैं या हट सकते हैं।')),
    esc(pos('Ke1 qh4 Pg2 Pd2 ka8'), T('A pawn can block on g3, or the king can step aside.', 'प्यादा g3 पर रोक सकता है, या राजा हट सकता है।')),
  ]),

  lessonDef('L1-U09-05', ['Who gives check?', 'शह कौन दे रहा है?'], [
    tapC(pos('Kg1 qg6 ka8'), ['g6'], T('Tap the piece that gives check.', 'शह देने वाले मोहरे पर टैप करें।'), T('Look along the g-file.', 'g फ़ाइल पर देखें।'), T('The queen on g6 attacks down the open g-file.', 'g6 की रानी खुली g फ़ाइल पर हमला करती है।')),
    tapC(pos('Kc1 nd3 ka8'), ['d3'], T('Tap the piece that gives check.', 'शह देने वाले मोहरे पर टैप करें।'), T('Think of L shapes from the king.', 'राजा से L आकृतियों के बारे में सोचें।'), T('The knight on d3 attacks c1 with its L jump.', 'd3 का घोड़ा L कूद से c1 पर हमला करता है।')),
    tapC(pos('Kh2 pg3 ka8'), ['g3'], T('Tap the piece that gives check.', 'शह देने वाले मोहरे पर टैप करें।'), T('Black pawns capture diagonally down.', 'काले प्यादे तिरछा नीचे मारते हैं।'), T('The pawn on g3 attacks h2.', 'g3 का प्यादा h2 पर हमला करता है।')),
    tapC(pos('Ke1 re8 bb4 ka8'), ['e8', 'b4'], T('Two pieces give check. Tap both.', 'दो मोहरे शह दे रहे हैं। दोनों पर टैप करें।'), T('One on the e-file, one on a diagonal.', 'एक e फ़ाइल पर, एक तिरछी रेखा पर।'), T('This is a double check: the king must move.', 'यह दोहरी शह है: राजा को ही हटना होगा।')),
    chk(pos('Qd1 Kg1 kg8')),
    chk(pos('Rh1 Ka1 kc8')),
    legal(pos('Ke1 rd8 ka8'), 'e1', T('d1 and d2 are off limits: the rook attacks the d-file.', 'd1 और d2 मना हैं: हाथी d फ़ाइल पर हमला करता है।')),
    chk(pos('Bb3 Kg1 kg8 pf7')),
  ]),

  // ---------- U10 checkmate ----------
  lessonDef('L1-U10-04', ['Find the mate in one', 'एक चाल में मात ढूँढें'], [
    mate(pos('Re1 Kg2 kg8 pf7 pg7 ph7'), T('The black pawns shut their own king in.', 'काले प्यादों ने अपने ही राजा को बंद कर दिया है।')),
    mate(pos('Qd1 Kh2 kg8 pf7 pg7 ph7')),
    mate(pos('Kc6 ka8 Qb1'), T('Your king guards b7, so the queen is safe.', 'आपका राजा b7 की रक्षा करता है, इसलिए रानी सुरक्षित है।')),
    mate(pos('Kf6 kf8 Ra1')),
    mate(pos('Kd6 kd8 Qa1')),
    mate(pos('Kf6 kh8 Qa7'), T('Qg7 is guarded by your king, so it cannot be taken.', 'Qg7 की रक्षा आपका राजा करता है, इसलिए वह मारी नहीं जा सकती।')),
    mate(pos('Kg6 kh8 Qb1')),
    mate(pos('Kg6 kh8 Re1')),
  ]),

  lessonDef('L1-U10-05', ['Mate or not?', 'मात है या नहीं?'], [
    better(pos('Kf6 kf8 Ra1'), ['a1a8', 'a1a7'], 0, T('Ra8 is checkmate.', 'Ra8 शह और मात है।'), T('Ra7 is no check: the king just steps away.', 'Ra7 शह नहीं है: राजा बस हट जाता है।'), T('A move is checkmate only if the king has no escape.', 'चाल तभी मात है जब राजा के पास बचने का रास्ता न हो।'), { claims: ['mate'] }),
    better(pos('Kg6 kh8 Re1'), ['e1e8', 'e1e7'], 0, T('Re8 is checkmate.', 'Re8 शह और मात है।'), T('Re7 is not even check.', 'Re7 तो शह भी नहीं है।'), T('Check that your move really gives check first.', 'पहले देखें कि आपकी चाल सच में शह देती है।'), { claims: ['mate'] }),
    better(pos('Kf6 kh8 Qa7'), ['a7g7', 'a7a8'], 0, T('Qg7 is checkmate.', 'Qg7 शह और मात है।'), T('Qa8+ is check, but the king escapes to h7.', 'Qa8+ शह है, पर राजा h7 पर बच निकलता है।'), T('A check is not always mate. Count the escape squares.', 'हर शह मात नहीं होती। बचने के खाने गिनें।'), { claims: ['mate'] }),
    better(pos('Re1 Kg2 kg8 pf7 pg7 ph7'), ['e1e8', 'e1e4'], 0, T('Re8 is checkmate.', 'Re8 शह और मात है।'), T('Re4 attacks nothing.', 'Re4 किसी पर हमला नहीं करता।'), T('Always look for mate first.', 'सबसे पहले मात ढूँढें।'), { claims: ['mate'] }),
    better(pos('Kd6 kd8 Qa1'), ['a1a8', 'a1d1'], 0, T('Qa8 is checkmate.', 'Qa8 शह और मात है।'), T('Qd1 is blocked by your own king.', 'Qd1 को आपका अपना राजा रोक देता है।'), T('Your own pieces can block your check.', 'आपके अपने मोहरे आपकी शह रोक सकते हैं।'), { claims: ['mate'] }),
    better(pos('Kc6 ka8 Qb1'), ['b1b7', 'b1b8'], 0, T('Qb7 is checkmate.', 'Qb7 शह और मात है।'), T('Qb8+ just loses the queen to the king.', 'Qb8+ में राजा रानी को मार लेता है।'), T('Check that the king cannot capture your piece.', 'देखें कि राजा आपका मोहरा मार न सके।'), { claims: ['mate'] }),
    mate(pos('Kb6 ka8 Qg1')),
    mate(pos('Kf6 kf8 Rh1')),
  ]),

  // ---------- U11 castling, en passant, promotion ----------
  lessonDef('L1-U11-04', ['Castling practice', 'कैसलिंग का अभ्यास'], [
    mv(pos('Ke1 Ra1 Pa2 Pb2 Pc2 ke8', { castle: 'Q' }), ['e1c1'], T('Castle queenside.', 'लंबी तरफ़ कैसल करें।'), T('Move the king two squares towards the a-rook.', 'राजा को a वाले हाथी की तरफ़ दो खाने चलाएँ।'), T('The king goes to c1 and the rook jumps to d1.', 'राजा c1 पर और हाथी d1 पर जाता है।')),
    legal(pos('Ke1 Ra1 Rh1 Bb1 ke8', { castle: 'KQ' }), 'e1', T('The bishop on b1 blocks the long side, so only g1 works.', 'b1 का ऊँट लंबी तरफ़ रोकता है, इसलिए सिर्फ़ g1 चलेगा।')),
    legal(pos('Ke1 Rh1 rg8 ka8', { castle: 'K' }), 'e1', T('g1 is attacked by the rook, so you cannot castle.', 'g1 पर हाथी का हमला है, इसलिए कैसल नहीं हो सकता।')),
    legal(pos('Ke1 Rh1 ke8'), 'e1', T('The rook has moved before, so there is no castling.', 'हाथी पहले चल चुका है, इसलिए कैसलिंग नहीं।')),
    better(pos('Ke1 Ra1 Rh1 Pa2 Pb2 Pc2 Pf2 Pg2 Ph2 ke8', { castle: 'KQ' }), ['e1g1', 'h1g1'], 0, T('Castling moves both king and rook in one go.', 'कैसलिंग में राजा और हाथी दोनों एक साथ चलते हैं।'), T('Rg1 only moves the rook and boxes your king in.', 'Rg1 सिर्फ़ हाथी चलाता है और राजा को बंद कर देता है।'), T('Castle by moving the king two squares.', 'राजा को दो खाने चलाकर कैसल करें।'), { noCheck: true }),
    tapC(pos('Ke1 Ra1 Rh1 ke8', { castle: 'KQ' }), ['g1', 'c1'], T('Tap both squares the king can castle to.', 'वे दोनों खाने चुनें जहाँ राजा कैसल कर सकता है।'), T('Two squares left or right.', 'बाएँ या दाएँ दो खाने।'), T('g1 is the short side, c1 the long side.', 'g1 छोटी तरफ़ है, c1 लंबी तरफ़।')),
    mv(pos('Ke1 Rh1 Pf2 Pg2 Ph2 Pa2 ke8', { castle: 'K' }), ['e1g1'], T('Castle kingside.', 'छोटी तरफ़ कैसल करें।'), T('Move the king two squares towards the rook.', 'राजा को हाथी की तरफ़ दो खाने चलाएँ।'), T('The king is safe behind its pawns.', 'राजा अपने प्यादों के पीछे सुरक्षित है।')),
    mv(pos('Ke1 Ra1 Rh1 Pf2 Pg2 Ph2 ke8', { castle: 'KQ' }), ['e1g1', 'e1c1'], T('Castle on either side.', 'किसी भी तरफ़ कैसल करें।'), T('Both the long and the short side are open.', 'लंबी और छोटी दोनों तरफ़ खुली हैं।'), T('Either castling move works here.', 'यहाँ दोनों कैसलिंग चालें चलती हैं।')),
  ]),

  lessonDef('L1-U11-05', ['En passant and promotion', 'आँ पासाँ और प्रमोशन'], [
    ep([ 'Pd5 pc5 Ke1 ke8', 'c6'], 'd5c6', 'c6', 'c5'),
    ep(['Pg5 pf5 Ke1 ke8', 'f6'], 'g5f6', 'f6', 'f5'),
    legal(pos('Pe5 pd5 pf5 Ke1 ke8', { ep: 'd6' }), 'e5', T('Only d6 captures en passant. The f5 pawn jumped earlier.', 'सिर्फ़ d6 आँ पासाँ से मारता है। f5 का प्यादा पहले कूदा था।')),
    better(pos('Pd5 pc5 Ke1 ke8', { ep: 'c6' }), ['d5c6', 'd5d6'], 0, T('dxc6 en passant wins a pawn.', 'dxc6 आँ पासाँ एक प्यादा जीतता है।'), T('d6 wins nothing.', 'd6 कुछ नहीं जीतता।'), T('Use en passant at once, or the chance is gone.', 'आँ पासाँ तुरंत करें, वरना मौक़ा चला जाता है।')),
    mv(pos('Pd7 Kb1 kh8'), ['d7d8q'], PROMO_PROMPT, PROMO_HINT, PROMO_EXPLAIN),
    mv(pos('Pb7 ra8 Kh1 ke6'), ['b7a8q'], T('Take the rook and promote to a queen.', 'हाथी को मारें और रानी बनाएँ।'), T('A pawn can capture on the last rank.', 'प्यादा आख़िरी रैंक पर भी मार सकता है।'), T('The pawn captured and became a queen.', 'प्यादे ने मारा और रानी बन गया।')),
    better(pos('Pe7 Kc1 ka8'), ['e7e8q', 'e7e8r'], 0, T('A queen is stronger than a rook.', 'रानी हाथी से ताक़तवर है।'), T('A rook is weaker than a queen.', 'हाथी रानी से कमज़ोर है।'), T('Nearly always promote to a queen.', 'लगभग हमेशा रानी बनाएँ।'), { noCheck: true }),
    tapC(pos('Pg7 Kh1 ka6'), ['g8'], T('Tap the square where the pawn promotes.', 'वह खाना चुनें जहाँ प्यादा प्रमोट होगा।'), T('It goes straight ahead to the last rank.', 'वह सीधे आगे आख़िरी रैंक तक जाता है।'), T('The pawn reaches the 8th rank on g8.', 'प्यादा g8 पर रैंक 8 तक पहुँचता है।')),
  ]),

  // ---------- U12 draws and stalemate ----------
  lessonDef('L1-U12-04', ['Spot the stalemate', 'स्टेलमेट पहचानें'], [
    duel('Kf7 kh8 Qg2', 'g2g7', 'g2g6', true),
    duel('Kg6 kh8 Qf2', 'f2f8', 'f2f7', false),
    duel('Kg6 kh8 Qd2', 'd2d8', 'd2d5', true),
    duel('Kf7 kh8 Qb6', 'b6h6', 'b6g6', false),
    duel('Kf7 kh8 Rg5', 'g5h5', 'g5g7', true),
    duel('Kg6 kh8 Rb7', 'b7b8', 'b7g7', false),
    duel('Kg6 kh8 Rc7', 'c7c8', 'c7g7', true),
    duel('Kb6 ka8 Rf7', 'f7f8', 'f7b7', false),
  ]),

  lessonDef('L1-U12-05', ['Win it, do not draw it', 'जीतें, ड्रॉ न करें'], [
    duel('Kf7 kh8 Qc5', 'c5h5', 'c5f5', true),
    duel('Kc7 ka8 Qb1', 'b1b7', 'b1b6', false),
    duel('Kg6 kh8 Qe2', 'e2e8', 'e2e6', true),
    duel('Kg6 kh8 Rd7', 'd7d8', 'd7g7', false),
    duel('Kg6 kh8 Ra7', 'a7a8', 'a7g7', true),
    duel('Kb6 ka8 Re7', 'e7e8', 'e7b7', false),
    duel('Kc7 ka8 Rb4', 'b4a4', 'b4b7', true),
    duel('Kc6 ka8 Qb3', 'b3b7', 'b3b6', false),
  ]),
];
