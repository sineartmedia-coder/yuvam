// Yuvam - daire planlari ve bina yapisi
// Olculer metre. x saga, z asagi (plan gorunumu). Oda: [id, ad, tur, x, z, genislik, derinlik]
// Kapi: [x, z, eksen('x' yatay duvar / 'z' dikey duvar), genislik, tur(in|main|glass|dbl)]
// Acik gecis (duvarsiz): [x1, z1, x2, z2]
window.PLANS = {
  A: {
    n: '1+1 Amerikan mutfak', k: '1+1', f: ['Amerikan mutfak', 'Koridorsuz', 'Balkon'],
    r: [
      ['banyo', 'Banyo', 'banyo', 0, 0, 3, 2.4],
      ['antre', 'Antre', 'antre', 3, 0, 1.8, 2.4],
      ['mutfak', 'Mutfak', 'mutfak', 4.8, 0, 3.6, 2.4],
      ['yatak', 'Yatak odası', 'yatak', 0, 2.4, 3, 3.6],
      ['salon', 'Salon', 'salon', 3, 2.4, 5.4, 3.6],
      ['balkon', 'Balkon', 'balkon', 4.6, 6, 3.8, 1.4]
    ],
    d: [[3.9, 0, 'x', 1, 'main'], [3, 1.2, 'z', .8], [3, 3.4, 'z', .9], [6.5, 6, 'x', 1.6, 'glass']],
    o: [[3, 2.4, 4.8, 2.4], [4.8, 2.4, 8.4, 2.4]]
  },
  F: {
    n: '1+1 Kapalı mutfak', k: '1+1', f: ['Ayrı mutfak', 'Antre holü', 'Balkon'],
    r: [
      ['antre', 'Antre', 'antre', 0, 0, 1.6, 5.6],
      ['banyo', 'Banyo', 'banyo', 1.6, 0, 2.4, 2],
      ['mutfak', 'Mutfak', 'mutfak', 4, 0, 2.6, 2],
      ['salon', 'Salon', 'salon', 1.6, 2, 5, 3.6],
      ['yatak', 'Yatak odası', 'yatak', 6.6, 0, 3.4, 5.6],
      ['balkon', 'Balkon', 'balkon', 1.6, 5.6, 5, 1.4]
    ],
    d: [[.8, 0, 'x', 1, 'main'], [1.6, 1, 'z', .8], [5.3, 2, 'x', .9], [6.6, 4.4, 'z', .9], [4.1, 5.6, 'x', 1.6, 'glass']],
    o: [[1.6, 2.4, 1.6, 4.2]]
  },
  B: {
    n: '2+1 Koridorsuz', k: '2+1', f: ['Koridorsuz', 'Ayrı mutfak', 'Geniş salon', 'Balkon'],
    r: [
      ['yatak1', 'Yatak odası', 'yatak', 0, 0, 4, 3.6],
      ['antre', 'Antre', 'antre', 4, 0, 2, 2.2],
      ['banyo', 'Banyo', 'banyo', 6, 0, 2.2, 2.2],
      ['mutfak', 'Mutfak', 'mutfak', 8.2, 0, 3, 2.2],
      ['yatak2', 'Çocuk odası', 'yatak', 0, 3.6, 4, 3.6],
      ['salon', 'Salon', 'salon', 4, 2.2, 7.2, 5],
      ['balkon', 'Balkon', 'balkon', 6, 7.2, 4, 1.4]
    ],
    d: [[5, 0, 'x', 1, 'main'], [6, 1.1, 'z', .8], [9.7, 2.2, 'x', .9], [4, 2.9, 'z', .9], [4, 5, 'z', .9], [8, 7.2, 'x', 1.6, 'glass']],
    o: [[4, 2.2, 6, 2.2]]
  },
  G: {
    n: '2+1 Amerikan mutfak', k: '2+1', f: ['Amerikan mutfak', 'Hol', 'Balkon'],
    r: [
      ['antre', 'Antre', 'antre', 0, 0, 2, 2],
      ['salon', 'Salon', 'salon', 2, 0, 6, 4.6],
      ['mutfak', 'Mutfak', 'mutfak', 8, 0, 3, 4.6],
      ['hol', 'Hol', 'koridor', 0, 2, 2, 3.4],
      ['banyo', 'Banyo', 'banyo', 0, 5.4, 2, 2.2],
      ['yatak1', 'Yatak odası', 'yatak', 2, 4.6, 4.4, 3],
      ['yatak2', 'Çocuk odası', 'yatak', 6.4, 4.6, 4.6, 3],
      ['balkon', 'Balkon', 'balkon', 11, 0, 1.4, 4.6]
    ],
    d: [[1, 0, 'x', 1, 'main'], [1, 5.4, 'x', .8], [2, 5, 'z', .8], [7.4, 4.6, 'x', .9], [11, 2.3, 'z', 1.4, 'glass']],
    o: [[2, 0, 2, 2], [8, 0, 8, 4.6], [0, 2, 2, 2]]
  },
  C: {
    n: '2+1 Koridorlu', k: '2+1', f: ['Koridorlu', 'Ayrı mutfak', 'Kiler', 'Balkon'],
    r: [
      ['kiler', 'Kiler', 'kiler', 0, 0, 2.2, 2.8],
      ['yatak1', 'Yatak odası', 'yatak', 2.2, 0, 3.6, 3.2],
      ['banyo', 'Banyo', 'banyo', 5.8, 0, 2.2, 3.2],
      ['yatak2', 'Çocuk odası', 'yatak', 8, 0, 3.2, 3.2],
      ['antre', 'Antre', 'antre', 0, 2.8, 2.2, 1.6],
      ['koridor', 'Koridor', 'koridor', 2.2, 3.2, 9, 1.2],
      ['salon', 'Salon', 'salon', 0, 4.4, 6.6, 4.6],
      ['mutfak', 'Mutfak', 'mutfak', 6.6, 4.4, 4.6, 3.2],
      ['balkon', 'Balkon', 'balkon', 6.6, 7.6, 4.6, 1.4]
    ],
    d: [[1.1, 2.8, 'x', .8], [4, 3.2, 'x', .9], [6.9, 3.2, 'x', .8], [9.6, 3.2, 'x', .9], [0, 3.6, 'z', 1, 'main'],
      [8.9, 4.4, 'x', .9], [8.9, 7.6, 'x', .9, 'glass'], [6.6, 8.3, 'z', 1.2, 'glass'], [4.4, 4.4, 'x', 1.4, 'dbl']],
    o: [[2.2, 3.2, 2.2, 4.4], [0, 4.4, 2.2, 4.4]]
  },
  E: {
    n: '3+1 Amerikan mutfak', k: '3+1', f: ['Amerikan mutfak', 'Hol', 'Geniş balkon'],
    r: [
      ['balkon', 'Balkon', 'balkon', 2.2, -1.4, 6.4, 1.4],
      ['antre', 'Antre', 'antre', 0, 0, 2.2, 2.6],
      ['salon', 'Salon', 'salon', 2.2, 0, 6.4, 5.2],
      ['mutfak', 'Mutfak', 'mutfak', 8.6, 0, 3.4, 3.6],
      ['hol', 'Hol', 'koridor', 0, 2.6, 2.2, 3.8],
      ['banyo', 'Banyo', 'banyo', 0, 6.4, 2.2, 2.6],
      ['yatak1', 'Yatak odası', 'yatak', 2.2, 5.2, 3.6, 3.8],
      ['yatak2', 'Çocuk odası', 'yatak', 5.8, 5.2, 2.8, 3.8],
      ['yatak3', 'Çalışma odası', 'yatak', 8.6, 3.6, 3.4, 5.4]
    ],
    d: [[0, 1.3, 'z', 1, 'main'], [1.1, 6.4, 'x', .8], [2.2, 5.8, 'z', .9], [7.2, 5.2, 'x', .9], [8.6, 4.4, 'z', .9], [5.4, 0, 'x', 1.8, 'glass']],
    o: [[2.2, 0, 2.2, 2.6], [8.6, 0, 8.6, 3.6], [0, 2.6, 2.2, 2.6]]
  },
  D: {
    n: '3+1 Koridorlu', k: '3+1', f: ['Koridorlu', 'Ebeveyn banyosu', 'Ayrı mutfak', 'Balkon'],
    r: [
      ['balkon', 'Balkon', 'balkon', 0, -1.4, 5, 1.4],
      ['salon', 'Salon', 'salon', 0, 0, 5, 6],
      ['antre', 'Antre', 'antre', 5, 0, 1.6, 2.4],
      ['mutfak', 'Mutfak', 'mutfak', 6.6, 0, 5, 3.2],
      ['koridor', 'Koridor', 'koridor', 5, 2.4, 1.6, 7.6],
      ['banyo', 'Banyo', 'banyo', 6.6, 3.2, 2.6, 2.4],
      ['ebanyo', 'Ebeveyn banyosu', 'banyo', 9.2, 3.2, 2.4, 2.4],
      ['yatak1', 'Ebeveyn odası', 'yatak', 6.6, 5.6, 5, 4.4],
      ['yatak2', 'Çocuk odası', 'yatak', 0, 6, 5, 4],
      ['yatak3', 'Misafir odası', 'yatak', 3, 10, 5.4, 3.2]
    ],
    d: [[2.5, 0, 'x', 1.6, 'glass'], [5.8, 0, 'x', 1, 'main'], [6.6, 1.2, 'z', .9], [6.6, 4.4, 'z', .8], [10.4, 5.6, 'x', .8],
      [6.6, 6.4, 'z', .9], [5, 7, 'z', .9], [5.8, 10, 'x', .9]],
    o: [[5, 3.4, 5, 5.4], [5, 2.4, 6.6, 2.4]]
  }
};

