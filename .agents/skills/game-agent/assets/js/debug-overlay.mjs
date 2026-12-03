// On-demand debug overlay for a 2D canvas. Toggle with a key (e.g. F3) and draw AFTER the normal frame.
// view = { tick, boxes:[{x,y,w,h,kind:'hurtbox'|'hitbox'|'pushbox'|'trigger', label?}], lines:[string], buffer?:object }
const COLORS = { hurtbox: '#3ad17a', hitbox: '#ff4a4a', pushbox: '#4a9bff', trigger: '#ffd23a' };

export function drawOverlay(ctx, view, { x = 8, y = 14, scale = 1 } = {}) {
  ctx.save();
  ctx.lineWidth = 1;
  for (const b of view.boxes ?? []) {
    ctx.strokeStyle = COLORS[b.kind] ?? '#ffffff';
    ctx.strokeRect(Math.round(b.x * scale) + 0.5, Math.round(b.y * scale) + 0.5, Math.round(b.w * scale), Math.round(b.h * scale));
    if (b.label) { ctx.fillStyle = ctx.strokeStyle; ctx.fillText(b.label, b.x * scale, b.y * scale - 2); }
  }
  ctx.font = '12px monospace';
  ctx.fillStyle = '#ffffff';
  const lines = [`tick ${view.tick}`, ...(view.lines ?? [])];
  if (view.buffer) lines.push('buffer ' + JSON.stringify(view.buffer));
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * 14));
  ctx.restore();
}
