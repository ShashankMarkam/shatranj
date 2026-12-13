# Guided learning plan

Goal: an absolute beginner can learn the logic and the thinking process, not just pass exercises.

## What the site does today (checked against the code and all 130 lessons)

- 130 lessons, 1,035 exercises, four exercise types: tap squares (228), make a move (356), which is better (171), puzzle (280).
- Every lesson starts with a question. Nothing is taught first. There is no intro card, no worked example, no demonstration.
- Hints are generic: 864 exercises have a hint but only 134 distinct hint texts. All the "Mate in one" exercises say "Look for a check where the king has no escape." The 12 rook exercises have the same hint.
- Explanations often say what, not why: "Rd8# is checkmate." "Rh8# is checkmate."
- A wrong answer gives "Not quite. Try again." plus the generic hint. A second miss shows the answer. There is no feedback about why this move fails (moves into check, square is attacked, does not stop the threat).
- No thinking routine. "Checks, captures, threats" appears once (Level 3, unit 7) as a lesson, not as a habit used everywhere.
- Lessons are separate from play. The bots have a coach, but nothing connects a lesson to a first game.
- Today's plan: "Warm up" and "Training game" are never ticked. "Review yesterday's mistakes" does not review concepts.
- No mastery tracking. A weak skill (say, knight moves) is not noticed, so nothing repairs it.
- The first-run flow is good (I'm new, import rating, test with puzzles), but the "I'm new" path is just Level 1, unit 1.

## Teaching model for every lesson: watch, together, you

1. **Watch** (new): 1 to 3 short cards with a small animated board show the idea in plain words.
2. **Together** (new): the first exercise is guided. The move is highlighted step by step and each step is explained.
3. **You**: the exercises that exist today, with staged hints and a reason after every answer.
4. **Recap** (new): "What you learned" in one sentence, and one question to carry into the next lesson.

## Phases, in build order

### G1. Explain every answer (biggest gain, no new screens)
- Replace the 134 generic hints with position-specific ones, made from chess.js facts: what is attacked, what is defended, is it check, is it a fork.
- Three hint stages: where to look (highlight an area), which piece (highlight it), then show the move.
- Specific wrong-answer feedback: "That square is attacked by the knight." "That move leaves your king in check." "That does not stop the threat."
- After a right answer: say why it works, not only what it is.
- Puzzle claims are verified with Stockfish before they ship. Start with Levels 1 to 3 (130 lessons).
- Measure: distinct hint texts go from 134 to about one per exercise.

### G2. Teach first
- New card type "teach": a position, a scripted sequence (move, highlight, arrow), and a line of text. One intro per unit first (26 units), then a short intro per lesson.
- Worked first exercise in every lesson (see the model above).
- New "Lesson 0: what is chess": the goal, how a game goes, how to read the board. This is the true start for "I'm new".
- End-of-unit recap cards.

### G3. Teach the thinking process
- One routine used everywhere: (1) What does the opponent threaten? (2) What are my checks, captures and threats? (3) Is my move safe?
- A "Look first" button in puzzles, lessons and games that highlights hanging pieces and attacked squares.
- After a missed puzzle: say which question it was (missed a check, a capture, a threat, or left a piece hanging).
- Pulls forward the "Think mode" idea already on the roadmap.

### G4. Guided play ladder
- Mini-games between lessons: capture the pawns, race the pawn, mate with the queen, mate with the rook.
- A guided first game: coach on by default, undo allowed with an explanation, "are you sure?" before a blunder.
- A game at the end of each level as the check that it stuck.

### G5. Mastery and review
- Track each skill (knight moves, forks, mate in one) from the results of exercises.
- A weak skill adds a short repair lesson. A strong skill lets the player skip ahead.
- "Review yesterday's mistakes" and "Warm up" in Today use the weak skills, so the plan ticks and means something.
- Spaced review of ideas, not only missed puzzles.

### G6. Pace and language
- Slower, smaller first steps for "I'm new", with checkpoints inside Level 1 (12 units is long).
- Words explained where they appear (the glossary already exists): tap a term to see it.
- Hindi first: every new text is written in both languages and queued for a native-speaker review. Optional voice later.

## What to reuse (already built)
Coach in bot games, Stockfish, chess.js, the make-a-move exercise, the glossary, stamps and XP, the missed-puzzle set, placement.

## Order and size
1. G1 and the unit intros of G2 together (the largest learning gain per hour).
2. Worked first exercise, Lesson 0, recaps (rest of G2).
3. G3, then G4, then G5, then G6.

## Risks
- Generated explanations must be spot-checked by a person. A wrong "why" is worse than a short one.
- Every new line doubles the Hindi review. Keep text short.
- Analytics stays off (project rule). To learn where beginners get stuck, watch 5 real beginners play, and use counters kept on the device (tries, hints used) that Shashank can read.
- Not yet tested with a real beginner: this plan comes from reading the code and the 130 lessons.
