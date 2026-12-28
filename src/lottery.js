// The rule from my xv6 scheduler. Count everyone's tickets, draw one, then walk along until its owner is found.
export function draw(tickets, random = Math.random) {
  const total = tickets.reduce((sum, count) => sum + count, 0);
  if (!total) return -1;
  const winner = Math.floor(random() * total);
  let counter = 0;
  for (let i = 0; i < tickets.length; i++) {
    counter += tickets[i];
    if (counter > winner) return i;
  }
}
