// What goes into the game library, and the names people know the players by.
const m = (id, title, year, place, ...files) => ({ id, kind: 'title', title, year, place, files: files.length ? files : [`WorldChamp${year}`] });
const e = (id, title, year, ...files) => ({ id, kind: 'event', title, year, files });
const wc = (year, title, place, file) => m(`wc${file?.match(/\d{4}\w?$/)?.[0] ?? year}`, title, year, place, file ?? `WorldChamp${year}`);

const TITLES = [
  wc(1886, 'Steinitz vs Zukertort', 'United States'), wc(1889, 'Steinitz vs Chigorin', 'Havana'), wc(1890, 'Steinitz vs Gunsberg', 'New York'),
  wc(1892, 'Steinitz vs Chigorin', 'Havana'), wc(1894, 'Lasker vs Steinitz', 'North America'), wc(1896, 'Lasker vs Steinitz', 'Moscow'),
  wc(1907, 'Lasker vs Marshall', 'United States'), wc(1908, 'Lasker vs Tarrasch', 'Germany'), wc(1910, 'Lasker vs Schlechter', 'Vienna and Berlin', 'WorldChamp1910a'),
  wc(1910, 'Lasker vs Janowski', 'Berlin', 'WorldChamp1910b'), wc(1921, 'Capablanca vs Lasker', 'Havana'), wc(1927, 'Alekhine vs Capablanca', 'Buenos Aires'),
  wc(1929, 'Alekhine vs Bogoljubow', 'Germany and Netherlands'), wc(1934, 'Alekhine vs Bogoljubow', 'Germany'), wc(1935, 'Euwe vs Alekhine', 'Netherlands'),
  wc(1937, 'Alekhine vs Euwe', 'Netherlands'), wc(1948, 'Match tournament', 'The Hague and Moscow'), wc(1951, 'Botvinnik vs Bronstein', 'Moscow'),
  wc(1954, 'Botvinnik vs Smyslov', 'Moscow'), wc(1957, 'Smyslov vs Botvinnik', 'Moscow'), wc(1958, 'Botvinnik vs Smyslov', 'Moscow'),
  wc(1960, 'Tal vs Botvinnik', 'Moscow'), wc(1961, 'Botvinnik vs Tal', 'Moscow'), wc(1963, 'Petrosian vs Botvinnik', 'Moscow'),
  wc(1966, 'Petrosian vs Spassky', 'Moscow'), wc(1969, 'Spassky vs Petrosian', 'Moscow'), wc(1972, 'Fischer vs Spassky', 'Reykjavik'),
  wc(1978, 'Karpov vs Korchnoi', 'Baguio'), wc(1981, 'Karpov vs Korchnoi', 'Merano'), wc(1984, 'Karpov vs Kasparov', 'Moscow'),
  wc(1985, 'Kasparov vs Karpov', 'Moscow'), wc(1986, 'Kasparov vs Karpov', 'London and Leningrad'), wc(1987, 'Kasparov vs Karpov', 'Seville'),
  wc(1990, 'Kasparov vs Karpov', 'New York and Lyon'), m('pca1993', 'Kasparov vs Short', 1993, 'London', 'PCAChamp1993'), m('pca1995', 'Kasparov vs Anand', 1995, 'New York', 'PCAChamp1995'),
  m('fide1993', 'Karpov vs Timman', 1993, 'Netherlands and Jakarta', 'FideChamp1993'), m('fide1996', 'Karpov vs Kamsky', 1996, 'Elista', 'FideChamp1996'),
  wc(2000, 'Kramnik vs Kasparov', 'London'), wc(2004, 'Kramnik vs Leko', 'Brissago'), m('fide2005', 'San Luis tournament', 2005, 'San Luis', 'FideChamp2005'),
  wc(2006, 'Kramnik vs Topalov', 'Elista'), wc(2007, 'Mexico City tournament', 'Mexico City'), wc(2008, 'Anand vs Kramnik', 'Bonn'),
  wc(2010, 'Anand vs Topalov', 'Sofia'), wc(2012, 'Anand vs Gelfand', 'Moscow'), wc(2013, 'Carlsen vs Anand', 'Chennai'), wc(2014, 'Carlsen vs Anand', 'Sochi'),
  wc(2016, 'Carlsen vs Karjakin', 'New York'), wc(2018, 'Carlsen vs Caruana', 'London'), wc(2021, 'Carlsen vs Nepomniachtchi', 'Dubai'),
  wc(2023, 'Ding vs Nepomniachtchi', 'Astana'), wc(2024, 'Gukesh vs Ding', 'Singapore'), wc(2026, 'Sindarov vs Gukesh', 'Geneva'),
];
const CANDS = [1950, 1953, 1956, 1959, 1962, 1965, 1968, 1971, 1974, 1977, 1980, 1983, 1985, 1988, 1990, 2011, 2013, 2014, 2016, 2018, 2020, 2022, 2024]
  .map((y) => ({ id: `cand${y}`, kind: 'cand', title: 'Candidates', year: y, files: [`Candidates${y}`] }));
