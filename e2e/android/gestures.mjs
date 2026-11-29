const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const point = (x, y, id = 1) => ({ x: Math.round(x), y: Math.round(y), id });

export async function centerOf(locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`Element has no bounding box: ${locator}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export async function tap(cdp, at) {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [point(at.x, at.y)],
  });
  await sleep(260);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(120);
}

export async function tapLocator(cdp, locator) {
  await tap(cdp, await centerOf(locator));
}

export async function drag(cdp, from, to, onMove) {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [point(from.x, from.y)],
  });
  await sleep(120);
  for (let step = 1; step <= 8; step++) {
    const at = {
      x: from.x + ((to.x - from.x) * step) / 8,
      y: from.y + ((to.y - from.y) * step) / 8,
    };
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [point(at.x, at.y)],
    });
    await sleep(55);
  }
  if (onMove) await onMove();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(200);
}

export async function twist(cdp, at, radius, onMove) {
  const second = (degrees) => {
    const radians = (degrees * Math.PI) / 180;
    return point(at.x + radius * Math.cos(radians), at.y + radius * Math.sin(radians), 2);
  };
  const first = point(at.x, at.y);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [first],
  });
  await sleep(120);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [first, second(0)],
  });
  await sleep(180);
  for (const degrees of [15, 30, 45, 60, 75, 90, 100]) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [first, second(degrees)],
    });
    await sleep(90);
  }
  if (onMove) await onMove();
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [first],
  });
  await sleep(180);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(250);
}
