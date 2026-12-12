// Level 1, units U03 (bishop) and U04 (queen): lessons 04 and 05.
// Every accepted move is computed with chess.js from the position, so no answer is hand-written.
import { Chess } from 'chess.js';
import { cap, better, chk, lessonDef, legal, mv, pos, tapSafe } from '../content-dsl.mjs';

const uci = (m) => m.from + m.to + (m.promotion ?? '');
const moves = (fen, pred) => new Chess(fen).moves({ verbose: true }).filter(pred).map(uci);
const only = (fen, piece, pred) => moves(fen, (m) => m.piece === piece && pred(m));

const B = (spec, pred) => only(pos(spec), 'b', pred);
const Q = (spec, pred) => only(pos(spec), 'q', pred);

export const lessons = [
  // ---------- U03 the bishop ----------
  lessonDef('L1-U03-04', ['Bishop on the move', 'ऊँट की चालें'], [
    mv(pos('Bc1 Kh1 ke8'), B('Bc1 Kh1 ke8', (m) => ['a1', 'b2', 'c3', 'd4', 'e5', 'f6', 'g7', 'h8'].includes(m.to)),
      ['Move the bishop onto the long diagonal from a1 to h8.', 'ऊँट को a1 से h8 तक की लंबी तिरछी रेखा पर ले जाएँ।'],
      ['The bishop is on c1. Which of its diagonals touches the long diagonal?', 'ऊँट c1 पर है। उसकी कौन-सी तिरछी रेखा लंबी तिरछी रेखा को छूती है?'],
      ['Bb2 steps onto the long diagonal, where a bishop sees the whole board.', 'Bb2 लंबी तिरछी रेखा पर आता है, जहाँ से ऊँट पूरा बोर्ड देखता है।']),
    mv(pos('Bc1 Kh1 ke8'), B('Bc1 Kh1 ke8', (m) => m.to === 'h6'),
      ['Move the bishop to the far end of its diagonal, on h6.', 'ऊँट को उसकी तिरछी रेखा के दूसरे छोर, h6 पर ले जाएँ।'],
      ['Go up and to the right until the edge of the board.', 'ऊपर और दाईं तरफ़ बोर्ड के किनारे तक जाएँ।'],
      ['Bh6 slides five squares along one diagonal in a single move.', 'Bh6 एक ही चाल में एक तिरछी रेखा पर पाँच खाने चलता है।']),
    chk(pos('Bb2 Kh1 kd6')),
    chk(pos('Bf1 Ka1 kg6')),
    mv(pos('Bc1 Kh1 kb8'), B('Bc1 Kh1 kb8', (m) => m.to[1] === '5'),
      ['Move the bishop to the 5th rank.', 'ऊँट को रैंक 5 पर ले जाएँ।'],
      ['Count the ranks as the bishop climbs its diagonal.', 'ऊँट के तिरछे चढ़ते समय रैंक गिनते जाएँ।'],
      ['Bg5 reaches the 5th rank, four ranks up from c1.', 'Bg5 रैंक 5 पर पहुँचता है, c1 से चार रैंक ऊपर।']),
    mv(pos('Ba1 Kh2 kb8'), B('Ba1 Kh2 kb8', (m) => m.to === 'h8'),
      ['Move the bishop all the way along the long diagonal.', 'ऊँट को लंबी तिरछी रेखा पर पूरी तरह आगे तक ले जाएँ।'],
      ['It goes from one corner to the opposite corner.', 'वह एक कोने से सामने वाले कोने तक जाता है।'],
      ['Bh8 crosses the whole board in one move. It even checks the king on b8.', 'Bh8 एक चाल में पूरा बोर्ड पार करता है। यह b8 के राजा को शह भी देता है।']),
    mv(pos('Bf1 Kh1 ke8'), B('Bf1 Kh1 ke8', (m) => m.to[0] === 'd'),
      ['Move the bishop onto the d-file.', 'ऊँट को d फ़ाइल पर ले जाएँ।'],
      ['The bishop must stay on its diagonal. Which square on it is on the d-file?', 'ऊँट को अपनी तिरछी रेखा पर ही रहना है। उस पर d फ़ाइल का कौन-सा खाना है?'],
      ['Bd3 stands on the d-file after moving along the f1 to a6 diagonal.', 'f1 से a6 की तिरछी रेखा पर चलकर Bd3 d फ़ाइल पर खड़ा होता है।']),
    mv(pos('Bc1 Kh1 ke8'), B('Bc1 Kh1 ke8', (m) => m.to === 'e3'),
      ['Move the bishop two squares up and to the right, to e3.', 'ऊँट को दो खाने ऊपर और दाईं तरफ़, e3 पर ले जाएँ।'],
      ['Each step goes one file right and one rank up.', 'हर कदम में एक फ़ाइल दाएँ और एक रैंक ऊपर जाना है।'],
      ['Be3 is a classic square: it watches the long a7 to g1 diagonal.', 'Be3 एक जाना-माना खाना है: यह a7 से g1 की लंबी तिरछी रेखा पर नज़र रखता है।']),
  ]),

  lessonDef('L1-U03-05', ['Bishop practice', 'ऊँट का अभ्यास'], [
    tapSafe(pos('Bd4 pf6 pg7 pb6 Kg1 kh8'), [
      ['Tap each pawn the bishop can take for free.', 'हर उस प्यादे पर टैप करें जिसे ऊँट मुफ़्त में मार सके।'],
      ['One pawn is guarded by another pawn.', 'एक प्यादे की रक्षा दूसरा प्यादा कर रहा है।'],
      ['b6 is free. The g7 pawn guards f6, so Bxf6 loses the bishop.', 'b6 मुफ़्त है। f6 की रक्षा g7 का प्यादा करता है, इसलिए Bxf6 से ऊँट चला जाएगा।'],
    ]),
    cap(pos('Bc4 rf7 Kg1 kh8'), 'f7'),
    better(pos('Bc4 pf7 pa6 Kg1 kg8'), ['c4f7', 'c4a6'], 1,
      ['Bxf7+ takes a pawn, but the king takes the bishop back.', 'Bxf7+ एक प्यादा मारता है, पर राजा ऊँट को वापस मार लेता है।'],
      ['Bxa6 takes a pawn and the bishop is safe.', 'Bxa6 एक प्यादा मारता है और ऊँट सुरक्षित रहता है।'],
      ['A capture that loses your bishop for a pawn is a bad trade.', 'जिस चाल में एक प्यादे के बदले ऊँट चला जाए, वह बुरा सौदा है।']),
    legal(pos('Bg5 pe7 ph6 Pf3 Kh1 ke8'), 'g5'),
    cap(pos('Bf4 pc7 Ka1 kh8'), 'c7'),
    tapSafe(pos('Be4 pc6 pg6 ph7 Kg1 ke8'), [
      ['Tap every black pawn the bishop can take for free.', 'काले के हर उस प्यादे पर टैप करें जिसे ऊँट मुफ़्त में मार सके।'],
      ['Look for a pawn with no other pawn behind it.', 'ऐसा प्यादा ढूँढें जिसके पीछे कोई और प्यादा न हो।'],
      ['c6 is free (and Bxc6+ is check). The h7 pawn guards g6.', 'c6 मुफ़्त है (और Bxc6+ शह भी है)। g6 की रक्षा h7 का प्यादा करता है।'],
    ]),
    legal(pos('Bc3 pb4 pd4 Kh1 ke8'), 'c3'),
    cap(pos('Bb2 qg7 Kh1 kh8'), 'g7', { extra: ['Queen for a bishop: a huge gain.', 'ऊँट के बदले रानी: बहुत बड़ा फ़ायदा।'] }),
  ]),

  // ---------- U04 the queen ----------
  lessonDef('L1-U04-04', ['Queen on the move', 'रानी की चालें'], [
    mv(pos('Qa1 Kh2 ke8'), Q('Qa1 Kh2 ke8', (m) => m.to[1] === '8'),
      ['Move the queen to the 8th rank.', 'रानी को रैंक 8 पर ले जाएँ।'],
      ['The queen can go straight up the file or along the long diagonal.', 'रानी फ़ाइल पर सीधे ऊपर या लंबी तिरछी रेखा पर जा सकती है।'],
      ['Qa8 and Qh8 both reach the 8th rank, and both give check.', 'Qa8 और Qh8 दोनों रैंक 8 पर पहुँचते हैं, और दोनों शह देते हैं।']),
    mv(pos('Qd4 Ka1 kb8'), Q('Qd4 Ka1 kb8', (m) => m.to[0] === 'h'),
      ['Move the queen to the h-file.', 'रानी को h फ़ाइल पर ले जाएँ।'],
      ['She can go sideways along the rank or diagonally.', 'वह रैंक पर बगल में या तिरछी जा सकती है।'],
      ['Qh4 slides along the 4th rank, and Qh8 slides up the long diagonal.', 'Qh4 रैंक 4 पर चलती है, और Qh8 लंबी तिरछी रेखा पर ऊपर जाती है।']),
    chk(pos('Qd1 Kh1 ke8')),
    chk(pos('Qa1 Kh1 kg5')),
    mv(pos('Qa1 Kh2 kb8'), Q('Qa1 Kh2 kb8', (m) => m.to === 'h8'),
      ['Move the queen along the long diagonal to h8.', 'रानी को लंबी तिरछी रेखा पर h8 तक ले जाएँ।'],
      ['It is one long diagonal move from a1.', 'a1 से यह एक लंबी तिरछी चाल है।'],
      ['Qh8 crosses the board and checks the king on b8.', 'Qh8 बोर्ड पार करती है और b8 के राजा को शह देती है।']),
    mv(pos('Qd1 Kh2 ka8'), Q('Qd1 Kh2 ka8', (m) => m.to[1] === '4'),
      ['Move the queen to the 4th rank.', 'रानी को रैंक 4 पर ले जाएँ।'],
      ['There are three ways: straight up, or along either diagonal.', 'इसके तीन तरीके हैं: सीधे ऊपर, या किसी भी तिरछी रेखा पर।'],
      ['Qd4, Qa4 and Qg4 all reach the 4th rank.', 'Qd4, Qa4 और Qg4 सभी रैंक 4 पर पहुँचते हैं।']),
    mv(pos('Qd4 Ka1 kb8'), Q('Qd4 Ka1 kb8', (m) => Math.max(Math.abs(m.from.charCodeAt(0) - m.to.charCodeAt(0)), Math.abs(Number(m.from[1]) - Number(m.to[1]))) === 1),
      ['Move the queen exactly one square, in any direction.', 'रानी को किसी भी दिशा में ठीक एक खाना चलाएँ।'],
      ['The queen can move a short way as well as a long way.', 'रानी थोड़ा भी चल सकती है और बहुत दूर तक भी।'],
      ['Any of the eight squares around her is fine.', 'उसके आसपास के आठों खानों में से कोई भी ठीक है।']),
    mv(pos('Qa5 Kh1 kh8'), Q('Qa5 Kh1 kh8', (m) => m.to[0] === 'd'),
      ['Move the queen onto the d-file.', 'रानी को d फ़ाइल पर ले जाएँ।'],
      ['Along the rank, or along a diagonal: look for the squares on the d-file.', 'रैंक पर या तिरछी रेखा पर: d फ़ाइल के खाने ढूँढें।'],
      ['Qd5, Qd8 and Qd2 all stand on the d-file.', 'Qd5, Qd8 और Qd2 सभी d फ़ाइल पर खड़ी होती हैं।']),
  ]),

  lessonDef('L1-U04-05', ['Queen practice', 'रानी का अभ्यास'], [
    tapSafe(pos('Qd4 pd7 pa7 ph4 Kg1 ke8'), [
      ['Tap each pawn the queen can take for free.', 'हर उस प्यादे पर टैप करें जिसे रानी मुफ़्त में मार सके।'],
      ['The queen is far too valuable to lose for a pawn.', 'रानी एक प्यादे के बदले गँवाने के लिए बहुत क़ीमती है।'],
      ['The pawns on a7 and h4 are free. The d7 pawn is guarded by the king.', 'a7 और h4 के प्यादे मुफ़्त हैं। d7 के प्यादे की रक्षा राजा करता है।'],
    ]),
    cap(pos('Qc2 rc7 Kg1 kg8'), 'c7'),
    better(pos('Qd4 rd8 pg7 Kg1 kh8'), ['d4d8', 'd4g7'], 0,
      ['Qxd8+ wins a whole rook for free.', 'Qxd8+ एक पूरा हाथी मुफ़्त में जीतती है।'],
      ['Qxg7+ takes a pawn, but the king takes the queen.', 'Qxg7+ एक प्यादा मारती है, पर राजा रानी को मार लेता है।'],
      ['Never trade your queen for a pawn.', 'रानी को कभी एक प्यादे के बदले न गँवाएँ।']),
    legal(pos('Qd5 pd7 pb7 pg5 Kg1 ke8'), 'd5'),
    cap(pos('Qb3 bf7 Kg1 kh8'), 'f7'),
    tapSafe(pos('Qe4 pe7 pb4 pg6 Kg1 kd8'), [
      ['Tap every black pawn the queen can take for free.', 'काले के हर उस प्यादे पर टैप करें जिसे रानी मुफ़्त में मार सके।'],
      ['Check which pawns have the black king next to them.', 'देखें किन प्यादों के बगल में काला राजा है।'],
      ['The pawns on b4 and g6 are free. The e7 pawn is guarded by the king.', 'b4 और g6 के प्यादे मुफ़्त हैं। e7 के प्यादे की रक्षा राजा करता है।'],
    ]),
    better(pos('Qd4 qd7 pa4 Kg1 kg8'), ['d4d7', 'd4a4'], 0,
      ['Qxd7 wins the black queen for free.', 'Qxd7 काली रानी को मुफ़्त में जीत लेती है।'],
      ['Qxa4 takes a pawn, and then the black queen takes yours.', 'Qxa4 एक प्यादा मारती है, और फिर काली रानी आपकी रानी को मार लेती है।'],
      ['Before you capture, check what the other side can take back.', 'मारने से पहले देखें कि सामने वाला क्या वापस मार सकता है।']),
    legal(pos('Qe5 pe7 Kh1 kg8'), 'e5'),
  ]),
];
