// 把回饋照片對準同一個世界裡的人。名字不唯一時要求用 id，避免拍錯人。
export function photoSubject(w, reporter, name) {
  const key = String(name ?? '').trim();
  if (!key) throw new Error('photo_of 要寫要拍的人的名字或 id');
  const all = [
    ...w.folk(),
    ...[...w.pages].filter(([, p]) => p.last && !p.eyes).map(([id, p]) => ({ id, name: p.name || '訪客' })),
  ];
  const matches = all.filter((p) => p.id === key || p.name === key);
  if (matches.length !== 1) throw new Error(matches.length ? '同名的人不只一位，請寫 id' : `附近沒有「${key}」`);
  const person = matches[0];
  const at = w.people[person.id]?.at ?? w.pages.get(person.id)?.last?.at;
  if (!at || at.length !== 2 && at.length !== 3) throw new Error(`${person.name}現在沒有可拍的位置`);
  const here = reporter.at;
  const d = Math.hypot(at[0] - here[0], at.at(-1) - here.at(-1));
  if (d > 10 || at.length === 3 && here.length === 3 && Math.abs(at[1] - here[1]) > 3) throw new Error(`${person.name}離你太遠，先走近再拍`);
  return { id: person.id, name: person.name, shot: { who: person.id, own: 1, third: true, full: true, w: 1024 } };
}
