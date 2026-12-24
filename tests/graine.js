/* Le hasard des tests est rejouable : même graine, mêmes parties. Sans cela, un test pouvait échouer
   une fois sur vingt sans que rien soit brisé. Pour explorer d'autres parties : GRAINE=123 npm test */
let a = +(process.env.GRAINE || 20261224) >>> 0;
Math.random = () => {
  a = (a + 0x6D2B79F5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), a | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
