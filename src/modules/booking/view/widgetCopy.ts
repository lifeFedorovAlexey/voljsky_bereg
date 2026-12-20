// Only public widget fields. No prices, descriptions or fallback CMS copy live here.
export const serviceNames = {
  bath: 'Баня',
  tub: 'Баня с чаном',
  gazebo: 'Беседка с мангальной зоной',
}
export function widgetLines(comment: unknown, approved: readonly string[] = []) {
  if (typeof comment !== 'string' || /[<>]|https?:/i.test(comment)) return []
  return comment
    .split(/(?:[\n•]+|(?<=[.!?])\s+)/u)
    .map((line) => line.trim())
    .filter((line) => line && (!/[₽]|руб|\d\s*р\./iu.test(line) || approved.includes(line)))
}
