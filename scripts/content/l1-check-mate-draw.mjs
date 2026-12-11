// Level 1, units U09 (check), U10 (checkmate), U11 (castling, en passant, promotion) and U12 (draws and stalemate): lessons 01 to 03.
import { better, chk, esc, lessonDef, legal, mate, mv, pos, tapC } from '../content-dsl.mjs';

const T = (en, hi) => [en, hi];

// ---------- shared texts for the stalemate lessons ----------
const R_STALE = T(
  'This is stalemate: Black is not in check but has no legal move, so the game is a draw.',
  'यह स्टेलमेट है: काला शह में नहीं है पर उसके पास कोई वैध चाल नहीं है, इसलिए खेल ड्रॉ है।',
);
const R_MATE = T('This is checkmate: the king has no escape, and White wins.', 'यह शह और मात है: राजा के पास भागने की कोई जगह नहीं है, और सफ़ेद जीतता है।');
const P_WIN = T('One move wins and one only draws. Which move wins?', 'एक चाल जीत दिलाती है और एक सिर्फ़ ड्रॉ। कौन-सी चाल जीतती है?');
const E_STALE = T(
  'Stalemate is a draw, not a win. Before you move, check that your opponent still has a legal move.',
  'स्टेलमेट ड्रॉ होता है, जीत नहीं। चलने से पहले जाँच लें कि आपके विरोधी के पास अभी भी कोई वैध चाल है।',
);
/** One winning (mate) move against one stalemating move. */
const duel = (fen, mateMove, staleMove, mateFirst, explain = E_STALE) =>
  mateFirst
    ? better(fen, [mateMove, staleMove], 0, R_MATE, R_STALE, explain, { claims: ['mate', 'stalemate'], prompt: P_WIN })
    : better(fen, [staleMove, mateMove], 1, R_STALE, R_MATE, explain, { claims: ['stalemate', 'mate'], prompt: P_WIN });

const E_DRAWS = T(
  'A game is also drawn by agreement, by repeating the same position three times, after 50 moves without a capture or pawn move, or when neither side has enough pieces to mate.',
  'खेल सहमति से, एक ही स्थिति तीन बार दोहराने से, बिना मारे और बिना प्यादा चले 50 चालों के बाद, या जब किसी भी पक्ष के पास मात देने लायक़ मोहरे न हों तब भी ड्रॉ होता है।',
);

// ---------- U11 helpers ----------
const CAST = pos('Ke1 Ra1 Rh1 ke8', { castle: 'KQ' });
const EP_PROMPT = T('Capture the black pawn en passant.', 'काले प्यादे को आँ पासाँ से मारें।');
const EP_HINT = T(
  'The black pawn has just jumped two squares past your pawn. Capture it as if it had moved only one square.',
  'काला प्यादा अभी-अभी दो खाने कूदकर आपके प्यादे के बगल से निकला है। उसे ऐसे मारें जैसे वह सिर्फ़ एक खाना चला हो।',
);
const ep = (fen, move, sq, gone) =>
  mv(fen, [move], EP_PROMPT, EP_HINT,
    T(`Your pawn lands on ${sq}, and the black pawn on ${gone} is removed.`, `आपका प्यादा ${sq} पर पहुँचता है, और ${gone} का काला प्यादा हट जाता है।`), 'capture');
const PROMO_PROMPT = T('Move your pawn to the last rank and promote it to a queen.', 'प्यादे को आख़िरी पंक्ति तक ले जाएँ और रानी बनाएँ।');
const PROMO_HINT = T('When a pawn reaches the far end it turns into another piece. Choose the queen.', 'जब प्यादा दूसरे छोर पर पहुँचता है तो वह दूसरा मोहरा बन जाता है। रानी चुनें।');
const PROMO_EXPLAIN = T('The pawn became a queen, the strongest piece.', 'प्यादा रानी बन गया, सबसे ताक़तवर मोहरा।');