const EVENTS = [
  e('london1851', 'London', 1851, 'London1851'), e('london1883', 'London', 1883, 'London1883'), e('hastings1895', 'Hastings', 1895, 'Hastings1895'),
  e('stpetersburg1895', 'St Petersburg', 1895, 'StPetersburg1895'), e('nuremberg1896', 'Nuremberg', 1896, 'Nuremberg1896'), e('cambridge1904', 'Cambridge Springs', 1904, 'Cambridge1904'),
  e('stpetersburg1909', 'St Petersburg', 1909, 'StPetersburg1909'), e('sansebastian1911', 'San Sebastián', 1911, 'SanSebastian1911'), e('sansebastian1912', 'San Sebastián', 1912, 'SanSebastian1912'),
  e('stpetersburg1914', 'St Petersburg', 1914, 'StPetersburg1914'), e('newyork1924', 'New York', 1924, 'NewYork1924'), e('moscow1925', 'Moscow', 1925, 'Moscow1925'),
  e('newyork1927', 'New York', 1927, 'NewYork1927'), e('karlsbad1929', 'Karlsbad', 1929, 'Karlsbad1929'), e('sanremo1930', 'San Remo', 1930, 'SanRemo1930'),
  e('bled1931', 'Bled', 1931, 'Bled1931'), e('zurich1934', 'Zurich', 1934, 'Zurich1934'), e('moscow1935', 'Moscow', 1935, 'Moscow1935'), e('nottingham1936', 'Nottingham', 1936, 'Nottingham1936'),
  e('avro1938', 'AVRO', 1938, 'AVRO1938'), e('groningen1946', 'Groningen', 1946, 'Groningen1946'), e('bled1961', 'Bled', 1961, 'Bled1961'), e('santamonica1966', 'Santa Monica', 1966, 'SantaMonica1966'),
  e('palma1970', 'Palma Interzonal', 1970, 'Interzonal1970'), e('montreal1979', 'Montreal', 1979, 'Montreal1979'), e('bugojno1978', 'Bugojno', 1978, 'Bugojno1978'),
  e('linares1993', 'Linares', 1993, 'Linares1993'), e('linares1994', 'Linares', 1994, 'Linares1994'), e('laspalmas1996', 'Las Palmas', 1996, 'LasPalmas1996'),
  e('linares1998', 'Linares', 1998, 'Linares1998'), e('linares1999', 'Linares', 1999, 'Linares1999'), e('wijk1999', 'Wijk aan Zee', 1999, 'WijkaanZee1999'),
  e('wijk2001', 'Wijk aan Zee', 2001, 'WijkaanZee2001'), e('linares2003', 'Linares', 2003, 'Linares2003'), e('wijk2008', 'Wijk aan Zee', 2008, 'WijkaanZee2008'),
  e('nanjing2009', 'Nanjing', 2009, 'Nanjing2009'), e('london2012', 'London Classic', 2012, 'London2012'), e('wijk2013', 'Wijk aan Zee', 2013, 'WijkaanZee2013'),
  e('zurich2014', 'Zurich', 2014, 'Zurich2014'), e('stlouis2014', 'Sinquefield Cup', 2014, 'SaintLouis2014'), e('shamkir2018', 'Shamkir', 2018, 'Shamkir2018'),
  e('wijk2020', 'Wijk aan Zee', 2020, 'WijkaanZee2020'), e('stavanger2023', 'Norway Chess', 2023, 'Stavanger2023'), e('wijk2024', 'Wijk aan Zee', 2024, 'WijkaanZee2024'), e('stavanger2024', 'Norway Chess', 2024, 'Stavanger2024'),
];
export const SHELVES = [...TITLES, ...CANDS, ...EVENTS];

/** Names as they are best known. */
export const NAMES = {
  'Gary Kasparov': 'Garry Kasparov', 'Robert James Fischer': 'Bobby Fischer', 'Jose Raul Capablanca': 'José Raúl Capablanca', 'William Steinitz': 'Wilhelm Steinitz',
  'Vassily Smyslov': 'Vasily Smyslov', 'Samuel Herman Reshevsky': 'Samuel Reshevsky', 'Johannes Hermann Zukertort': 'Johannes Zukertort', 'Dawid Markelowicz Janowsky': 'Dawid Janowski',
  'Efim D Bogoljubow': 'Efim Bogoljubow', 'Mihail Tal': 'Mikhail Tal', 'Viktor Lvovich Korchnoi': 'Viktor Korchnoi', 'Judit Polgar': 'Judit Polgár',
  'Harry Nelson Pillsbury': 'Harry Pillsbury', 'Artur Jussupow': 'Artur Yusupov', 'Frank James Marshall': 'Frank Marshall',
  'Viktor Kortschnoj': 'Viktor Korchnoi', 'Saviely Tartakower': 'Savielly Tartakower', 'Aaron  Nimzowitsch': 'Aron Nimzowitsch', 'Aaron Nimzowitsch': 'Aron Nimzowitsch', 'Milan Sr Vidmar': 'Milan Vidmar', 'Geza Maroczy': 'Géza Maróczy', 'Richard Reti': 'Richard Réti', 'Robert Huebner': 'Robert Hübner',
  'M Vachier Lagrave': 'Maxime Vachier-Lagrave', 'Maxime Vachier Lagrave': 'Maxime Vachier-Lagrave', 'A Muzychuk': 'Anna Muzychuk', 'H Koneru': 'Humpy Koneru', 'K Alekseenko': 'Kirill Alekseenko', 'N Abasov': 'Nijat Abasov', 'A Tari': 'Aryan Tari', 'Ernst Gruenfeld': 'Ernst Grünfeld', 'Fritz Saemisch': 'Fritz Sämisch',
  'Isaak Boleslavsky': 'Isaac Boleslavsky', 'Johann Jacob Loewenthal': 'Johann Löwenthal', 'Goesta Stoltz': 'Gösta Stoltz', 'Vassily Ivanchuk': 'Vasyl Ivanchuk', 'Gukesh D': 'Gukesh Dommaraju', 'D Gukesh': 'Gukesh Dommaraju', 'R Praggnanandhaa': 'Rameshbabu Praggnanandhaa',
};
