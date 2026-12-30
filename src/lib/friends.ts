/** 排座位：两人一桌，我坐第一个，至少三张桌子，并且总留一个空位 */
export function seatDesks<T>(me: T, friends: T[]): [T | null, T | null][] {
  const people: (T | null)[] = [me, ...friends];
  const seats = Math.max(6, Math.ceil((people.length + 1) / 2) * 2);
  while (people.length < seats) people.push(null);
  return Array.from({ length: seats / 2 }, (_, i) => [people[i * 2], people[i * 2 + 1]]);
}
