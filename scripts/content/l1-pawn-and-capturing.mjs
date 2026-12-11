// Level 1, units U07 (the pawn) and U08 (capturing): lessons 01 to 03.
import { cap, better, lessonDef, legal, pos, tapPawns, tapSafe } from '../content-dsl.mjs';

const T = (en, hi) => [en, hi];

export const lessons = [
  // ---------- U07 the pawn ----------
  lessonDef('L1-U07-01', ['How the pawn moves', 'प्यादा कैसे चलता है'], [
    legal(pos('Pe2 Kh1 ke8'), 'e2', T('From its starting square a pawn may go one or two squares.', 'अपनी शुरुआती जगह से प्यादा एक या दो खाने जा सकता है।')),
    legal(pos('Pa2 Kh1 kh8'), 'a2'),
    legal(pos('Pd4 Kh1 ke8'), 'd4', T('After its first move a pawn goes one square at a time.', 'पहली चाल के बाद प्यादा एक बार में एक ही खाना चलता है।')),
    legal(pos('Pg5 Kb1 kb8'), 'g5'),
    legal(pos('Pc2 pc4 Kh1 ke8'), 'c2', T('A pawn cannot jump over a piece, so it can only go to c3.', 'प्यादा किसी मोहरे के ऊपर से कूद नहीं सकता, इसलिए वह सिर्फ़ c3 पर जा सकता है।')),
    legal(pos('Pb7 Kh1 ke6'), 'b7', T('On the last step the pawn reaches the far rank and promotes. You will learn that soon.', 'आख़िरी क़दम पर प्यादा सामने की आख़िरी पंक्ति पर पहुँचकर प्रमोट होता है। यह आप जल्दी सीखेंगे।')),
    legal(pos('Ph2 Ka1 kc8'), 'h2'),
    legal(pos('Pd3 Ke1 kg8'), 'd3'),
  ]),

  lessonDef('L1-U07-02', ['Pawns capture diagonally', 'प्यादा तिरछा मारता है'], [
    legal(pos('Pe4 pd5 pf5 Ka1 kh8'), 'e4', T('A pawn moves straight but captures diagonally.', 'प्यादा सीधा चलता है पर तिरछा मारता है।')),
    legal(pos('Pe4 pe5 pd5 Ka1 kh8'), 'e4', T('A pawn cannot capture straight ahead. It can only take the pawn on d5.', 'प्यादा सीधे सामने नहीं मार सकता। वह सिर्फ़ d5 का प्यादा मार सकता है।')),
    cap(pos('Pe4 pd5 Ka1 kh8'), 'd5'),
    cap(pos('Pc3 pb4 Kh1 ke8'), 'b4'),
    cap(pos('Pg5 ph6 Ka1 kh8'), 'h6'),
    cap(pos('Pd4 ne5 Ka1 kh8'), 'e5', { extra: T('A pawn can win a more valuable piece.', 'प्यादा ज़्यादा क़ीमती मोहरा भी जीत सकता है।') }),
    legal(pos('Pa4 pb5 Kh1 ke8'), 'a4', T('A pawn on the edge captures in only one direction.', 'किनारे का प्यादा सिर्फ़ एक दिशा में मारता है।')),
    better(pos('Pe4 nd5 pf5 Ka1 kh8'), ['e4d5', 'e4f5'], 0,
      T('exd5 wins a knight.', 'exd5 एक घोड़ा जीतता है।'),
      T('exf5 only wins a pawn.', 'exf5 सिर्फ़ एक प्यादा जीतता है।'),
      T('When both captures are safe, take the more valuable piece.', 'जब दोनों मारना सुरक्षित हों, तो ज़्यादा क़ीमती मोहरा लें।')),
  ]),

  lessonDef('L1-U07-03', ['Which pawn can move?', 'कौन-सा प्यादा चल सकता है?'], [
    tapPawns(pos('Pa2 Pc2 pc3 Pe2 Be3 Pg2 Kh1 ke8'), 'move', [
      T('Tap every white pawn that can move.', 'हर उस सफ़ेद प्यादे पर टैप करें जो चल सकता है।'),
      T('A pawn is stuck if any piece stands directly in front of it.', 'अगर प्यादे के ठीक सामने कोई भी मोहरा हो तो वह अटक जाता है।'),
      T('The pawns on c2 and e2 are blocked: one by an enemy pawn, one by your own bishop.', 'c2 और e2 के प्यादे अटके हैं: एक को दुश्मन का प्यादा रोकता है, दूसरे को आपका अपना ऊँट।')]),
    tapPawns(pos('Pa4 Pb4 Pd4 Pg3 pc5 pf5 Kh1 ke8'), 'capture', [
      T('Tap every white pawn that can capture something.', 'हर उस सफ़ेद प्यादे पर टैप करें जो कुछ मार सकता है।'),
      T('A pawn captures one square diagonally forward.', 'प्यादा तिरछा आगे एक खाना मारता है।'),
      T('Only b4 and d4 have an enemy piece diagonally in front of them.', 'सिर्फ़ b4 और d4 के तिरछे सामने दुश्मन का मोहरा है।')]),
    legal(pos('Pd2 pc3 pe3 Kg1 ke8'), 'd2', T('Two forward moves and two captures: that is the most a pawn can have.', 'दो आगे की चालें और दो मारने की चालें: एक प्यादे के पास इससे ज़्यादा नहीं हो सकतीं।')),
    legal(pos('Pe5 pe6 pd6 Ka1 kh8'), 'e5', T('Blocked straight ahead, but the pawn can still capture on d6.', 'सीधे आगे अटका है, फिर भी प्यादा d6 पर मार सकता है।')),
    cap(pos('Pe5 pf6 Ka1 kh8'), 'f6'),
    better(pos('Pe4 pd5 Ka1 kh8'), ['e4d5', 'e4e5'], 0,
      T('exd5 wins a pawn.', 'exd5 एक प्यादा जीतता है।'),
      T('e5 just pushes forward and wins nothing.', 'e5 सिर्फ़ आगे बढ़ता है और कुछ नहीं जीतता।'),
      T('When a free capture is on the board, take it.', 'जब बोर्ड पर मुफ़्त में मारने का मौक़ा हो, तो उसे ले लें।')),
    tapPawns(pos('Pa3 Pc2 Pd2 pd4 Pe4 Pg2 Kh1 ke8'), 'double', [
      T('Tap every pawn that can still jump two squares.', 'हर उस प्यादे पर टैप करें जो अभी भी दो खाने कूद सकता है।'),
      T('Only pawns on their starting rank can, and only if both squares in front are empty.', 'सिर्फ़ अपनी शुरुआती पंक्ति के प्यादे ऐसा कर सकते हैं, और तभी जब सामने के दोनों खाने ख़ाली हों।'),
      T('The pawn on d2 cannot: d4 is occupied. The pawns on a3 and e4 have already moved.', 'd2 का प्यादा नहीं कर सकता: d4 भरा है। a3 और e4 के प्यादे पहले ही चल चुके हैं।')]),
    legal(pos('Pb2 pa3 pc3 Kg1 ke8'), 'b2'),
  ]),

  // ---------- U08 capturing ----------
  lessonDef('L1-U08-01', ['Free pieces', 'मुफ़्त के मोहरे'], [
    cap(pos('Bc1 ng5 Kh1 ke8'), 'g5', { extra: T('Nothing protects the knight, so it is free.', 'घोड़े की कोई हिफ़ाज़त नहीं करता, इसलिए वह मुफ़्त है।') }),
    cap(pos('Nd4 pe6 Kg1 kg8'), 'e6'),
    cap(pos('Qd1 bh5 Ka1 ke8'), 'h5'),
    cap(pos('Re1 qe6 Kg1 kh7'), 'e6', { extra: T('A free queen wins the game.', 'मुफ़्त की रानी खेल जिता देती है।') }),
    cap(pos('Pf4 pe5 Kg1 kg8'), 'e5'),
    cap(pos('Rb1 nb8 Kg1 kh7'), 'b8'),
    better(pos('Qd1 rd7 pa4 Kg1 kg8'), ['d1d7', 'd1a4'], 0,
      T('Qxd7 wins a whole rook, and nothing can take the queen.', 'Qxd7 एक पूरा हाथी जीतता है, और रानी को कोई नहीं मार सकता।'),
      T('Qxa4 wins only a pawn and leaves the rook alone.', 'Qxa4 सिर्फ़ एक प्यादा जीतता है और हाथी को छोड़ देता है।'),
      T('If two captures are both safe, take the more valuable piece.', 'अगर दोनों मारना सुरक्षित हों, तो ज़्यादा क़ीमती मोहरा लें।')),
    cap(pos('Bf1 pa6 Kg1 kg8'), 'a6'),
  ]),

  lessonDef('L1-U08-02', ['Is it protected?', 'क्या उसकी हिफ़ाज़त है?'], [
    better(pos('Rd4 pd7 bc8 pa4 Kg1 kh8'), ['d4d7', 'd4a4'], 1,
      T('Rxd7 loses the rook: the bishop on c8 takes it back.', 'Rxd7 में हाथी चला जाता है: c8 का ऊँट वापस मार लेता है।'),
      T('Rxa4 wins a pawn, and nothing can take the rook.', 'Rxa4 एक प्यादा जीतता है, और हाथी को कोई नहीं मार सकता।'),
      T('A piece is protected when an enemy piece could take back after you capture it.', 'किसी मोहरे की हिफ़ाज़त तब होती है जब आपके मारने के बाद दुश्मन का कोई मोहरा उसे वापस मार सके।')),
    better(pos('Bb5 pd7 pa6 Kg1 ke8'), ['b5d7', 'b5a6'], 1,
      T('Bxd7+ gives up a bishop for a pawn: the king takes back.', 'Bxd7+ में ऊँट देकर एक प्यादा मिलता है: राजा वापस मार लेता है।'),
      T('Bxa6 wins a pawn for free.', 'Bxa6 एक प्यादा मुफ़्त में जीतता है।'),
      T('A king can protect pieces next to it. It takes back on d7.', 'राजा अपने बगल के मोहरों की हिफ़ाज़त कर सकता है। वह d7 पर वापस मार लेता है।')),
    better(pos('Nf3 pe5 pd6 pg5 Kg1 kh8'), ['f3e5', 'f3g5'], 1,
      T('Nxe5 loses the knight: the d6 pawn takes it.', 'Nxe5 में घोड़ा चला जाता है: d6 का प्यादा उसे मार लेता है।'),
      T('Nxg5 wins a pawn and nothing protects it.', 'Nxg5 एक प्यादा जीतता है और उसकी कोई हिफ़ाज़त नहीं करता।'),
      T('Pawns protect the squares diagonally in front of them. Look for which pawns guard the target.', 'प्यादे अपने तिरछे सामने के खानों की हिफ़ाज़त करते हैं। देखें कि निशाने की हिफ़ाज़त कौन-से प्यादे कर रहे हैं।')),
    better(pos('Qd1 pd6 pa4 rd8 Kg1 kg8'), ['d1d6', 'd1a4'], 1,
      T('Qxd6 loses the queen for a pawn: the rook takes back.', 'Qxd6 में रानी देकर एक प्यादा मिलता है: हाथी वापस मार लेता है।'),
      T('Qxa4 wins a pawn and the queen is safe.', 'Qxa4 एक प्यादा जीतता है और रानी सुरक्षित है।'),
      T('Never trade your queen for a pawn. Count what can take back.', 'रानी देकर कभी एक प्यादा न लें। गिनें कि क्या वापस मार सकता है।')),
    better(pos('Bg5 qd8 ra8 ph6 Kg1 kg8'), ['g5d8', 'g5h6'], 0,
      T('Bxd8 wins the queen. Even if the rook takes back, you won a queen for a bishop.', 'Bxd8 रानी जीतता है। हाथी वापस मार ले तब भी आपने ऊँट के बदले रानी जीती।'),
      T('Bxh6 wins only a pawn.', 'Bxh6 सिर्फ़ एक प्यादा जीतता है।'),
      T('Taking a bigger piece with a smaller one is great, even when it is protected.', 'छोटे मोहरे से बड़ा मोहरा लेना बढ़िया है, भले ही उसकी हिफ़ाज़त हो।')),
    tapSafe(pos('Rd4 pd7 bc8 pa4 pg4 Kg1 kg8'), [
      T('Tap every black piece that you can capture safely.', 'काले के हर उस मोहरे पर टैप करें जिसे आप सुरक्षित रूप से मार सकते हैं।'),
      T('Safe means no black piece can take your rook back.', 'सुरक्षित का मतलब है कि काला कोई भी मोहरा आपके हाथी को वापस नहीं मार सकता।'),
      T('The d7 pawn is protected by the bishop. The pawns on a4 and g4 are free.', 'd7 के प्यादे की हिफ़ाज़त ऊँट करता है। a4 और g4 के प्यादे मुफ़्त हैं।')]),
    tapSafe(pos('Bc1 ng5 ph6 pa3 Kh1 ke8'), [
      T('Tap every black piece that you can capture safely.', 'काले के हर उस मोहरे पर टैप करें जिसे आप सुरक्षित रूप से मार सकते हैं।'),
      T('Ask of each piece: could a black piece take my bishop back?', 'हर मोहरे के लिए पूछें: क्या काला कोई मोहरा मेरे ऊँट को वापस मार सकता है?'),
      T('The knight on g5 is guarded by the h6 pawn. The pawn on a3 is on its own.', 'g5 के घोड़े की हिफ़ाज़त h6 का प्यादा करता है। a3 का प्यादा अकेला है।')]),
    tapSafe(pos('Nd4 pc6 pb7 bf5 rh8 Kg1 kg7'), [
      T('Tap every black piece that you can capture safely.', 'काले के हर उस मोहरे पर टैप करें जिसे आप सुरक्षित रूप से मार सकते हैं।'),
      T('One of the two black pieces is protected by a pawn.', 'दोनों काले मोहरों में से एक की हिफ़ाज़त एक प्यादा करता है।'),
      T('The pawn on b7 protects the pawn on c6. The bishop on f5 has no protector.', 'b7 का प्यादा c6 के प्यादे की हिफ़ाज़त करता है। f5 के ऊँट का कोई रक्षक नहीं है।')]),
  ]),

  lessonDef('L1-U08-03', ['Capture the right piece', 'सही मोहरा मारें'], [
    cap(pos('Pe4 qd5 Kg1 kg8'), 'd5', { extra: T('A pawn takes a queen: the best trade there is.', 'प्यादा रानी को मारता है: इससे बढ़िया सौदा नहीं हो सकता।') }),
    cap(pos('Rd1 bd5 Nf4 Kg1 kg8'), 'd5'),
    better(pos('Rd1 qd6 Bf1 pa6 Kg2 kg8'), ['d1d6', 'f1a6'], 0,
      T('Rxd6 wins the queen. Nothing can take the rook back.', 'Rxd6 रानी जीतता है। हाथी को कोई वापस नहीं मार सकता।'),
      T('Bxa6 grabs a pawn, but then the queen takes your rook on d1.', 'Bxa6 एक प्यादा लेता है, पर फिर रानी d1 पर आपका हाथी मार लेती है।'),
      T('Before you capture, look at what the other side threatens too.', 'मारने से पहले यह भी देखें कि दूसरा पक्ष किस चीज़ की धमकी दे रहा है।')),
    legal(pos('Qd4 pa7 ng7 rd8 Kg1 kh8'), 'd4', T('Three black pieces can be captured. Which one is worth taking?', 'तीन काले मोहरे मारे जा सकते हैं। किसे मारना ठीक रहेगा?')),
    better(pos('Nd5 qe7 pc7 Kg1 kh8'), ['d5e7', 'd5c7'], 0,
      T('Nxe7 wins the queen.', 'Nxe7 रानी जीतता है।'),
      T('Nxc7 wins a pawn, and the queen walks away.', 'Nxc7 एक प्यादा जीतता है, और रानी बचकर निकल जाती है।'),
      T('When your knight attacks a queen, capturing it is usually best.', 'जब आपका घोड़ा रानी पर हमला करे, तो उसे मार लेना अक्सर सबसे अच्छा होता है।')),
    cap(pos('Bb2 rf6 Ka1 kh8'), 'f6'),
    legal(pos('Ne4 pc5 pd6 pf6 pg5 Ka1 kh8'), 'e4', T('Four of the eight squares hold black pawns.', 'आठ में से चार खानों पर काले प्यादे हैं।')),
    cap(pos('Kd4 nc5 ka8'), 'c5'),
  ]),
];
