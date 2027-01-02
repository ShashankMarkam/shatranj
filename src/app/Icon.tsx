/** Hand-drawn Hawa icons: a fine ink line with one soft colour wash printed slightly off. */
const PATHS = {
  repeat: { spot: '#E4793A', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M46 28a14 14 0 0 0-27-3', 'M18 36a14 14 0 0 0 27 3', 'M19 15v11h11', 'M45 49V38H34'] },
  home: { spot: '#F2B04C', d: ['M14 30v26h36V30L32 14z'], line: ['M6 32L32 9l26 23', 'M26 56V40h12v16'] },
  cap: { spot: '#EDA9B9', d: ['M32 10L60 23 32 36 4 23z'], line: ['M17 30v15c8 8 22 8 30 0V30', 'M56 25v19', 'M56 44a3 3 0 1 0 .1 0z'] },
  puzzle: { spot: '#9DB596', d: ['M8 20h14c-4-7 0-13 7-13s11 6 7 13h14v13c7-4 13 0 13 7s-6 11-13 7v11H8V44c7 4 13 0 13-6s-6-10-13-6z'], line: [] },
  bullet: { spot: '#E4793A', d: ['M34 5c2 12 16 17 16 34a18 19 0 0 1-36 0c0-9 5-13 8-18 1 5 3 8 6 9 4-7 2-16 6-25z'], line: ['M32 36c6 6 9 9 9 14a9 9 0 0 1-18 0c0-5 4-7 9-14z'] },
  chart: { spot: '#C7D8EC', d: ['M12 34h10v20H12z', 'M27 22h10v32H27z', 'M42 10h10v44H42z'], line: ['M6 56h52'] },
  calendar: { spot: '#C7D8EC', d: ['M8 14h48v42H8z'], line: ['M8 27h48', 'M20 7v13M44 7v13', 'M19 38h6M30 38h6M41 38h6M19 47h6M30 47h6'] },
  heart: { spot: '#EE7F6A', d: ['M32 55C12 42 6 32 8 22c3-13 19-15 24-3 5-12 21-10 24 3 2 10-4 20-24 33z'], line: [] },
  help: { spot: '#F6D58B', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M24 25c0-12 17-12 17-1 0 8-9 7-9 16', 'M32 49v1'] },
  alert: { spot: '#F2B04C', d: ['M32 7l27 47H5z'], line: ['M32 24v15', 'M32 46v1'] },
  gear: { spot: '#C7D8EC', d: ['M27 6h10l2 7 6 3 7-3 5 9-6 5v10l6 5-5 9-7-3-6 3-2 7H27l-2-7-6-3-7 3-5-9 6-5V27l-6-5 5-9 7 3 6-3z'], line: ['M32 23a9 9 0 1 0 .1 0z'] },
  sliders: { spot: '#C7D8EC', d: ['M22 12a6 6 0 1 0 .1 0z', 'M42 26a6 6 0 1 0 .1 0z', 'M26 40a6 6 0 1 0 .1 0z'], line: ['M6 18h10M28 18h30M6 32h30M48 32h10M6 46h14M32 46h26'] },
  chai: { spot: '#F2B04C', d: ['M16 24h32l-4 30H20z'], line: ['M13 24h38', 'M24 7c-4 3 4 6 0 10M33 5c-4 3 4 7 0 11M42 7c-4 3 4 6 0 10'] },
  diya: { spot: '#F2B04C', d: ['M6 38c1 10 10 16 26 16s25-6 26-16z', 'M32 8c8 8 9 16 0 25-9-9-8-17 0-25z'], line: ['M32 22c2 3 2 6 0 9'] },
  patang: { spot: '#C7D8EC', d: ['M32 4l22 20-22 22L10 24z'], line: ['M32 4v42M10 24h44', 'M32 46c-7 3 7 6 0 10s7 5 0 8'] },
  kitaab: { spot: '#EDA9B9', d: ['M6 14c10-4 20-3 26 4 6-7 16-8 26-4v36c-10-4-20-3-26 4-6-7-16-8-26-4z'], line: ['M32 18v36', 'M12 24c6-2 12-1 16 2M12 33c6-2 12-1 16 2M36 26c4-3 10-4 16-2M36 35c4-3 10-4 16-2'] },
  stamp: { spot: '#EDA9B9', d: ['M9 9h46v46H9z'], line: ['M17 17h30v30H17z', 'M20 42l9-12 6 8 5-6 6 10', 'M12 9v-3M20 9v-3M28 9v-3M36 9v-3M44 9v-3M52 9v-3'] },
  goti: { spot: '#E4793A', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M32 17a15 15 0 1 0 .1 0z', 'M32 28a4 4 0 1 0 .1 0z'] },
  kamal: { spot: '#EDA9B9', d: ['M32 8c8 8 9 24 0 38-9-14-8-30 0-38z', 'M30 48C18 46 8 38 6 26c11 0 21 6 24 22z', 'M34 48c12-2 22-10 24-22-11 0-21 6-24 22z'], line: ['M10 54h44'] },
  ghoda: { spot: '#C7D8EC', d: ['M18 49C18 38 22 33 29 29C24 29 19 31 15 33C11 30 11 26 15 21C19 15 24 11 28 10L30 5L35 9C43 12 47 22 46 33C45 39 44 44 44 49z', 'M14 49h34v7H14z'], line: ['M38 12c4 4 6 12 4 20'] },
  board: { spot: '#9DB596', d: ['M7 9h50v50H7z'], line: ['M7 25h50M7 42h50M23 9v50M40 9v50'] },
  ghanti: { spot: '#F6D58B', d: ['M32 7c-10 0-16 8-16 18v13l-5 9h42l-5-9V25c0-10-6-18-16-18z', 'M25 52a7 7 0 0 0 14 0z'], line: [] },
  person: { spot: '#C7D8EC', d: ['M32 6a13 13 0 1 0 .1 0z', 'M9 58c0-15 10-23 23-23s23 8 23 23z'], line: [] },
  lock: { spot: '#C7D8EC', d: ['M14 30h36v26H14z'], line: ['M22 30V20a10 10 0 0 1 20 0v10', 'M32 40v8'] },
  kalash: { spot: '#EDA9B9', d: ['M20 24c-6 6-9 14-5 22 3 7 10 12 17 12s14-5 17-12c4-8 1-16-5-22z'], line: ['M21 24h22', 'M22 14c-6-3-11-1-13 4M42 14c6-3 11-1 13 4', 'M32 5a8 9 0 1 0 .1 0z'] },
  chand: { spot: '#C7D8EC', d: ['M40 8a24 24 0 1 0 16 34A20 20 0 0 1 40 8z'], line: ['M50 12v7M46.5 15.5h7', 'M20 12v5M17.5 14.5h5'] },
  surya: { spot: '#F2B04C', d: ['M32 20a12 12 0 1 0 .1 0z'], line: ['M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M12 52l6-6M46 18l6-6'] },
  tick: { spot: '#9DB596', d: ['M8 34l14 14L56 14'], line: [] },
  fork: { spot: '#C7D8EC', d: ['M16 8h32v14c0 6-6 10-16 10s-16-4-16-10z'], line: ['M16 8v14c0 6 6 10 16 10s16-4 16-10V8', 'M32 8v24', 'M32 32v24', 'M26 56h12'] },
  pin: { spot: '#EDA9B9', d: ['M22 8h20l-4 16 8 8H18l8-8z'], line: ['M22 8h20l-4 16 8 8H18l8-8z', 'M32 32v24'] },
  skewer: { spot: '#F2B04C', d: ['M18 24a8 8 0 1 0 .1 0z', 'M38 24a8 8 0 1 0 .1 0z'], line: ['M4 32h52', 'M50 25l7 7-7 7'] },
  reveal: { spot: '#F2B04C', d: ['M22 14h20v20H22z'], line: ['M22 14h20v20H22z', 'M4 46h52', 'M48 38l8 8-8 8'] },
  revealcheck: { spot: '#F2B04C', d: ['M36 44l-3-20 9 7 7-12 7 12 5-5-3 18z'], line: ['M36 44l-3-20 9 7 7-12 7 12 5-5-3 18z', 'M4 34h22', 'M18 26l8 8-8 8'] },
  twochecks: { spot: '#EDA9B9', d: ['M32 26a12 12 0 1 0 .1 0z'], line: ['M32 26a12 12 0 1 0 .1 0z', 'M4 10l16 14', 'M10 24h10V13', 'M60 10L44 24', 'M54 24H44V13'] },
  xray: { spot: '#C7D8EC', d: ['M32 14a18 18 0 1 0 .1 0z'], line: ['M32 14a18 18 0 1 0 .1 0z', 'M2 32h10', 'M20 32h6', 'M34 32h6', 'M48 32h12', 'M54 25l7 7-7 7'] },
  passant: { spot: '#EDA9B9', d: ['M22 14a8 8 0 1 0 .1 0z', 'M13 54c0-13 3-17 9-21 6 4 9 8 9 21z'], line: ['M22 14a8 8 0 1 0 .1 0z', 'M13 54c0-13 3-17 9-21 6 4 9 8 9 21', 'M8 54h28', 'M38 40l18-20', 'M44 18h13v13'] },
  n1: { spot: '#F2B04C', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M25 22l9-7v34'] },
  n2: { spot: '#F2B04C', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M23 24c0-13 19-13 19 0 0 9-19 14-19 25h20'] },
  n3: { spot: '#F2B04C', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M23 19c5-7 18-6 18 4 0 6-5 8-10 8 6 0 12 2 12 9 0 11-16 12-21 4'] },
  n4: { spot: '#F2B04C', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M37 49V15L20 39h25'] },
  n5: { spot: '#F2B04C', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M41 15H25l-2 15c8-5 20-2 20 8 0 12-15 14-21 6'] },
  lupa: { spot: '#C7D8EC', d: ['M27 6a21 21 0 1 0 .1 0z'], line: ['M42 42l16 16', 'M18 27l7 7 12-13'] },
  history: { spot: '#F2B04C', d: ['M34 8a24 24 0 1 0 .1 0z'], line: ['M34 19v13l9 6', 'M2 25l8 9 9-8'] },
  bookmark: { spot: '#E4793A', d: ['M16 6h32v52L32 45 16 58z'], line: ['M24 18h16M24 27h16'] },
  tray: { spot: '#C7D8EC', d: ['M6 36h14l4 8h16l4-8h14v20H6z'], line: ['M32 5v27', 'M21 22l11 11 11-11'] },
  pencil: { spot: '#EDA9B9', d: ['M44 6l14 14-30 30-18 4 4-18z'], line: ['M36 14l14 14', 'M14 36l14 14', 'M38 58h20'] },
  compass: { spot: '#9DB596', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M44 20l-7 17-17 7 7-17z', 'M32 30a2 2 0 1 0 .1 0z'] },
  trophy: { spot: '#F6D58B', d: ['M18 8h28v14c0 10-6 17-14 17s-14-7-14-17z'], line: ['M18 14H8c0 10 5 14 12 14', 'M46 14h10c0 10-5 14-12 14', 'M32 39v11', 'M20 56h24v-6H20z'] },
  eye: { spot: '#C7D8EC', d: ['M4 32c10-14 20-20 28-20s18 6 28 20c-10 14-20 20-28 20S14 46 4 32z'], line: ['M32 24a8 8 0 1 0 .1 0z', 'M32 30a2 2 0 1 0 .1 0z'] },
  evalbar: { spot: '#9DB596', d: ['M20 32h24v26H20z'], line: ['M20 6h24v52H20z', 'M50 32h8M6 32h8'] },
  crown: { spot: '#F2B04C', d: ['M8 48l-2-30 14 12 12-18 12 18 14-12-2 30z'], line: ['M8 54h48', 'M32 12a2 2 0 1 0 .1 0z'] },
  shield: { spot: '#9DB596', d: ['M32 6l22 8v16c0 14-10 24-22 28C20 54 10 44 10 30V14z'], line: ['M32 16v34', 'M18 28h28'] },
  hourglass: { spot: '#EDA9B9', d: ['M16 8h32v8c0 8-8 12-8 16s8 8 8 16v8H16v-8c0-8 8-12 8-16s-8-8-8-16z'], line: ['M12 8h40', 'M12 56h40'] },
  blast: { spot: '#E4793A', d: ['M32 4l6 16 16-6-8 16 14 8-16 4 4 16-16-8-12 12-2-16-16-4 14-10-8-16 16 6z'], line: ['M32 24v16', 'M24 32h16'] },
  magnet: { spot: '#EDA9B9', d: ['M12 10h14v24a6 6 0 0 0 12 0V10h14v24a20 20 0 0 1-40 0z'], line: ['M12 18h14', 'M38 18h14', 'M12 10h14v24a6 6 0 0 0 12 0V10h14'] },
  clear: { spot: '#C7D8EC', d: ['M8 22h40v20H8z'], line: ['M8 32h38', 'M40 24l10 8-10 8', 'M54 16v32'] },
  link: { spot: '#9DB596', d: ['M6 22h24v20H6z', 'M34 22h24v20H34z'], line: ['M6 22h24v20H6z', 'M34 22h24v20H34z', 'M22 32h20'] },
  clock: { spot: '#F2B04C', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M32 6a26 26 0 1 0 .1 0z', 'M32 16v16l10 6'] },
  cage: { spot: '#C7D8EC', d: ['M12 10h40v44H12z'], line: ['M12 10h40v44H12z', 'M22 10v44', 'M32 10v44', 'M42 10v44'] },
  pawn: { spot: '#EDA9B9', d: ['M32 8a9 9 0 1 0 .1 0z', 'M22 56c0-14 4-18 10-22 6 4 10 8 10 22z'], line: ['M32 8a9 9 0 1 0 .1 0z', 'M22 56c0-14 4-18 10-22 6 4 10 8 10 22', 'M16 56h32'] },
  rook: { spot: '#C7D8EC', d: ['M14 12h8v8h6v-8h8v8h6v-8h8v16H14z', 'M18 28h28l2 26H16z'], line: ['M14 12h8v8h6v-8h8v8h6v-8h8v16H14z', 'M18 28l-2 26h32l-2-26', 'M12 56h40'] },
  bishop: { spot: '#9DB596', d: ['M32 8a5 5 0 1 0 .1 0z', 'M32 16c12 6 14 18 8 28H24c-6-10-4-22 8-28z'], line: ['M32 8a5 5 0 1 0 .1 0z', 'M32 16c12 6 14 18 8 28H24c-6-10-4-22 8-28', 'M32 24v10', 'M27 29h10', 'M18 56h28', 'M22 44h20v12H22z'] },
  up: { spot: '#9DB596', d: ['M32 6l20 24H38v26H26V30H12z'], line: ['M32 6l20 24H38v26H26V30H12z'] },
  talwar: { spot: '#EDA9B9', d: ['M32 4l8 30H24z'], line: ['M32 4l8 30H24z', 'M16 38h32', 'M32 38v16', 'M26 58h12'] },
  people: { spot: '#C7D8EC', d: ['M24 10a10 10 0 1 0 .1 0z', 'M6 54c0-13 8-19 18-19s18 6 18 19z'], line: ['M42 12a9 9 0 0 1 2 17', 'M47 36c7 2 11 8 11 18'] },
  palette: { spot: '#EDA9B9', d: ['M32 8C18 8 7 18 7 32s11 24 24 24c5 0 6-4 5-8s2-7 6-7h7c5 0 8-4 8-9C57 18 46 8 32 8z'], line: ['M20 26a3 3 0 1 0 .1 0z', 'M32 18a3 3 0 1 0 .1 0z', 'M44 25a3 3 0 1 0 .1 0z', 'M19 38a3 3 0 1 0 .1 0z'] },
  globe: { spot: '#C7D8EC', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M6 32h52', 'M32 6c-9 8-12 17-12 26s3 18 12 26c9-8 12-17 12-26S41 14 32 6z'] },
  bolt: { spot: '#F2B04C', d: ['M38 4L15 35h14l-7 25 29-35H36z'], line: ['M5 14h13', 'M4 24h9'] },
  cloud: { spot: '#C7D8EC', d: ['M18 46a12 12 0 0 1-1-24 16 16 0 0 1 31-1 13 13 0 0 1-1 25z'], line: ['M32 28v26', 'M24 47l8 8 8-8'] },
  keys: { spot: '#9DB596', d: ['M6 16h52v32H6z'], line: ['M14 25h4M25 25h4M36 25h4M47 25h4', 'M14 33h4M25 33h4M36 33h4M47 33h4', 'M20 41h24'] },
  phone: { spot: '#C7D8EC', d: ['M18 6h28v52H18z'], line: ['M18 14h28', 'M28 51h8', 'M32 20v18M25 32l7 7 7-7'] },
  sparkle: { spot: '#F2B04C', d: ['M27 8l6 17 17 6-17 6-6 17-6-17-17-6 17-6z'], line: ['M50 8v10M45 13h10', 'M52 46v8M48 50h8'] },
  scroll: { spot: '#F6D58B', d: ['M14 10h34v36c0 6-4 9-9 9H20c5 0 8-3 8-9H14z'], line: ['M14 46H6c0 6 4 9 9 9h8', 'M22 20h18M22 28h18'] },
  camera: { spot: '#C7D8EC', d: ['M6 18h12l5-8h18l5 8h12v35H6z'], line: ['M32 24a11 11 0 1 0 .1 0z', 'M32 30a5 5 0 0 0-5 5', 'M49 26h3'] },
  code: { spot: '#9DB596', d: ['M6 12h52v40H6z'], line: ['M22 24l-8 8 8 8', 'M42 24l8 8-8 8', 'M36 20l-8 24'] },
  replay: { spot: '#E4793A', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M26 21l18 11-18 11z'] },
  pause: { spot: '#E4793A', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M25 22v20M39 22v20'] },
  undo: { spot: '#F2B04C', d: ['M7 25L26 8v10c19 0 31 9 31 36-6-13-15-17-31-17v10z'], line: [] },
  bulb: { spot: '#F2B04C', d: ['M32 10c-10 0-18 8-18 17 0 7 4 10 7 14 2 2 3 4 3 7h16c0-3 1-5 3-7 3-4 7-7 7-14 0-9-8-17-18-17z'], line: ['M32 17a5 5 0 1 0 .1 0z', 'M26 41c0-7 3-9 6-14 3 5 6 7 6 14z', 'M25 53h14', 'M28 59h8', 'M32 1v3M8 9l5 4M56 9l-5 4M2 29h6M56 29h6'] },
  flip: { spot: '#C7D8EC', d: ['M19 7l13 15h-7v30H13V22H6z', 'M45 57L32 42h7V12h12v30h7z'], line: [] },
  draw: { spot: '#F6D58B', d: ['M17 20l13-4 17 5v18l-13 11c-3 2-6 1-8-2l-9-10z'], line: ['M4 16l13 4v18L4 41', 'M60 16l-13 5v18l13 2', 'M31 17l-9 11c3 4 8 3 12-1l13 12', 'M34 40l5 5M40 35l5 5'] },
  flag: { spot: '#EE7F6A', d: ['M16 10c10-6 18 5 34 0v25c-16 5-24-6-34 0z'], line: ['M16 6v52'] },
  close: { spot: '#EDA9B9', d: ['M12 19l7-7 13 13 13-13 7 7-13 13 13 13-7 7-13-13-13 13-7-7 13-13z'], line: [] },
  back: { spot: '#C7D8EC', d: ['M30 9v14h27v18H30v14L6 32z'], line: [] },
  first: { spot: '#C7D8EC', d: ['M52 10v44L22 32z'], line: ['M13 10v44'] },
  prev: { spot: '#C7D8EC', d: ['M45 10v44L15 32z'], line: [] },
  fwd: { spot: '#C7D8EC', d: ['M19 10v44l30-22z'], line: [] },
  last: { spot: '#C7D8EC', d: ['M12 10v44l30-22z'], line: ['M51 10v44'] },
  redo: { spot: '#9DB596', d: ['M33 12V3l17 14-17 14v-9a13 13 0 1 0 13 14h10a23 23 0 1 1-23-24z'], line: [] },
  paste: { spot: '#F6D58B', d: ['M12 12h40v46H12z'], line: ['M23 6h18v11H23z', 'M21 28h22M21 38h22M21 48h13'] },
  save: { spot: '#9DB596', d: ['M8 8h38l10 10v38H8z'], line: ['M19 8v15h23V8', 'M18 56V37h28v19'] },
  bot: { spot: '#C7D8EC', d: ['M10 23h44v31H10z'], line: ['M32 23V10M26 10h12', 'M23 33v6M41 33v6', 'M25 46h14', 'M4 33v11M60 33v11'] },
  plus: { spot: '#9DB596', d: ['M26 8h12v18h18v12H38v18H26V38H8V26h18z'], line: [] },
  chat: { spot: '#C7D8EC', d: ['M8 10h48v34H30L17 56V44H8z'], line: ['M18 22h28M18 32h18'] },
  info: { spot: '#C7D8EC', d: ['M32 6a26 26 0 1 0 .1 0z'], line: ['M32 29v17M32 18v1'] },
} as const;

/** `flame` is the streak's own mark, drawn apart from the washed icons: see `Flame`. */
export type IconName = keyof typeof PATHS | 'flame';

/** The streak flame's colours, top to bottom: grey for a young streak, red-orange from a week, purple from a hundred days. */
const FLAME_COLOURS = { grey: ['#8f8f96', '#dcdce0'], red: ['#ff2158', '#ffc247'], purple: ['#6a1be0', '#e287f5'] } as const;
/** Three drawings of each shape with the same commands, so one melts into the next and the flame flickers. */
const OUTER = [
  'M32 62C16 62 6 52 6 39C6 31 10 26 15 21C15 27 18 31 22 31C28 24 20 14 36 2C36 14 50 20 46 33C49 37 54 33 54 27C57 31 58 35 58 40C58 53 47 62 32 62Z',
  'M32 62C16 62 7 52 7 40C7 33 9 28 12 23C15 29 19 32 23 30C28 22 22 15 31 3C35 13 49 22 46 34C50 37 55 32 58 27C58 32 57 36 57 41C57 53 46 62 32 62Z',
  'M32 62C17 62 6 51 6 39C6 32 11 25 17 22C14 28 17 32 21 31C27 25 24 13 39 4C37 15 51 19 47 32C48 37 52 34 52 26C56 30 59 34 58 40C57 53 47 62 32 62Z',
];
const INNER = [
  'M32 58C23 58 18 51 19 44C19 40 21 37 23 35C23 40 26 42 29 41C33 36 27 29 34 22C34 30 43 33 42 42C43 44 45 42 46 39C47 51 42 58 32 58Z',
  'M32 58C23 58 17 51 18 45C18 41 19 39 21 36C23 41 27 43 30 40C34 34 29 30 31 23C35 30 42 34 41 43C43 45 46 41 47 38C48 51 41 58 32 58Z',
  'M32 58C23 58 18 50 18 43C19 40 22 36 25 34C22 39 25 42 28 41C32 37 28 28 37 23C35 31 44 32 43 41C43 44 44 43 45 40C47 51 42 58 32 58Z',
];
/** Bits of fire that break off and rise. */
const SPARKS = [['M17 18c-4-3-3-9 3-11-3 4 1 6-3 11z', '0s'], ['M27 11c-3-3-2-7 0-9-1 4 4 4 0 9z', '0.45s']] as const;

/** Mount once near the app root: defines the hand-drawn wobble filter the icons use. */
export function SketchDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {Object.entries(FLAME_COLOURS).map(([tier, [top, bottom]]) => <linearGradient key={tier} id={`flame-${tier}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={top} /><stop offset="100%" stopColor={bottom} /></linearGradient>)}
        <filter id="sketch" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

/** The streak flame, flickering and inked by hand. It holds still for people who ask for less motion. */
function Flame({ size, days = 100 }: { size: number; days?: number }) {
  const tier = days >= 100 ? 'purple' : days >= 7 ? 'red' : 'grey';
  const moves = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const flicker = (frames: string[]) => moves && <animate attributeName="d" dur="0.9s" repeatCount="indefinite" values={[...frames, frames[0]].join(';')} />;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={`hicon flame-${tier}`}>
      <g filter="url(#sketch)" stroke="var(--text)" strokeWidth="2.5" strokeLinejoin="round">
        <path d={OUTER[0]} fill={`url(#flame-${tier})`}>{flicker(OUTER)}</path>
        <path d={INNER[0]} fill="#fff" fillOpacity="0.6" stroke="none">{flicker(INNER)}</path>
        {moves && SPARKS.map(([d, begin]) => (
          <path key={d} d={d} fill={`url(#flame-${tier})`} strokeWidth="1.5" opacity="0">
            <animate attributeName="opacity" dur="0.9s" begin={begin} repeatCount="indefinite" values="0;1;0" />
            <animateTransform attributeName="transform" type="translate" dur="0.9s" begin={begin} repeatCount="indefinite" values="0 4;0 -3" />
          </path>
        ))}
      </g>
    </svg>
  );
}

/** `draw` makes the ink lines draw themselves in once, like a pen, then the colour wash fades up. */
export function Icon({ name, size = 24, width = 3, draw = false, box = '0 0 64 64', days }: { name: IconName; size?: number; width?: number; draw?: boolean; box?: string; days?: number }) {
  if (name === 'flame') return <Flame size={size} days={days} />;
  const p = PATHS[name];
  const ink = [...p.d, ...p.line];
  return (
    <svg width={size} height={size} viewBox={box} aria-hidden="true" focusable="false" className={`hicon${draw ? ' draw' : ''}`}>
      <g filter="url(#sketch)">
        <g className="wash" fill={p.spot} fillOpacity={0.9} stroke="none" transform="translate(3 3)">
          {p.d.map((d, i) => <path key={`${i}-${d}`} d={d} />)}
        </g>
        <g className="ink" fill="none" stroke="var(--text)" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
          {ink.map((d, i) => <path key={`${i}-${d}`} d={d} pathLength={1} style={{ ['--i' as string]: i }} />)}
        </g>
      </g>
    </svg>
  );
}
