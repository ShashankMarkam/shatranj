import { mark } from './gone';
import { checkStamps } from '../stamps/award';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { newCard, type Card } from './srs';
import type { OpeningFamily, OpeningLine, Side } from './data';

/** How many lines "Add to repertoire" brings in: the family's own line and its shortest variations. */
export const ESSENTIALS = 10;

export function essentialLines(fam: OpeningFamily): OpeningLine[] {
  return fam.lines.slice(0, ESSENTIALS);
}

export async function addLines(fam: OpeningFamily, side: Side, lines: OpeningLine[]): Promise<void> {
  const day = today();
  await db.transaction('rw', db.openingRep, db.openingCards, db.meta, async () => {
    const rep = await db.openingRep.get(fam.id);
    if (!rep) await db.openingRep.put({ famId: fam.id, side, addedAt: day });
    const have = new Set((await db.openingCards.where('famId').equals(fam.id).toArray()).map((c) => c.id));
    const fresh = lines.filter((l) => !have.has(l.id)).map((l) => newCard(l.id, fam.id, rep?.side ?? side, day));
    if (fresh.length) {
      await db.openingCards.bulkAdd(fresh);
      await mark([`fam:${fam.id}`, ...fresh.map((c) => c.id)], false);
    }
  });
}

export async function removeLine(famId: string, lineId: string): Promise<void> {
  await db.transaction('rw', db.openingRep, db.openingCards, db.meta, async () => {
    await mark([lineId], true);
    await db.openingCards.delete(lineId);
    if ((await db.openingCards.where('famId').equals(famId).count()) === 0) {
      await mark([`fam:${famId}`], true);
      await db.openingRep.delete(famId);
    }
  });
}

export async function removeFamily(famId: string): Promise<void> {
  await db.transaction('rw', db.openingRep, db.openingCards, db.meta, async () => {
    await mark([`fam:${famId}`, ...(await db.openingCards.where('famId').equals(famId).primaryKeys())], true);
    await db.openingCards.where('famId').equals(famId).delete();
    await db.openingRep.delete(famId);
  });
}

/** Change which side you train a family as. Existing lines keep their progress. */
export async function setFamilySide(famId: string, side: Side): Promise<void> {
  await db.transaction('rw', db.openingRep, db.openingCards, async () => {
    await db.openingRep.update(famId, { side });
    await db.openingCards.where('famId').equals(famId).modify({ side });
  });
}

export async function loadCards(): Promise<Card[]> {
  const cards = await db.openingCards.toArray();
  return cards.sort((a, b) => a.added.localeCompare(b.added) || a.id.localeCompare(b.id));
}

export async function saveCard(card: Card): Promise<void> {
  await db.openingCards.put(card);
  void checkStamps();
}
