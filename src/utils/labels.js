// Keep the horizontal anchor aligned with its piece. Move only crowded names.
export function placeLabel(placed, x, preferred, width, height, limit, gap = 4) {
  const overlap = box => x < box.right + gap && x + width + gap > box.x;
  let y = preferred;
  for (let attempt = 0; attempt < 8; attempt++) {
    const hit = placed.find(box => overlap(box) && y < box.bottom + gap && y + height + gap > box.y);
    if (!hit) break;
    y = hit.y - gap - height;
    if (y < gap) {
      y = preferred;
      for (let i = 0; i < 8; i++) {
        const lower = placed.find(box => overlap(box) && y < box.bottom + gap && y + height + gap > box.y);
        if (!lower) break;
        y = lower.bottom + gap;
      }
      break;
    }
  }
  if (y + height > limit && preferred + height <= limit) y = preferred;
  placed.push({ x, y, right: x+width, bottom: y+height });
  return y;
}
