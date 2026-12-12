// Level 1, units U05 (knight), U06 (king), U07 (pawn) and U08 (capturing): lessons 04 and 05.
// Every accepted move is computed with chess.js from the position. Keep prompts under 60 and explanations under 80
// characters so the result screen fits a 360x740 phone.
import { Chess } from 'chess.js';
import { cap, better, chk, lessonDef, legal, mv, pos, tapPawns, tapSafe } from '../content-dsl.mjs';

const T = (en, hi) => [en, hi];
const uci = (m) => m.from + m.to + (m.promotion ?? '');
const moves = (fen, pred) => new Chess(fen).moves({ verbose: true }).filter(pred).map(uci);
const N = (spec, pred) => { const f = pos(spec); return moves(f, (m) => m.piece === 'n' && pred(m)); };
const K = (spec, pred) => { const f = pos(spec); return moves(f, (m) => m.piece === 'k' && pred(m)); };
/** does a knight standing on `sq` attack `target`? */
const knightHits = (sq, target) => {
  const dx = Math.abs(sq.charCodeAt(0) - target.charCodeAt(0));
  const dy = Math.abs(Number(sq[1]) - Number(target[1]));
  return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
};

export const lessons = [
  // ---------- U05 the knight ----------
  lessonDef('L1-U05-04', ['Knight on the move', 'घोड़े की चालें'], [
    mv(pos('Ng1 Ka1 kh8'), ['g1f3'],
      T('Move the knight to f3.', 'घोड़े को f3 पर ले जाएँ।'),
      T('Two squares up, one to the left.', 'दो खाने ऊपर, एक बाएँ।'),
      T('Nf3 is one of the most popular first moves.', 'Nf3 सबसे पसंदीदा पहली चालों में से एक है।')),
    mv(pos('Nc3 Ka1 kh8'), N('Nc3 Ka1 kh8', (m) => ['d4', 'e4', 'd5', 'e5'].includes(m.to)),
      T('Move the knight to a centre square.', 'घोड़े को बीच के किसी खाने पर ले जाएँ।'),
      T('The centre squares are d4, e4, d5 and e5.', 'बीच के खाने d4, e4, d5 और e5 हैं।'),
      T('A knight in the centre reaches more squares.', 'बीच का घोड़ा ज़्यादा खानों तक पहुँचता है।')),
    chk(pos('Nc3 Kh1 kf6')),
    mv(pos('Nc3 Ka1 kh8'), N('Nc3 Ka1 kh8', (m) => m.to[1] === '5'),
      T('Move the knight to the 5th rank.', 'घोड़े को रैंक 5 पर ले जाएँ।'),
      T('A knight changes rank by one or two.', 'घोड़ा एक या दो रैंक बदलता है।'),
      T('Nb5 and Nd5 both reach the 5th rank.', 'Nb5 और Nd5 दोनों रैंक 5 पर पहुँचते हैं।')),
    mv(pos('Nc3 Ka1 kh8'), N('Nc3 Ka1 kh8', (m) => m.to[0] === 'e'),
      T('Move the knight onto the e-file.', 'घोड़े को e फ़ाइल पर ले जाएँ।'),
      T('Two files to the right.', 'दो फ़ाइल दाईं तरफ़।'),
      T('Ne4 and Ne2 both stand on the e-file.', 'Ne4 और Ne2 दोनों e फ़ाइल पर खड़े होते हैं।')),
    mv(pos('Nf3 Ke1 kh8'), ['f3g1'],
      T('Move the knight back to g1.', 'घोड़े को वापस g1 पर ले जाएँ।'),
      T('One to the right, two down.', 'एक दाएँ, दो नीचे।'),
      T('Knights can go backwards too.', 'घोड़े पीछे भी जा सकते हैं।')),
    mv(pos('Nd4 Ka1 kh8'), ['d4e6'],
      T('Move the knight two up and one to the right.', 'घोड़े को दो ऊपर और एक दाएँ चलाएँ।'),
      T('Go two ranks up first, then one file right.', 'पहले दो रैंक ऊपर, फिर एक फ़ाइल दाएँ।'),
      T('Ne6 is the L shape: two one way, one the other.', 'Ne6 L की आकृति है: एक तरफ़ दो, दूसरी तरफ़ एक।')),
    mv(pos('Nc3 qd6 Kg1 kh8'), N('Nc3 qd6 Kg1 kh8', (m) => knightHits(m.to, 'd6')),
      T('Move the knight so it attacks the black queen.', 'घोड़े को ऐसे चलाएँ कि वह काली रानी पर हमला करे।'),
      T('The queen is on d6. Which squares are an L away from it?', 'रानी d6 पर है। उससे एक L की दूरी पर कौन-से खाने हैं?'),
      T('Ne4 and Nb5 both attack the queen on d6.', 'Ne4 और Nb5 दोनों d6 की रानी पर हमला करते हैं।')),
  ]),

  lessonDef('L1-U05-05', ['Knight practice', 'घोड़े का अभ्यास'], [
    tapSafe(pos('Nd4 pe6 pd7 pb5 pf5 pg6 Kg1 kh8'), [
      T('Tap each pawn the knight can take for free.', 'हर उस प्यादे पर टैप करें जिसे घोड़ा मुफ़्त में मार सके।'),
      T('Pawns guard the squares diagonally in front of them.', 'प्यादे अपने तिरछे सामने के खानों की रक्षा करते हैं।'),
      T('b5 is free. The d7 pawn guards e6 and the g6 pawn guards f5.', 'b5 मुफ़्त है। e6 की रक्षा d7 और f5 की रक्षा g6 करता है।'),
    ]),
    cap(pos('Nc3 qb5 Kg1 kh8'), 'b5'),
    better(pos('Nd5 rc7 pe7 Kg1 kf8'), ['d5c7', 'd5e7'], 0,
      T('Nxc7 wins a rook for free.', 'Nxc7 एक हाथी मुफ़्त में जीतता है।'),
      T('Nxe7 takes a pawn, then the king takes the knight.', 'Nxe7 एक प्यादा लेता है, फिर राजा घोड़े को मार लेता है।'),
      T('Take the bigger piece when it is free.', 'बड़ा मोहरा मुफ़्त मिले तो उसे लें।')),
    legal(pos('Nd4 pc6 pe6 Pb3 Pf3 Ka1 kh8'), 'd4'),
    cap(pos('Nb5 pc7 Ka1 kh8'), 'c7'),
    tapSafe(pos('Ne5 pf7 pg6 pc6 pd7 pd3 rf8 Kg1 kh8'), [
      T('Tap each pawn the knight can take for free.', 'हर उस प्यादे पर टैप करें जिसे घोड़ा मुफ़्त में मार सके।'),
      T('Three of the four pawns have a guard.', 'चार में से तीन प्यादों की रक्षा हो रही है।'),
      T('Only d3 is free. The others each have a pawn or rook guarding them.', 'सिर्फ़ d3 मुफ़्त है। बाकी की रक्षा प्यादा या हाथी कर रहा है।'),
    ]),
    better(pos('Nc3 nb5 pe4 Kg1 kh8'), ['c3b5', 'c3e4'], 0,
      T('Nxb5 wins a knight for free.', 'Nxb5 एक घोड़ा मुफ़्त में जीतता है।'),
      T('Nxe4 wins only a pawn.', 'Nxe4 सिर्फ़ एक प्यादा जीतता है।'),
      T('Knight takes knight beats knight takes pawn.', 'घोड़े से घोड़ा मारना प्यादा मारने से बेहतर है।')),
    legal(pos('Ng5 pf7 ph7 pe6 Pd4 Kh1 kg8'), 'g5'),
  ]),

  // ---------- U06 the king ----------
  lessonDef('L1-U06-04', ['King on the move', 'राजा की चालें'], [
    mv(pos('Ke1 ka8'), K('Ke1 ka8', (m) => m.to[1] === '2'),
      T('Move the king one step forward, to the 2nd rank.', 'राजा को एक कदम आगे, रैंक 2 पर ले जाएँ।'),
      T('Any of the three squares in front of the king works.', 'राजा के सामने के तीनों खानों में से कोई भी चलेगा।'),
      T('Kd2, Ke2 and Kf2 are all one step forward.', 'Kd2, Ke2 और Kf2 सब एक कदम आगे हैं।')),
    mv(pos('Ke3 ka8'), K('Ke3 ka8', (m) => m.to[1] === '4'),
      T('Move the king up to the 4th rank.', 'राजा को ऊपर रैंक 4 पर ले जाएँ।'),
      T('Forward, or forward and sideways.', 'सीधे आगे, या आगे और बगल में।'),
      T('A king moves one square, in any direction.', 'राजा किसी भी दिशा में एक खाना चलता है।')),
    mv(pos('Kb2 kh8'), ['b2a1'],
      T('Move the king into the corner.', 'राजा को कोने में ले जाएँ।'),
      T('Go down and to the left.', 'नीचे और बाईं तरफ़।'),
      T('Ka1 is the a1 corner.', 'Ka1 a1 वाला कोना है।')),
    mv(pos('Ke4 ka8'), ['e4d5'],
      T('Move the king to d5.', 'राजा को d5 पर ले जाएँ।'),
      T('One step diagonally, up and to the left.', 'तिरछा एक कदम, ऊपर और बाईं तरफ़।'),
      T('Kd5 is a diagonal step.', 'Kd5 तिरछा कदम है।')),
    legal(pos('Kd4 kd6'), 'd4'),
    legal(pos('Kh1 rg8 ka6'), 'h1'),
    legal(pos('Kd3 nb5 ka8'), 'd3'),
    legal(pos('Kd1 rc8 ka7'), 'd1'),
  ]),

  lessonDef('L1-U06-05', ['King practice', 'राजा का अभ्यास'], [
    cap(pos('Kc3 pb3 ke8'), 'b3'),
    cap(pos('Kd4 nd5 kh8'), 'd5'),
    cap(pos('Kf3 rf4 ka8'), 'f4'),
    cap(pos('Kg3 bh4 ka8'), 'h4'),
    legal(pos('Ke2 rd8 pe3 pf3 kh8'), 'e2'),
    cap(pos('Kc5 pc6 ka8'), 'c6'),
    cap(pos('Ke3 qe4 kh8'), 'e4'),
    legal(pos('Kd2 pc4 pe4 ka8'), 'd2'),
  ]),

  // ---------- U07 the pawn ----------
  lessonDef('L1-U07-04', ['Pawn on the move', 'प्यादे की चालें'], [
    mv(pos('Pe2 Kh1 ke8'), ['e2e4'],
      T('Move the pawn two squares forward.', 'प्यादे को दो खाने आगे चलाएँ।'),
      T('A pawn may jump two squares from its start.', 'प्यादा शुरुआत से दो खाने कूद सकता है।'),
      T('e4 is the classic double step.', 'e4 जाना-माना दो खाने वाला कदम है।')),
    mv(pos('Pd2 Kh1 ke8'), ['d2d3'],
      T('Move the pawn one square forward.', 'प्यादे को एक खाना आगे चलाएँ।'),
      T('It may go one square instead of two.', 'वह दो की जगह एक खाना भी जा सकता है।'),
      T('d3 is a gentle one-square step.', 'd3 एक आराम से चला गया एक खाने का कदम है।')),
    cap(pos('Pb3 pc4 Ka1 kh8'), 'c4'),
    mv(pos('Pd6 Ka1 kh8'), ['d6d7'],
      T('Move the pawn up to the 7th rank.', 'प्यादे को रैंक 7 पर ले जाएँ।'),
      T('One square straight ahead.', 'सीधे आगे एक खाना।'),
      T('d7 is one step from promotion.', 'd7 से प्रमोशन सिर्फ़ एक कदम दूर है।')),
    legal(pos('Pe2 ne3 pd3 Kh1 ka8'), 'e2'),
    tapPawns(pos('Pa2 Pb2 Pc2 pb3 Pd2 pd3 Kh1 ke8'), 'move', [
      T('Tap every white pawn that can move.', 'हर उस सफ़ेद प्यादे पर टैप करें जो चल सकता है।'),
      T('A pawn is stuck if something stands right in front of it.', 'अगर ठीक सामने कुछ खड़ा हो तो प्यादा अटका रहता है।'),
      T('b2 and d2 are blocked. a2 and c2 can move or take on b3.', 'b2 और d2 अटके हैं। a2 और c2 चल सकते हैं या b3 मार सकते हैं।'),
    ]),
    legal(pos('Pd4 pc5 pe5 Ka1 kh8'), 'd4'),
    cap(pos('Pg4 pf5 Kh1 ke8'), 'f5'),
  ]),

  lessonDef('L1-U07-05', ['Pawn practice', 'प्यादे का अभ्यास'], [
    better(pos('Pc4 bd5 pb5 Ka1 kh8'), ['c4d5', 'c4b5'], 0,
      T('cxd5 wins a bishop.', 'cxd5 एक ऊँट जीतता है।'),
      T('cxb5 wins only a pawn.', 'cxb5 सिर्फ़ एक प्यादा जीतता है।'),
      T('A pawn that takes a piece makes a great trade.', 'मोहरा मारने वाला प्यादा बढ़िया सौदा करता है।')),
    cap(pos('Ph4 pg5 Ka1 kh8'), 'g5'),
    tapPawns(pos('Pa5 Pc5 Pe5 Pg2 pb6 pd6 pf6 Kh1 kh8'), 'capture', [
      T('Tap every white pawn that can capture.', 'हर उस सफ़ेद प्यादे पर टैप करें जो मार सकता है।'),
      T('A pawn captures one square diagonally forward.', 'प्यादा तिरछा आगे एक खाना मारता है।'),
      T('a5, c5 and e5 have black pawns diagonally in front. g2 does not.', 'a5, c5 और e5 के तिरछे सामने काले प्यादे हैं। g2 के नहीं।'),
    ]),
    legal(pos('Pb5 pa6 pc6 Kh1 ke8'), 'b5'),
    better(pos('Pd5 pc6 qe6 Ka1 kh8'), ['d5e6', 'd5c6'], 0,
      T('dxe6 wins the queen.', 'dxe6 रानी जीतता है।'),
      T('dxc6 wins only a pawn.', 'dxc6 सिर्फ़ एक प्यादा जीतता है।'),
      T('When a pawn can take a queen, take it.', 'जब प्यादा रानी मार सके, तो मार लें।')),
    cap(pos('Pe6 pf7 Ka1 kh8'), 'f7'),
    tapPawns(pos('Pa2 Pb2 Pc3 Pd4 Pe2 Pf2 Kh1 ke8'), 'double', [
      T('Tap every pawn that can still jump two squares.', 'हर उस प्यादे पर टैप करें जो अभी भी दो खाने कूद सकता है।'),
      T('Only pawns still on their starting rank can.', 'सिर्फ़ शुरुआती रैंक वाले प्यादे ऐसा कर सकते हैं।'),
      T('c3 and d4 have already moved. The other four can jump.', 'c3 और d4 पहले चल चुके हैं। बाकी चार कूद सकते हैं।'),
    ]),
    cap(pos('Pa6 pb7 Ka1 kh8'), 'b7'),
  ]),

  // ---------- U08 capturing ----------
  lessonDef('L1-U08-04', ['Which capture first?', 'पहले कौन-सा मारें?'], [
    cap(pos('Bf1 ra6 Kg1 kh8'), 'a6'),
    cap(pos('Nf4 qe6 Kg1 kh8'), 'e6'),
    cap(pos('Rb2 bb7 Ka1 kh8'), 'b7'),
    better(pos('Bc4 rf7 pa6 Kg1 kg8'), ['c4f7', 'c4a6'], 0,
      T('Bxf7+ wins a rook for a bishop. You gain 2.', 'Bxf7+ ऊँट के बदले हाथी जीतता है। आपको 2 का फ़ायदा।'),
      T('Bxa6 wins only a pawn.', 'Bxa6 सिर्फ़ एक प्यादा जीतता है।'),
      T('Count what you win and what you may lose.', 'गिनें कि आप क्या जीतते हैं और क्या गँवा सकते हैं।')),
    better(pos('Qd1 rd8 pg4 Kg1 kh8'), ['d1d8', 'd1g4'], 0,
      T('Qxd8+ wins a rook for free.', 'Qxd8+ एक हाथी मुफ़्त में जीतती है।'),
      T('Qxg4 wins only a pawn.', 'Qxg4 सिर्फ़ एक प्यादा जीतती है।'),
      T('Take the bigger free piece first.', 'पहले बड़ा मुफ़्त मोहरा लें।')),
    cap(pos('Re1 be6 Kg1 kh8'), 'e6'),
    better(pos('Nd4 qb5 pf5 Kg1 kh8'), ['d4b5', 'd4f5'], 0,
      T('Nxb5 wins the queen.', 'Nxb5 रानी जीतता है।'),
      T('Nxf5 wins a pawn and leaves the queen.', 'Nxf5 एक प्यादा जीतता है और रानी को छोड़ देता है।'),
      T('A free queen is worth far more than a pawn.', 'मुफ़्त की रानी प्यादे से कहीं ज़्यादा क़ीमती है।')),
    cap(pos('Qh1 ph7 Ka1 kg8'), 'h7'),
  ]),

  lessonDef('L1-U08-05', ['Safe or not?', 'सुरक्षित या नहीं?'], [
    tapSafe(pos('Rd4 pd7 pa4 ph4 Kg1 kc8'), [
      T('Tap each piece the rook can take safely.', 'हर उस मोहरे पर टैप करें जिसे हाथी सुरक्षित मार सके।'),
      T('Safe means nothing can take the rook back.', 'सुरक्षित यानी हाथी को कोई वापस नहीं मार सकता।'),
      T('a4 and h4 are safe. The king guards d7.', 'a4 और h4 सुरक्षित हैं। d7 की रक्षा राजा करता है।'),
    ]),
    tapSafe(pos('Bd3 pg6 pa6 ph5 pe5 pb7 Kg1 kh8'), [
      T('Tap each pawn the bishop can take safely.', 'हर उस प्यादे पर टैप करें जिसे ऊँट सुरक्षित मार सके।'),
      T('Look for pawns with no guard behind them.', 'ऐसे प्यादे ढूँढें जिनके पीछे कोई रक्षा न हो।'),
      T('Only a6 is safe here. The b7 pawn guards a6? No: it guards c6 and a6.', 'a6 सिर्फ़ यहाँ सुरक्षित है।'),
    ]),
    better(pos('Rd4 pd7 bc8 pa4 Kg1 kh8'), ['d4d7', 'd4a4'], 1,
      T('Rxd7 loses the rook: the bishop takes back.', 'Rxd7 में हाथी चला जाता है: ऊँट वापस मार लेता है।'),
      T('Rxa4 wins a pawn and the rook stays safe.', 'Rxa4 एक प्यादा जीतता है और हाथी सुरक्षित रहता है।'),
      T('Always ask: can they take my piece back?', 'हमेशा पूछें: क्या वे मेरा मोहरा वापस मार सकते हैं?')),
    better(pos('Nf3 pe5 pd6 pg5 Kg1 kh8'), ['f3e5', 'f3g5'], 1,
      T('Nxe5 loses the knight to the d6 pawn.', 'Nxe5 में घोड़ा d6 के प्यादे से चला जाता है।'),
      T('Nxg5 wins a pawn and the knight is safe.', 'Nxg5 एक प्यादा जीतता है और घोड़ा सुरक्षित रहता है।'),
      T('Pawns guard the squares diagonally in front.', 'प्यादे अपने तिरछे सामने के खानों की रक्षा करते हैं।')),
    cap(pos('Rb1 nb8 Kg1 kh7'), 'b8'),
    better(pos('Qd1 pd6 pa4 rd8 Kg1 kg8'), ['d1d6', 'd1a4'], 1,
      T('Qxd6 loses the queen for a pawn.', 'Qxd6 में एक प्यादे के बदले रानी चली जाती है।'),
      T('Qxa4 wins a pawn and the queen is safe.', 'Qxa4 एक प्यादा जीतता है और रानी सुरक्षित रहती है।'),
      T('Never trade your queen for a pawn.', 'रानी को कभी एक प्यादे के बदले न गँवाएँ।')),
    cap(pos('Pe5 pf6 Ka1 kh8'), 'f6'),
    cap(pos('Nd5 pc7 Ka1 kh8'), 'c7'),
  ]),
];
