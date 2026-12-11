// Level 1, units U03 (bishop), U04 (queen), U05 (knight, lessons 02-03) and U06 (king): lessons 01 to 03.
import { cap, better, lessonDef, legal, pos } from '../content-dsl.mjs';

export const lessons = [
  // ---------- U03 the bishop ----------
  lessonDef('L1-U03-01', ['How the bishop moves', 'ऊँट कैसे चलता है'], [
    legal(pos('Bc1 Kh1 ke8'), 'c1', ['A bishop always stays on the same colour of square it started on.', 'ऊँट हमेशा उसी रंग के खानों पर रहता है जिस पर वह शुरू हुआ था।']),
    legal(pos('Bd4 Kh1 ka8'), 'd4', ['In the centre a bishop reaches 13 squares.', 'बीच में ऊँट 13 खानों तक पहुँचता है।']),
    legal(pos('Bh1 Ka1 kc8'), 'h1', ['In a corner a bishop has just one diagonal to use.', 'कोने में ऊँट के पास इस्तेमाल करने के लिए सिर्फ़ एक तिरछी रेखा होती है।']),
    legal(pos('Be5 Kh1 ka8'), 'e5'),
    legal(pos('Bb2 Ke1 ke8'), 'b2'),
    legal(pos('Bg6 Ka1 kb8'), 'g6'),
    legal(pos('Bf3 Kc1 kd8'), 'f3'),
    legal(pos('Ba6 Kh1 kh8'), 'a6'),
  ]),

  lessonDef('L1-U03-02', ['Bishops and blockers', 'ऊँट और रुकावटें'], [
    legal(pos('Bd4 Pe5 Kh1 ka8'), 'd4', ['Your own pawn on e5 stops the bishop on that diagonal.', 'e5 पर आपका अपना प्यादा उस तिरछी रेखा पर ऊँट को रोक देता है।']),
    legal(pos('Bd4 pe5 Kh1 ka8'), 'd4', ['The bishop may capture the pawn on e5, but not go past it.', 'ऊँट e5 का प्यादा मार सकता है, पर उससे आगे नहीं जा सकता।']),
    legal(pos('Bc1 Pb2 Kh1 ke8'), 'c1', ['The pawn on b2 blocks one diagonal completely.', 'b2 का प्यादा एक तिरछी रेखा को पूरी तरह रोक देता है।']),
    legal(pos('Bf4 pc7 Pg3 Ka1 kh8'), 'f4'),
    legal(pos('Be4 Nd5 pg6 Ka1 kh8'), 'e4'),
    legal(pos('Bb5 pd7 pa4 Kg1 kg8'), 'b5'),
    legal(pos('Bh6 pg7 Kc1 ke8'), 'h6', ['Your king on c1 blocks the long diagonal, so the bishop stops on d2.', 'c1 पर आपका राजा लंबी तिरछी रेखा रोकता है, इसलिए ऊँट d2 पर रुक जाता है।']),
    legal(pos('Bd3 Pe4 Nc2 Kh1 ke8'), 'd3'),
  ]),

  lessonDef('L1-U03-03', ['Capturing with the bishop', 'ऊँट से मारना'], [
    cap(pos('Bc1 pg5 Kh1 ke8'), 'g5'),
    cap(pos('Bb2 nf6 Ka1 kg8'), 'f6'),
    cap(pos('Bf1 pa6 Kg1 kh8'), 'a6'),
    cap(pos('Bd5 rg8 Ka1 kb8'), 'g8', { extra: ['A bishop for a rook is a great trade: a rook is worth more.', 'ऊँट के बदले हाथी जीतना बढ़िया सौदा है: हाथी की क़ीमत ज़्यादा है।'] }),
    cap(pos('Bg2 qa8 Kh1 ke8'), 'a8'),
    better(pos('Bf1 qd3 rh7 Ka1 kg8'), ['f1d3', 'f1h3'], 0,
      ['Bxd3 wins the queen for free.', 'Bxd3 रानी को मुफ़्त में जीत लेता है।'],
      ['Bh3 ignores the free queen.', 'Bh3 मुफ़्त की रानी को छोड़ देता है।'],
      ['Always look for free captures before any quiet move.', 'किसी भी शांत चाल से पहले हमेशा मुफ़्त के मारने के मौक़े देखें।']),
    legal(pos('Bd4 pe5 pc3 Kh1 ka8'), 'd4', ['The bishop can take either pawn.', 'ऊँट दोनों में से कोई भी प्यादा मार सकता है।']),
    legal(pos('Bc4 pf7 pa6 Kg1 kh8'), 'c4'),
  ]),

  // ---------- U04 the queen ----------
  lessonDef('L1-U04-01', ['How the queen moves', 'रानी कैसे चलती है'], [
    legal(pos('Qd4 Kh1 ka8'), 'd4', ['In the centre the queen reaches 27 squares. She is the strongest piece.', 'बीच में रानी 27 खानों तक पहुँचती है। वह सबसे ताक़तवर मोहरा है।']),
    legal(pos('Qa1 Kh3 kg8'), 'a1'),
    legal(pos('Qh5 Ka1 kb8'), 'h5'),
    legal(pos('Qe3 Kh1 ka8'), 'e3'),
    legal(pos('Qc6 Kg1 kh3'), 'c6'),
    legal(pos('Qg7 Kc1 ka5'), 'g7'),
    legal(pos('Qb3 Kh1 kg6'), 'b3'),
    legal(pos('Qf8 Kh2 kc3'), 'f8'),
  ]),

  lessonDef('L1-U04-02', ['The queen and blockers', 'रानी और रुकावटें'], [
    legal(pos('Qd4 Pd5 Pf4 Kh1 ka8'), 'd4', ['Two of your own pawns shorten the queen\'s reach.', 'आपके अपने दो प्यादे रानी की पहुँच छोटी कर देते हैं।']),
    legal(pos('Qd4 pd6 pf6 pb4 Kh1 ka8'), 'd4'),
    legal(pos('Qa1 Pb2 Nc1 Kh3 kg8'), 'a1', ['Your pieces block two directions, so the queen can only go up the a-file.', 'आपके मोहरे दो दिशाएँ रोकते हैं, इसलिए रानी सिर्फ़ a फ़ाइल पर ऊपर जा सकती है।']),
    legal(pos('Qe4 pe7 pb7 Kg2 kh8'), 'e4'),
    legal(pos('Qc3 Bd4 pc6 Kg1 ke8'), 'c3'),
    legal(pos('Qh1 Ng1 Pg2 Ka1 kb8'), 'h1'),
    legal(pos('Qd5 pg5 rd7 Nf3 Kg1 kh8'), 'd5'),
    legal(pos('Qf3 Pf4 Pg3 ra8 Kh1 ke8'), 'f3'),
  ]),

  lessonDef('L1-U04-03', ['Capturing with the queen', 'रानी से मारना'], [
    cap(pos('Qd1 rd8 Ka1 kh7'), 'd8'),
    cap(pos('Qa1 bf6 Kh1 ke8'), 'f6'),
    cap(pos('Qe2 pa6 Kg1 kg8'), 'a6'),
    cap(pos('Qg4 bc8 Kh1 ka8'), 'c8'),
    cap(pos('Qa4 pg4 Kb1 kb8'), 'g4'),
    cap(pos('Qf2 pf7 Kg1 kh8'), 'f7'),
    better(pos('Qd4 pd7 bc8 pa7 Kg1 kg8'), ['d4d7', 'd4a7'], 1,
      ['Qxd7 grabs a pawn, but the bishop on c8 takes the queen.', 'Qxd7 एक प्यादा लेता है, पर c8 का ऊँट रानी को मार देता है।'],
      ['Qxa7 wins a pawn and nothing can take the queen.', 'Qxa7 एक प्यादा जीतता है और रानी को कोई नहीं मार सकता।'],
      ['A capture is only good if your piece is safe afterwards. Ask: can they take it back?', 'मारना तभी अच्छा है जब उसके बाद आपका मोहरा सुरक्षित हो। पूछें: क्या वे बदले में इसे मार सकते हैं?']),
    legal(pos('Qd3 pg6 pa6 Kh1 kh8'), 'd3'),
  ]),

  // ---------- U05 the knight (lessons 02 and 03; 01 is hand-written) ----------
  lessonDef('L1-U05-02', ['Knights jump', 'घोड़ा कूदता है'], [
    legal(pos('Nd4 Pd5 Pc4 Pe4 Pd3 Ka1 kh8'), 'd4', ['Knights jump over pieces, so being surrounded does not stop them.', 'घोड़े मोहरों के ऊपर से कूद जाते हैं, इसलिए घिरे होने से वे रुकते नहीं।']),
    legal(pos('Nd4 Pb5 Pf5 Ka1 kh8'), 'd4', ['A knight cannot land on its own pieces.', 'घोड़ा अपने ही मोहरों पर नहीं उतर सकता।']),
    legal(pos('Ng1 Pf3 Ke1 kh8'), 'g1', ['From g1 the knight has three squares, but the pawn on f3 takes one away.', 'g1 से घोड़े के पास तीन खाने होते हैं, पर f3 का प्यादा एक ले लेता है।']),
    legal(pos('Ne4 pc3 pg5 Kh1 ka8'), 'e4'),
    legal(pos('Nh1 Kc1 ka8'), 'h1', ['In a corner a knight has only 2 moves.', 'कोने में घोड़े की सिर्फ़ 2 चालें होती हैं।']),
    legal(pos('Nb8 Ke1 kh8'), 'b8'),
    legal(pos('Nc3 Pa4 Pe2 Kg1 kh8'), 'c3'),
    legal(pos('Nd5 pe7 pb6 pf6 pc7 Ka1 kh8'), 'd5', ['In the centre the knight has 8 squares, and here four of them hold black pawns.', 'बीच में घोड़े के पास 8 खाने होते हैं, और यहाँ उनमें से चार पर काले प्यादे हैं।']),
  ]),

  lessonDef('L1-U05-03', ['Capturing with the knight', 'घोड़े से मारना'], [
    cap(pos('Nc3 qd5 Ka1 kh8'), 'd5'),
    cap(pos('Nf3 pe5 Kg1 kh8'), 'e5'),
    cap(pos('Ng5 rf7 Ke1 kh8'), 'f7'),
    cap(pos('Nd4 bc6 pb5 Ka1 kh8'), 'c6'),
    cap(pos('Nh4 pg6 Ka1 kc8'), 'g6'),
    better(pos('Nf3 ng5 ph6 pe5 Kg1 kh8'), ['f3g5', 'f3e5'], 1,
      ['Nxg5 only trades knights, because the h6 pawn takes back.', 'Nxg5 सिर्फ़ घोड़ों की अदला-बदली है, क्योंकि h6 का प्यादा वापस मार लेता है।'],
      ['Nxe5 wins a pawn and nothing can take the knight.', 'Nxe5 एक प्यादा जीतता है और घोड़े को कोई नहीं मार सकता।'],
      ['Before you capture, check whether your piece can be taken back.', 'मारने से पहले देखें कि आपका मोहरा वापस तो नहीं मारा जा सकता।']),
    legal(pos('Ne5 pc6 pd7 pf7 pg6 Ka1 kh8'), 'e5', ['The knight can capture four black pawns here.', 'यहाँ घोड़ा चार काले प्यादे मार सकता है।']),
    legal(pos('Nb5 pa7 pc7 pd6 pd4 Ka1 ke8'), 'b5'),
  ]),

  // ---------- U06 the king ----------
  lessonDef('L1-U06-01', ['How the king moves', 'राजा कैसे चलता है'], [
    legal(pos('Ke4 ka8'), 'e4', ['The king moves only one square, but in any of the eight directions.', 'राजा सिर्फ़ एक खाना चलता है, पर आठों दिशाओं में से किसी में भी।']),
    legal(pos('Ka1 kh8'), 'a1', ['In a corner the king has 3 moves, on an edge 5, and in the middle 8.', 'कोने में राजा की 3 चालें होती हैं, किनारे पर 5, और बीच में 8।']),
    legal(pos('Kh5 ka1'), 'h5'),
    legal(pos('Kd1 kd8'), 'd1'),
    legal(pos('Kc3 kg7'), 'c3'),
    legal(pos('Kh8 ka1'), 'h8'),
    legal(pos('Kb2 kg6'), 'b2'),
    legal(pos('Ke1 ke8'), 'e1'),
  ]),

  lessonDef('L1-U06-02', ['The king and danger', 'राजा और ख़तरा'], [
    legal(pos('Ke4 rh5 ka8'), 'e4', ['The king cannot step onto a square the rook attacks: d5, e5 and f5 are off limits.', 'राजा उस खाने पर नहीं जा सकता जिस पर हाथी का हमला है: d5, e5 और f5 वर्जित हैं।']),
    legal(pos('Ke4 kg5'), 'e4', ['Two kings can never stand next to each other.', 'दो राजा कभी एक-दूसरे के बगल में नहीं खड़े हो सकते।']),
    legal(pos('Ke4 bh8 ka8'), 'e4', ['The bishop attacks d4 and e5, so the king keeps away from them.', 'ऊँट d4 और e5 पर हमला करता है, इसलिए राजा उनसे दूर रहता है।']),
    legal(pos('Kg1 rb2 ka8'), 'g1', ['A rook on the 2nd rank can trap a king on the 1st rank.', 'रैंक 2 का हाथी रैंक 1 के राजा को घेर सकता है।']),
    legal(pos('Kd2 nf4 ka8'), 'd2', ['A knight attacks squares too: e2 and d3 are not allowed.', 'घोड़ा भी खानों पर हमला करता है: e2 और d3 की इजाज़त नहीं है।']),
    legal(pos('Kb2 pb4 ka8'), 'b2', ['Black pawns attack diagonally downwards, so a3 and c3 are dangerous.', 'काले प्यादे तिरछा नीचे की ओर हमला करते हैं, इसलिए a3 और c3 ख़तरनाक हैं।']),
    legal(pos('Kf2 qb7 kh8'), 'f2'),
    legal(pos('Ke5 rf8 ka1'), 'e5'),
  ]),

  lessonDef('L1-U06-03', ['The king captures', 'राजा से मारना'], [
    cap(pos('Ke4 pe5 ka8'), 'e5', { extra: ['The king may capture, as long as the piece is not protected.', 'राजा मार सकता है, बशर्ते उस मोहरे की हिफ़ाज़त न हो।'] }),
    cap(pos('Kd2 qd3 kh8'), 'd3'),
    cap(pos('Kg2 rh3 ka8'), 'h3'),
    cap(pos('Kc4 nd5 ka8'), 'd5'),
    legal(pos('Ke4 pd5 rd8 ka8'), 'e4', ['The king cannot take the pawn on d5, because the rook protects it.', 'राजा d5 का प्यादा नहीं मार सकता, क्योंकि हाथी उसकी हिफ़ाज़त करता है।']),
    legal(pos('Kd4 pc5 pe5 ka8'), 'd4', ['Neither pawn is protected, so the king can take either one.', 'कोई प्यादा सुरक्षित नहीं है, इसलिए राजा दोनों में से कोई भी मार सकता है।']),
    better(pos('Kd3 qd4 ka8'), ['d3d4', 'd3e2'], 0,
      ['Kxd4 takes the queen, and nothing protects it.', 'Kxd4 रानी को मार लेता है, और उसकी कोई हिफ़ाज़त नहीं करता।'],
      ['Ke2 runs away and lets Black keep the queen.', 'Ke2 भाग जाता है और काले की रानी बची रहती है।'],
      ['Your king is a strong piece in the open. If an attacker is not protected, capture it.', 'खुले बोर्ड पर आपका राजा मज़बूत मोहरा है। अगर हमलावर की हिफ़ाज़त नहीं है, तो उसे मार दें।']),
    cap(pos('Kf5 bf6 kh8'), 'f6'),
  ]),
];