export const lessons = [
  // ---------- U09 check ----------
  lessonDef('L1-U09-01', ['What is check?', 'शह क्या है?'], [
    chk(pos('Ra1 Kg1 ke8'), T('Two rook moves give check: one along the 8th rank and one along the e-file.', 'हाथी की दो चालें शह देती हैं: एक रैंक 8 पर और एक e फ़ाइल पर।')),
    chk(pos('Bf1 Kg1 ke8')),
    chk(pos('Nd5 Kg1 kg8'), T('A knight gives check by attacking the king with its L-shaped jump.', 'घोड़ा अपनी L-आकार की छलाँग से राजा पर हमला करके शह देता है।')),
    chk(pos('Pe4 Kg1 kf6'), T('Even a pawn can give check: it attacks diagonally.', 'प्यादा भी शह दे सकता है: वह तिरछा हमला करता है।')),
    chk(pos('Qd1 Kg1 ke8'), T('The queen has many ways to give check here.', 'यहाँ रानी के पास शह देने के कई तरीक़े हैं।')),
    chk(pos('Rg1 Ka1 kh8')),
    tapC(pos('Ke1 rb1 kh8'), ['b1'],
      T('Your king is in check. Tap the piece that gives check.', 'आपका राजा शह में है। शह देने वाले मोहरे पर टैप करें।'),
      T('The checking piece attacks your king along a line.', 'शह देने वाला मोहरा एक रेखा में आपके राजा पर हमला करता है।'),
      T('The rook on b1 attacks along the first rank, so the king on e1 is in check.', 'b1 का हाथी पहली पंक्ति पर हमला करता है, इसलिए e1 का राजा शह में है।')),
    tapC(pos('Kg1 bc5 kh8'), ['c5'],
      T('Your king is in check. Tap the piece that gives check.', 'आपका राजा शह में है। शह देने वाले मोहरे पर टैप करें।'),
      T('Follow the diagonals towards your king.', 'तिरछी रेखाओं पर अपने राजा की तरफ़ देखें।'),
      T('The bishop on c5 attacks along the diagonal c5-g1, so the king is in check.', 'c5 का ऊँट c5-g1 वाली तिरछी रेखा पर हमला करता है, इसलिए राजा शह में है।')),
  ]),

  lessonDef('L1-U09-02', ['Getting out of check', 'शह से बचना'], [
    esc(pos('Ke1 rb1 kh8'), T('Here the only way out is to move the king off the first rank.', 'यहाँ बचने का एक ही तरीक़ा है: राजा को पहली पंक्ति से हटाना।')),
    esc(pos('Kg1 bc5 kh8')),
    esc(pos('Kg1 rb1 Rd4 kh8'), T('You can also block with Rd1.', 'आप Rd1 से बीच में रुकावट भी लगा सकते हैं।')),
    esc(pos('Kh1 nf2 Qd2 ka8'), T('You can capture the knight that gives check.', 'आप शह देने वाले घोड़े को मार भी सकते हैं।')),
    esc(pos('Kh1 qa8 Nd4 ke8'), T('The knight can step in between: Nc6 or Nf3.', 'घोड़ा बीच में आ सकता है: Nc6 या Nf3।')),
    esc(pos('Kd1 rd8 kh7'), T('Stepping sideways gets the king off the rook\'s file.', 'बगल में हटने से राजा हाथी की फ़ाइल से बाहर आ जाता है।')),
    legal(pos('Kd1 rd8 kh7'), 'd1', T('d2 is not allowed: the rook still attacks it.', 'd2 की इजाज़त नहीं है: हाथी अब भी उस पर हमला करता है।')),
    legal(pos('Kg1 bc5 kh8'), 'g1', T('f2 is not allowed: the bishop attacks it.', 'f2 की इजाज़त नहीं है: ऊँट उस पर हमला करता है।')),
  ]),

  lessonDef('L1-U09-03', ['Find the check', 'शह ढूँढें'], [
    chk(pos('Qa3 Kg1 kh7')),
    chk(pos('Re1 Kg1 kc8')),
    chk(pos('Nb3 Kg1 kd7')),
    chk(pos('Bd2 Kh1 kd8')),
    chk(pos('Pg4 Kh1 kh6')),
    chk(pos('Rh1 Ka1 kb8')),
    chk(pos('Qd1 Kg1 ke7')),
    chk(pos('Nf4 Kg1 kh8')),
  ]),

  // ---------- U10 checkmate ----------
  lessonDef('L1-U10-01', ['The back-rank mate', 'पिछली पंक्ति की मात'], [
    mate(pos('Ra1 Kg1 kg8 pf7 pg7 ph7'), T('The king is trapped by its own pawns: this is a back-rank mate.', 'राजा अपने ही प्यादों में फँसा है: यह पिछली पंक्ति की मात है।')),
    mate(pos('Rd1 Kg1 kg8 pf7 pg7 ph7')),
    mate(pos('Qd1 Kg1 kg8 pf7 pg7 ph7'), T('The queen does the same job as a rook here.', 'यहाँ रानी वही काम करती है जो हाथी करता।')),
    mate(pos('Ra1 Kg1 kf8 pe7 pf7 pg7')),
    mate(pos('Rd1 Kh2 kb8 pa7 pb7 pc7')),
    mate(pos('Qe1 Kg1 kg8 pf7 pg7 ph7')),
    mate(pos('Rc1 Kh2 ke8 pd7 pe7 pf7')),
    better(pos('Rd1 Kg1 kg8 pf7 pg7 ph7'), ['d1d8', 'd1d7'], 0,
      T('Rd8 is checkmate: the king cannot escape.', 'Rd8 शह और मात है: राजा बच नहीं सकता।'),
      T('Rd7 attacks pawns, but Black can answer it, for example with ...Kf8.', 'Rd7 प्यादों पर हमला करता है, पर काला जवाब दे सकता है, जैसे ...Kf8 से।'),
      T('Always look for checkmate first: it ends the game.', 'सबसे पहले शह और मात ढूँढें: वह खेल ख़त्म कर देती है।'),
      { claims: ['mate'] }),
  ]),

  lessonDef('L1-U10-02', ['Mating with the queen', 'रानी से मात'], [
    mate('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', T('This is the famous Scholar\'s Mate: the queen and bishop attack f7 together.', 'यह मशहूर स्कॉलर्स मेट है: रानी और ऊँट मिलकर f7 पर हमला करते हैं।')),
    mate('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', T('This is the Fool\'s Mate, the fastest checkmate possible. Here you play Black.', 'यह फ़ूल्स मेट है, सबसे तेज़ संभव शह और मात। यहाँ आप काले से खेलते हैं।')),
    mate(pos('Kc7 ka8 Qg3'), T('The queen is protected by her king, so the black king cannot take her.', 'रानी की हिफ़ाज़त उसका राजा करता है, इसलिए काला राजा उसे नहीं मार सकता।')),
    mate(pos('Kc6 ka8 Qh7')),
    mate(pos('Kg6 kg8 Qa1')),
    mate(pos('Kd6 kd8 Qh2')),
    mate(pos('Ke6 ke8 Qa2'), T('The two kings face each other, and the queen finishes on the back rank.', 'दोनों राजा आमने-सामने हैं, और रानी पिछली पंक्ति पर काम पूरा करती है।')),
    mate(pos('Kb6 ka8 Qd1')),
  ]),

  lessonDef('L1-U10-03', ['Mating with the rook', 'हाथी से मात'], [
    mate(pos('Kc6 kc8 Ra1'), T('Your king takes away the squares below, and the rook checks along the edge.', 'आपका राजा नीचे के खाने रोक देता है, और हाथी किनारे पर शह देता है।')),
    mate(pos('Kd6 kd8 Ra2')),
    mate(pos('Kg6 kg8 Rb1')),
    mate(pos('Kc4 ka4 Rh1'), T('The same pattern works on the side of the board.', 'यही तरीक़ा बोर्ड के बगल में भी चलता है।')),
    mate(pos('Kc3 kc1 Rh8')),
    mate(pos('Ke6 ke8 Ra1')),
    better(pos('Kc6 kc8 Ra1'), ['a1a8', 'a1a7'], 0,
      T('Ra8 is checkmate.', 'Ra8 शह और मात है।'),
      T('Ra7 is not even a check: the king steps away.', 'Ra7 शह भी नहीं है: राजा हट जाता है।'),
      T('With a rook and king, the king cuts off the squares and the rook delivers the mate.', 'हाथी और राजा के साथ, राजा खाने रोकता है और हाथी मात देता है।'),
      { claims: ['mate'] }),
    better(pos('Kd6 kd8 Ra2'), ['a2a8', 'a2d2'], 0,
      T('Ra8 is checkmate.', 'Ra8 शह और मात है।'),
      T('Rd2 is not check, because your own king stands on d6.', 'Rd2 शह नहीं है, क्योंकि आपका अपना राजा d6 पर खड़ा है।'),
      T('Check that the line to the king is open before you count on a check.', 'शह पर भरोसा करने से पहले देख लें कि राजा तक की रेखा खुली है।'),
      { claims: ['mate'] }),
  ]),

  // ---------- U11 castling, en passant, promotion ----------
  lessonDef('L1-U11-01', ['Castling', 'कैसलिंग'], [
    mv(CAST, ['e1g1'], T('Castle kingside (the short way).', 'छोटी तरफ़ (राजा की तरफ़) कैसलिंग करें।'),
      T('Move the king two squares towards the h-rook.', 'राजा को h वाले हाथी की तरफ़ दो खाने चलाएँ।'),
      T('In castling the king moves two squares and the rook jumps to the other side of it.', 'कैसलिंग में राजा दो खाने चलता है और हाथी उसके दूसरी तरफ़ कूद जाता है।')),
    mv(CAST, ['e1c1'], T('Castle queenside (the long way).', 'लंबी तरफ़ (रानी की तरफ़) कैसलिंग करें।'),
      T('Move the king two squares towards the a-rook.', 'राजा को a वाले हाथी की तरफ़ दो खाने चलाएँ।'),
      T('The king goes to c1 and the rook to d1.', 'राजा c1 पर जाता है और हाथी d1 पर।')),
    legal(CAST, 'e1', T('g1 and c1 are the two castling moves.', 'g1 और c1 कैसलिंग की दो चालें हैं।')),
    mv(pos('Ke1 Ra1 Rh1 Bf1 ke8', { castle: 'KQ' }), ['e1c1'],
      T('Castle. One side is blocked, so find the side that works.', 'कैसलिंग करें। एक तरफ़ रुकावट है, इसलिए वह तरफ़ ढूँढें जो चलती है।'),
      T('You cannot castle through pieces standing between the king and the rook.', 'राजा और हाथी के बीच खड़े मोहरों के पार कैसलिंग नहीं हो सकती।'),
      T('The bishop on f1 blocks the short side, so you castle long.', 'f1 का ऊँट छोटी तरफ़ रोकता है, इसलिए आप लंबी तरफ़ कैसलिंग करते हैं।')),
    legal(pos('Ke1 Rh1 rf8 kg8', { castle: 'K' }), 'e1', T('You cannot castle through an attacked square: the rook on f8 controls f1.', 'आप हमले वाले खाने के पार कैसलिंग नहीं कर सकते: f8 का हाथी f1 पर क़ाबू रखता है।')),
    legal(pos('Ke1 Rh1 re8 ka8', { castle: 'K' }), 'e1', T('You cannot castle while you are in check.', 'शह में रहते हुए आप कैसलिंग नहीं कर सकते।')),
    better(CAST, ['e1g1', 'e1e2'], 0,
      T('Castling tucks the king away and brings the rook into play.', 'कैसलिंग राजा को सुरक्षित जगह पहुँचाती है और हाथी को खेल में लाती है।'),
      T('Walking the king forward leaves it in the open, and you lose the right to castle.', 'राजा को आगे चलाने से वह खुले में रह जाता है, और आप कैसलिंग का हक़ खो देते हैं।'),
      T('Castling early is one of the best habits in chess.', 'जल्दी कैसलिंग करना शतरंज की सबसे अच्छी आदतों में से एक है।'),
      { noCheck: true }),
    mv(pos('Ke1 Rh1 Pf2 Pg2 Ph2 ke8', { castle: 'K' }), ['e1g1'], T('Castle kingside.', 'छोटी तरफ़ कैसलिंग करें।'),
      T('Move the king two squares towards the rook.', 'राजा को हाथी की तरफ़ दो खाने चलाएँ।'),
      T('The king now sits safely behind its pawns, and the rook is ready to join the game.', 'राजा अब अपने प्यादों के पीछे सुरक्षित है, और हाथी खेल में आने को तैयार है।')),
  ]),

  lessonDef('L1-U11-02', ['En passant', 'आँ पासाँ'], [
    ep(pos('Pe5 pd5 Ke1 ke8', { ep: 'd6' }), 'e5d6', 'd6', 'd5'),
    ep(pos('Pe5 pf5 Ke1 ke8', { ep: 'f6' }), 'e5f6', 'f6', 'f5'),
    legal(pos('Pe5 pd5 Ke1 ke8', { ep: 'd6' }), 'e5', T('d6 is the en passant capture. The pawn on d5 has just jumped past your pawn.', 'd6 आँ पासाँ से मारना है। d5 का प्यादा अभी-अभी आपके प्यादे के बगल से कूदकर निकला है।')),
    tapC(pos('Pe5 pd5 Ke1 ke8', { ep: 'd6' }), ['d6'],
      T('Tap the square your pawn lands on when it captures en passant.', 'आँ पासाँ से मारते समय आपका प्यादा जिस खाने पर उतरता है, उस पर टैप करें।'),
      T('It is the square the black pawn jumped over.', 'यह वह खाना है जिसके ऊपर से काला प्यादा कूदा था।'),
      T('The capturing pawn lands behind the black pawn, on d6.', 'मारने वाला प्यादा काले प्यादे के पीछे, d6 पर उतरता है।')),
    better(pos('Pe5 pd5 Ke1 ke8', { ep: 'd6' }), ['e5d6', 'e5e6'], 0,
      T('exd6 en passant wins a pawn.', 'exd6 आँ पासाँ एक प्यादा जीतता है।'),
      T('e6 wins nothing.', 'e6 कुछ नहीं जीतता।'),
      T('En passant is only allowed on the very next move, so use it or lose it.', 'आँ पासाँ सिर्फ़ ठीक अगली चाल पर मिलता है, इसलिए इस्तेमाल करें वरना खो देंगे।')),
    legal(pos('Pe5 pd5 Ke1 ke8'), 'e5', T('Here the black pawn jumped on an earlier turn, so it is too late: only e6 is possible.', 'यहाँ काला प्यादा पहले की किसी चाल में कूदा था, इसलिए अब देर हो चुकी है: सिर्फ़ e6 मुमकिन है।')),
    ep(pos('Pb5 pa5 Ke1 ke8', { ep: 'a6' }), 'b5a6', 'a6', 'a5'),
    ep(pos('Pg5 ph5 Ke1 ke8', { ep: 'h6' }), 'g5h6', 'h6', 'h5'),
  ]),

  lessonDef('L1-U11-03', ['Promotion', 'प्रमोशन'], [
    mv(pos('Pe7 Kc1 ka8'), ['e7e8q'], PROMO_PROMPT, PROMO_HINT, PROMO_EXPLAIN),
    mv(pos('Pa7 Kh1 ke6'), ['a7a8q'], PROMO_PROMPT, PROMO_HINT, PROMO_EXPLAIN),
    mv(pos('Pb7 ra8 Kh1 ke6'), ['b7a8q'],
      T('Capture the black rook and promote to a queen.', 'काले हाथी को मारें और रानी बनाएँ।'),
      T('A pawn captures diagonally, even on the last rank.', 'प्यादा आख़िरी पंक्ति पर भी तिरछा मारता है।'),
      T('The pawn captured the rook and became a queen in the same move.', 'प्यादे ने हाथी को मारा और उसी चाल में रानी बन गया।'), 'capture'),
    better(pos('Pe7 Kc1 ka8'), ['e7e8q', 'e7e8n'], 0,
      T('A queen is the strongest piece, so promote to a queen almost every time.', 'रानी सबसे ताक़तवर मोहरा है, इसलिए लगभग हर बार रानी बनाएँ।'),
      T('A knight is much weaker than a queen.', 'घोड़ा रानी से बहुत कमज़ोर है।'),
      T('You may choose any piece except a king or a pawn, but the queen is nearly always best.', 'आप राजा और प्यादे को छोड़कर कोई भी मोहरा चुन सकते हैं, पर रानी लगभग हमेशा सबसे अच्छी होती है।'),
      { noCheck: true }),
    legal(pos('Pg7 rh8 Kh1 ke6'), 'g7', T('On the last rank the pawn promotes, whether it moves or captures.', 'आख़िरी पंक्ति पर प्यादा प्रमोट होता है, चाहे वह चले या मारे।')),
    tapC(pos('Pd7 Kh1 ka6'), ['d8'],
      T('Tap the square where this pawn promotes.', 'जिस खाने पर यह प्यादा प्रमोट होगा, उस पर टैप करें।'),
      T('It moves straight ahead to the last rank.', 'यह सीधा आगे आख़िरी पंक्ति तक जाता है।'),
      T('The pawn reaches the 8th rank on d8.', 'प्यादा d8 पर रैंक 8 तक पहुँचता है।')),
    mv(pos('Pf7 Kg1 kh6'), ['f7f8q'], PROMO_PROMPT, PROMO_HINT, T('The new queen on f8 even gives check along the diagonal.', 'f8 की नई रानी तिरछी रेखा पर शह भी देती है।')),
    legal(pos('Pc7 bb8 Kh1 ke6'), 'c7'),
  ]),

  // ---------- U12 draws and stalemate ----------
  lessonDef('L1-U12-01', ['Stalemate: the queen trap', 'स्टेलमेट: रानी का जाल'], [
    duel(pos('Kc7 ka8 Qb2'), 'b2b7', 'b2b6', true),
    duel(pos('Kb6 ka8 Qc2'), 'c2c8', 'c2c7', false),
    duel(pos('Kb6 ka8 Qe2'), 'e2e8', 'e2e5', true),
    duel(pos('Kc7 ka8 Qg6'), 'g6a6', 'g6b6', false),
    duel(pos('Kc7 ka8 Qf5'), 'f5a5', 'f5c5', true),
    duel(pos('Kf7 kh8 Qg1'), 'g1g7', 'g1g6', false),
    duel(pos('Kb6 ka8 Qd2'), 'd2d8', 'd2d6', true),
    duel(pos('Kf7 kh8 Qa5'), 'a5h5', 'a5f5', false),
  ]),

  lessonDef('L1-U12-02', ['Stalemate: the rook trap', 'स्टेलमेट: हाथी का जाल'], [
    duel(pos('Kc7 ka8 Rb3'), 'b3a3', 'b3b7', true),
    duel(pos('Kc7 ka8 Rb5'), 'b5a5', 'b5b7', false),
    duel(pos('Kb6 ka8 Rd7'), 'd7d8', 'd7b7', true),
    duel(pos('Kb6 ka8 Rg7'), 'g7g8', 'g7b7', false),
    duel(pos('Kg6 kh8 Re7'), 'e7e8', 'e7g7', true),
    duel(pos('Kf7 kh8 Rg3'), 'g3h3', 'g3g7', false),
    mate(pos('Kc7 ka8 Rb1'), T('Rb7 would be stalemate. Make sure your opponent has a move.', 'Rb7 स्टेलमेट होता। पक्का करें कि आपके विरोधी के पास कोई चाल बचे।')),
    mate(pos('Kb6 ka8 Rh7'), T('Rb7 would be stalemate here too.', 'यहाँ भी Rb7 स्टेलमेट होता।')),
  ]),

  lessonDef('L1-U12-03', ['Kings, pawns and other draws', 'राजा, प्यादे और ड्रॉ के दूसरे तरीक़े'], [
    better(pos('Kf6 kh8 Pg6'), ['f6f7', 'g6g7'], 1,
      T('Kf7 is stalemate: the king has no move, and the game is drawn.', 'Kf7 स्टेलमेट है: राजा के पास कोई चाल नहीं, और खेल ड्रॉ है।'),
      T('g7+ gives check and keeps the win.', 'g7+ शह देता है और जीत बनाए रखता है।'),
      T('Even with an extra pawn, a careless move can turn a win into a draw. Count the squares the lone king still has.', 'एक फ़ालतू प्यादा होने पर भी, लापरवाह चाल जीत को ड्रॉ में बदल सकती है। अकेले राजा के पास बचे खाने गिनें।'),
      { claims: ['stalemate'], prompt: P_WIN }),
    duel(pos('Kg6 kh8 Qd3'), 'd3d8', 'd3d5', true),
    duel(pos('Kg6 kh8 Qe3'), 'e3e8', 'e3e6', false),
    duel(pos('Kg6 kg8 Qd2'), 'd2d8', 'd2h6', true),
    duel(pos('Kg6 kg8 Qf3'), 'f3a8', 'f3f6', false),
    duel(pos('Kc6 ka8 Qb3'), 'b3b7', 'b3b6', true),
    mate(pos('Kg6 kg8 Qh2'), E_DRAWS),
    mate(pos('Kg6 kg8 Qc1'), E_DRAWS),
  ]),
];
