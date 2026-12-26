// 同機來訪也是自主入場。索引只負責列出地點，實際權限以現場為準。
export const selfOpen = (w) => w?.raw?.guests?.ai === true && w.raw.guests.self === true;
export const neighborOpen = (worlds, path) => { try { return selfOpen(worlds.open(path)); } catch { return false; } };
export const autonomous = (card) => card?.self === true || card?.house === true;