// Bina: her katta farkli daireler. m:1 = ayna (simetrik) plan
window.BUILDING = [
  { k: 'Zemin kat', a: [{ no: 1, p: 'A' }, { no: 2, p: 'F' }] },
  { k: '1. kat', a: [{ no: 3, p: 'B' }, { no: 4, p: 'G' }] },
  { k: '2. kat', a: [{ no: 5, p: 'C' }, { no: 6, p: 'E' }] },
  { k: '3. kat', a: [{ no: 7, p: 'D' }, { no: 8, p: 'A', m: 1 }] },
  { k: '4. kat (çatı katı)', a: [{ no: 9, p: 'G', m: 1 }, { no: 10, p: 'B', m: 1 }] }
];

// Oda turune gore varsayilanlar
window.RDEF = {
  salon: { wall: '#efe9df', fin: 'boya', floor: 'parke', lt: 'avize' },
  mutfak: { wall: '#f7f6f2', fin: 'metro', floor: 'serGri', lt: 'panel' },
  yatak: { wall: '#e9e2d6', fin: 'boya', floor: 'parke', lt: 'plafonyer' },
  banyo: { wall: '#f2f2f0', fin: 'fayans', floor: 'serBeyaz', lt: 'spot' },
  antre: { wall: '#efe9df', fin: 'boya', floor: 'mermer', lt: 'spot' },
  koridor: { wall: '#efe9df', fin: 'boya', floor: 'mermer', lt: 'spot' },
  kiler: { wall: '#f7f6f2', fin: 'boya', floor: 'serGri', lt: 'plafonyer' },
  balkon: { wall: '#e4ddd0', fin: 'boya', floor: 'deck', lt: 'plafonyer' },
  bahce: { wall: '#e4ddd0', fin: 'boya', floor: 'cim', lt: 'yok' },
  teras: { wall: '#e4ddd0', fin: 'boya', floor: 'deck', lt: 'yok' },
  kisbahce: { wall: '#f4f1ea', fin: 'boya', floor: 'traverten', lt: 'spot' },
  garaj: { wall: '#d9d6cf', fin: 'boya', floor: 'beton', lt: 'panel' },
  calisma: { wall: '#e9e2d6', fin: 'boya', floor: 'parke', lt: 'plafonyer' },
  cocuk: { wall: '#d8e6f0', fin: 'boya', floor: 'parkeAcik', lt: 'plafonyer' },
  yemek: { wall: '#efe9df', fin: 'boya', floor: 'parke', lt: 'sarkit' },
  giyinme: { wall: '#f1e7d0', fin: 'boya', floor: 'parke', lt: 'spot' },
  camasir: { wall: '#f7f6f2', fin: 'fayans', floor: 'serBeyaz', lt: 'panel' },
  wc: { wall: '#f2f2f0', fin: 'fayans', floor: 'serBeyaz', lt: 'spot' }
};
