import assert from 'node:assert/strict';
import { centerOf, drag, tapLocator, twist } from './gestures.mjs';

const piece = (page, place, id) => page.locator(`${place} .piece[data-piece="${id}"]`);
const ball = (page, place, id) => piece(page, place, id).locator('.piece__ball').first();

async function shape(page, place, id) {
  return piece(page, place, id).evaluate((element) => {
    const coords = [...element.querySelectorAll('circle.piece__ball')].map((circle) => ({
      x: Number(circle.getAttribute('cx')),
      y: Number(circle.getAttribute('cy')),
    }));
    const minX = Math.min(...coords.map((cell) => cell.x));
    const minY = Math.min(...coords.map((cell) => cell.y));
    return coords
      .map((cell) => `${(cell.x - minX) / 10},${(cell.y - minY) / 10}`)
      .sort()
      .join(';');
  });
}

async function boardPoint(page, row, col) {
  const circle = page.locator('.board:not(.board--mini) .board__hole circle').nth(row * 11 + col);
  const at = await centerOf(circle);
  const neighbor = await centerOf(
    page.locator('.board .board__hole circle').nth(row * 11 + col + 1),
  );
  const cellPx = Math.hypot(neighbor.x - at.x, neighbor.y - at.y);
  return { x: at.x, y: at.y + cellPx };
}

async function placeFromTray(page, cdp, id) {
  const from = await centerOf(ball(page, '.tray', id));
  const to = await boardPoint(page, 2, 5);
  await drag(cdp, from, to, async () => {
    assert.ok((await page.locator('.board__preview--valid').count()) > 0, 'valid drop preview');
  });
  assert.equal(await piece(page, '.board', id).count(), 1, `${id} is on the board`);
  assert.equal(await piece(page, '.tray', id).count(), 0, `${id} left the tray`);
}

async function selectTrayPiece(page, cdp, id) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await tapLocator(cdp, ball(page, '.tray', id));
    if (await page.getByRole('button', { name: 'Girar peça' }).isEnabled()) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Touch did not select ${id}`);
}

export const cases = {
  async navigation(page, cdp) {
    assert.equal(await page.locator('.tray .piece').count(), 12);
    await tapLocator(cdp, page.getByRole('button', { name: 'Configurações' }));
    assert.equal(await page.getByRole('dialog', { name: 'Configurações' }).count(), 1);
    await tapLocator(cdp, page.getByRole('button', { name: 'Fechar' }));
    await tapLocator(cdp, page.getByRole('button', { name: 'Histórico' }));
    assert.match(
      (await page.getByRole('dialog', { name: 'Histórico' }).textContent()) ?? '',
      /Nenhum tabuleiro/,
    );
    await tapLocator(cdp, page.getByRole('button', { name: 'Fechar' }));
    assert.equal(await page.getByRole('dialog').count(), 0);
  },

  async move(page, cdp) {
    await placeFromTray(page, cdp, 'orange');
    const before = await piece(page, '.board', 'orange').evaluate((element) =>
      [...element.querySelectorAll('.piece__ball')].map((ball) => [
        ball.getAttribute('cx'),
        ball.getAttribute('cy'),
      ]),
    );
    const from = await centerOf(ball(page, '.board', 'orange'));
    const to = await boardPoint(page, 2, 8);
    await drag(cdp, from, to, async () => {
      assert.ok((await page.locator('.board__preview--valid').count()) > 0, 'valid board move');
    });
    const after = await piece(page, '.board', 'orange').evaluate((element) =>
      [...element.querySelectorAll('.piece__ball')].map((ball) => [
        ball.getAttribute('cx'),
        ball.getAttribute('cy'),
      ]),
    );
    assert.notDeepEqual(after, before, 'board position changed');
  },

  async returnOutside(page, cdp) {
    await placeFromTray(page, cdp, 'orange');
    const from = await centerOf(ball(page, '.board', 'orange'));
    const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    await drag(cdp, from, { x: viewport.width - 8, y: viewport.height - 8 });
    assert.equal(await piece(page, '.board', 'orange').count(), 0, 'piece leaves the board');
    assert.equal(await piece(page, '.tray', 'orange').count(), 1, 'piece returns to the tray');
  },

  async longPress(page, cdp) {
    await placeFromTray(page, cdp, 'orange');
    const at = await centerOf(ball(page, '.board', 'orange'));
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: Math.round(at.x), y: Math.round(at.y), id: 1 }],
    });
    await new Promise((resolve) => setTimeout(resolve, 650));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(await piece(page, '.board', 'orange').count(), 0, 'long press removes the piece');
    assert.equal(await piece(page, '.tray', 'orange').count(), 1, 'piece returns to the tray');
  },

  async rotate(page, cdp) {
    const original = await shape(page, '.tray', 'gray');
    await selectTrayPiece(page, cdp, 'gray');
    const afterTap = await shape(page, '.tray', 'gray');
    assert.notEqual(afterTap, original, 'touch rotates the piece');
    assert.equal(await page.getByRole('button', { name: 'Girar peça' }).isEnabled(), true);
    for (let turn = 0; turn < 3; turn++) {
      await tapLocator(cdp, page.getByRole('button', { name: 'Girar peça' }));
    }
    assert.equal(await shape(page, '.tray', 'gray'), original, 'four turns restore orientation');
  },

  async flip(page, cdp) {
    await selectTrayPiece(page, cdp, 'gray');
    const original = await shape(page, '.tray', 'gray');
    await tapLocator(cdp, page.getByRole('button', { name: 'Espelhar peça' }));
    const flipped = await shape(page, '.tray', 'gray');
    assert.notEqual(flipped, original, 'flip changes the shape');
    await tapLocator(cdp, page.getByRole('button', { name: 'Espelhar peça' }));
    assert.equal(await shape(page, '.tray', 'gray'), original, 'second flip restores shape');
  },

  async twoFingers(page, cdp) {
    await placeFromTray(page, cdp, 'red');
    const original = await shape(page, '.board', 'red');
    const at = await centerOf(ball(page, '.board', 'red'));
    const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    const radius = Math.min(55, viewport.width - at.x - 15, viewport.height - at.y - 15);
    assert.ok(radius > 25, 'space for second finger');
    await twist(cdp, at, radius, async () => {
      const floating = page.locator('.floating-piece[data-piece="red"]');
      assert.equal(await floating.count(), 1, 'piece is lifted by two fingers');
      assert.match(await floating.getAttribute('style'), /rotate\(/, 'piece follows the twist');
    });
    assert.equal(await piece(page, '.board', 'red').count(), 1, 'piece remains on the board');
    assert.notEqual(
      await shape(page, '.board', 'red'),
      original,
      'two-finger rotation changes orientation',
    );
  },
};
