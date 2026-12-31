// Service worker de Forja: guarda toda la app en el dispositivo para que funcione
// sin internet (por ejemplo, en un gimnasio sin cobertura).
// La lista y la versión las rellena tools/offline.py; no las edites a mano.
const VERSION = 'df487a9366';
const FILES = {
  "./": "25f42f18bf 6654",
  "css/foco.css": "8b46a18469 38585",
  "css/styles.css": "8f4417afa3 146182",
  "fonts/fonts.css": "8b3441b1df 247",
  "fonts/hanken-var.woff2": "d13336905b 35724",
  "icons/apple-touch-icon.png": "5c96d69da1 2051",
  "icons/icon-192.png": "df2dfe6537 2194",
  "icons/icon-512.png": "b2cde18251 8240",
  "icons/icon-maskable-512.png": "154dfb84a7 7431",
  "img/figuras/claro/balanceo-piernas.webp": "3beaccd8e6 6290",
  "img/figuras/claro/bici-estatica.webp": "7cf1100de9 14728",
  "img/figuras/claro/bird-dog.webp": "14b249c45d 14562",
  "img/figuras/claro/boxeo-sombra.webp": "c7fedc4c99 8622",
  "img/figuras/claro/buenos-dias.webp": "e254cbda0c 11896",
  "img/figuras/claro/burpees.webp": "50b67bde8a 5312",
  "img/figuras/claro/cinta-correr.webp": "94ba674749 16664",
  "img/figuras/claro/circulos-brazos.webp": "0772f19111 10572",
  "img/figuras/claro/cobra.webp": "706937459b 10382",
  "img/figuras/claro/contractora.webp": "70b1c3a0b9 15160",
  "img/figuras/claro/crunch.webp": "0850d6a2a1 11254",
  "img/figuras/claro/cuerdas-batalla.webp": "141d521d7e 16466",
  "img/figuras/claro/curl-biceps.webp": "cb82dfa0a3 9166",
  "img/figuras/claro/curl-femoral.webp": "09fee58b29 15008",
  "img/figuras/claro/curl-martillo.webp": "57b9928a6f 8910",
  "img/figuras/claro/curl-polea.webp": "f315c41a42 11534",
  "img/figuras/claro/dead-bug.webp": "2546e3c3b8 14738",
  "img/figuras/claro/dominadas.webp": "5160b286e1 11010",
  "img/figuras/claro/elevacion-piernas.webp": "2817fe83e2 10386",
  "img/figuras/claro/elevacion-talones.webp": "d672433778 7622",
  "img/figuras/claro/elevaciones-frontales.webp": "838acedb26 8754",
  "img/figuras/claro/elevaciones-laterales.webp": "b24cc53e00 11108",
  "img/figuras/claro/elevaciones-y.webp": "7d60a3cf61 10730",
  "img/figuras/claro/estiramiento-cuadriceps.webp": "d79b557d31 10268",
  "img/figuras/claro/estiramiento-dorsal.webp": "6cc780783d 9136",
  "img/figuras/claro/estiramiento-flexores.webp": "0b2d906ac5 11242",
  "img/figuras/claro/estiramiento-gemelos.webp": "36416b9cf8 9436",
  "img/figuras/claro/estiramiento-gluteo.webp": "c9d28ca143 12500",
  "img/figuras/claro/estiramiento-hombro.webp": "63eac9c953 9362",
  "img/figuras/claro/estiramiento-isquios.webp": "068e8c479d 7158",
  "img/figuras/claro/estiramiento-pecho.webp": "cbaae0d230 9278",
  "img/figuras/claro/estiramiento-triceps.webp": "531823a9fd 9496",
  "img/figuras/claro/extension-cuadriceps.webp": "b6c3df6730 16112",
  "img/figuras/claro/extension-triceps.webp": "c89a62d00c 7982",
  "img/figuras/claro/face-pull.webp": "d4001a2b49 13802",
  "img/figuras/claro/flexiones-diamante.webp": "1b4a2d5dfa 5596",
  "img/figuras/claro/flexiones-pica.webp": "aaf2d68250 16360",
  "img/figuras/claro/flexiones-rodillas.webp": "b297a8922e 9970",
  "img/figuras/claro/flexiones.webp": "3c01808a0c 12068",
  "img/figuras/claro/fondos-banco.webp": "5a18815109 16108",
  "img/figuras/claro/fondos-paralelas.webp": "52e076693f 12720",
  "img/figuras/claro/fondos-suelo.webp": "7e352da5dc 17018",
  "img/figuras/claro/gemelos-maquina.webp": "b4c8368032 11024",
  "img/figuras/claro/gusano.webp": "eab438f508 6840",
  "img/figuras/claro/hip-thrust.webp": "833cc7a949 20952",
  "img/figuras/claro/hollow.webp": "23e8061dd3 11682",
  "img/figuras/claro/jalon-pecho.webp": "dc054c67ee 12328",
  "img/figuras/claro/kettlebell-swing.webp": "fb0c40c8d3 9076",
  "img/figuras/claro/mountain-climbers.webp": "5e8378ae46 8504",
  "img/figuras/claro/patada-gluteo.webp": "446251f001 14702",
  "img/figuras/claro/peso-muerto-rumano.webp": "3da6dff446 10666",
  "img/figuras/claro/peso-muerto.webp": "47792d6e59 16590",
  "img/figuras/claro/plancha.webp": "c448de0d23 11638",
  "img/figuras/claro/postura-nino.webp": "7578b684c0 9728",
  "img/figuras/claro/prensa-piernas.webp": "0086acf075 24890",
  "img/figuras/claro/press-banca-mancuernas.webp": "5f22c2f66f 15652",
  "img/figuras/claro/press-banca.webp": "ec5acfa971 15702",
  "img/figuras/claro/press-frances.webp": "0aecd87bec 18008",
  "img/figuras/claro/press-inclinado-mancuernas.webp": "c74d3a5f74 16446",
  "img/figuras/claro/press-militar.webp": "8cddd1a37f 11078",
  "img/figuras/claro/press-pecho-maquina.webp": "398e72a41b 16398",
  "img/figuras/claro/puente-gluteos.webp": "541e2ea973 10734",
  "img/figuras/claro/puente-isquios.webp": "3a56b672e6 10726",
  "img/figuras/claro/puente-una-pierna.webp": "7c82bdeb01 12064",
  "img/figuras/claro/remo-barra.webp": "e1e44a9f61 13616",
  "img/figuras/claro/remo-ergometro.webp": "bf35a3373a 16846",
  "img/figuras/claro/remo-invertido.webp": "42e3a17b5e 16298",
  "img/figuras/claro/remo-mancuerna.webp": "d31d263266 15256",
  "img/figuras/claro/remo-polea.webp": "7d0e065fb3 17358",
  "img/figuras/claro/rodillas-altas.webp": "de07277c4f 10314",
  "img/figuras/claro/rodillas-pecho.webp": "5b96d0cacb 8854",
  "img/figuras/claro/saltar-comba.webp": "4b1449d6ba 12648",
  "img/figuras/claro/saltos-cajon.webp": "d0be907caf 9830",
  "img/figuras/claro/saltos-rodillas-pecho.webp": "2ad5a64e39 6592",
  "img/figuras/claro/saltos-tijera.webp": "5890a41b98 10216",
  "img/figuras/claro/sentadilla-barra.webp": "47551bdaa2 16842",
  "img/figuras/claro/sentadilla-bulgara.webp": "b16152ac95 13330",
  "img/figuras/claro/sentadilla-goblet.webp": "662726b3d4 11194",
  "img/figuras/claro/sentadilla-pared.webp": "1837dc8e71 7468",
  "img/figuras/claro/sentadilla-salto.webp": "03a038e18c 5360",
  "img/figuras/claro/sentadilla-sumo.webp": "b927855c47 11460",
  "img/figuras/claro/sentadilla.webp": "a95280e0a6 12910",
  "img/figuras/claro/sprawl.webp": "e4bf18dba6 10774",
  "img/figuras/claro/subida-cajon.webp": "27ac099d87 6912",
  "img/figuras/claro/superman.webp": "6bc8e3670f 11474",
  "img/figuras/claro/talones-gluteo.webp": "68c03e9eed 8248",
  "img/figuras/claro/toques-hombro.webp": "96c876d38e 6246",
  "img/figuras/claro/triceps-polea.webp": "4380002fac 12086",
  "img/figuras/claro/zancada-atras.webp": "5b5d270f86 9610",
  "img/figuras/claro/zancada-mancuernas.webp": "40c35b2e7b 9276",
  "img/figuras/claro/zancada-salto.webp": "24de766b00 13152",
  "img/figuras/claro/zancada.webp": "2e5fd06c17 9514",
  "img/figuras/oscuro/balanceo-piernas.webp": "3a71e7ef55 6630",
  "img/figuras/oscuro/bici-estatica.webp": "968b71f9c6 15322",
  "img/figuras/oscuro/bird-dog.webp": "c06fe45748 15166",
  "img/figuras/oscuro/boxeo-sombra.webp": "cf03238b57 9104",
  "img/figuras/oscuro/buenos-dias.webp": "46678080b8 12530",
  "img/figuras/oscuro/burpees.webp": "c7567e19f7 6238",
  "img/figuras/oscuro/cinta-correr.webp": "2bbba807e5 17460",
  "img/figuras/oscuro/circulos-brazos.webp": "bfedbab7d5 11112",
  "img/figuras/oscuro/cobra.webp": "914ebad757 10972",
  "img/figuras/oscuro/contractora.webp": "cd3e17dd2f 15714",
  "img/figuras/oscuro/crunch.webp": "8518d5936c 11804",
  "img/figuras/oscuro/cuerdas-batalla.webp": "832236602b 16992",
  "img/figuras/oscuro/curl-biceps.webp": "9ff26b345e 9644",
  "img/figuras/oscuro/curl-femoral.webp": "4fb7b6fe84 15492",
  "img/figuras/oscuro/curl-martillo.webp": "41da2b31e4 9514",
  "img/figuras/oscuro/curl-polea.webp": "77e7f0c791 11830",
  "img/figuras/oscuro/dead-bug.webp": "8172545116 15486",
  "img/figuras/oscuro/dominadas.webp": "fa906d5578 11504",
  "img/figuras/oscuro/elevacion-piernas.webp": "f71eb55098 10976",
  "img/figuras/oscuro/elevacion-talones.webp": "6ff2b38a2c 8106",
  "img/figuras/oscuro/elevaciones-frontales.webp": "76f72bc1fd 9356",
  "img/figuras/oscuro/elevaciones-laterales.webp": "520d443039 11894",
  "img/figuras/oscuro/elevaciones-y.webp": "6533254687 11418",
  "img/figuras/oscuro/estiramiento-cuadriceps.webp": "e105763521 10764",
  "img/figuras/oscuro/estiramiento-dorsal.webp": "37a0aa8742 9514",
  "img/figuras/oscuro/estiramiento-flexores.webp": "98a44c132d 11692",
  "img/figuras/oscuro/estiramiento-gemelos.webp": "8dc1312760 9814",
  "img/figuras/oscuro/estiramiento-gluteo.webp": "6f48ac359f 13246",
  "img/figuras/oscuro/estiramiento-hombro.webp": "628c1f26ae 9854",
  "img/figuras/oscuro/estiramiento-isquios.webp": "70f8313a69 8390",
  "img/figuras/oscuro/estiramiento-pecho.webp": "1324485179 9694",
  "img/figuras/oscuro/estiramiento-triceps.webp": "41f2306b51 10058",
  "img/figuras/oscuro/extension-cuadriceps.webp": "4a9004e6a0 16678",
  "img/figuras/oscuro/extension-triceps.webp": "b0043a133d 8454",
  "img/figuras/oscuro/face-pull.webp": "d94a7f73db 14364",
  "img/figuras/oscuro/flexiones-diamante.webp": "6b3d7aafb2 6732",
  "img/figuras/oscuro/flexiones-pica.webp": "7d62929906 18010",
  "img/figuras/oscuro/flexiones-rodillas.webp": "4e2cafc963 10376",
  "img/figuras/oscuro/flexiones.webp": "913bae0906 13118",
  "img/figuras/oscuro/fondos-banco.webp": "038ccb68eb 16832",
  "img/figuras/oscuro/fondos-paralelas.webp": "ae3c03e541 13304",
  "img/figuras/oscuro/fondos-suelo.webp": "09083b9c7e 18398",
  "img/figuras/oscuro/gemelos-maquina.webp": "519a043ebd 11644",
  "img/figuras/oscuro/gusano.webp": "c852c00798 8372",
  "img/figuras/oscuro/hip-thrust.webp": "501da18fd1 21798",
  "img/figuras/oscuro/hollow.webp": "e2effbc7d7 12246",
  "img/figuras/oscuro/jalon-pecho.webp": "0ca175172f 12754",
  "img/figuras/oscuro/kettlebell-swing.webp": "e7346a143d 9596",
  "img/figuras/oscuro/mountain-climbers.webp": "579745e42e 10352",
  "img/figuras/oscuro/patada-gluteo.webp": "87d786640d 15260",
  "img/figuras/oscuro/peso-muerto-rumano.webp": "3b0cdb1f85 11410",
  "img/figuras/oscuro/peso-muerto.webp": "2b500d8bf0 17630",
  "img/figuras/oscuro/plancha.webp": "fad89ab800 12130",
  "img/figuras/oscuro/postura-nino.webp": "bdb0d7f105 9994",
  "img/figuras/oscuro/prensa-piernas.webp": "be9fb1037b 25324",
  "img/figuras/oscuro/press-banca-mancuernas.webp": "2423bb0877 16582",
  "img/figuras/oscuro/press-banca.webp": "6b4e1c27ae 16530",
  "img/figuras/oscuro/press-frances.webp": "cc486b8e54 18766",
  "img/figuras/oscuro/press-inclinado-mancuernas.webp": "aca2d5e572 17506",
  "img/figuras/oscuro/press-militar.webp": "32a9ea94b8 11790",
  "img/figuras/oscuro/press-pecho-maquina.webp": "558ee313ff 16766",
  "img/figuras/oscuro/puente-gluteos.webp": "5915e21d38 11104",
  "img/figuras/oscuro/puente-isquios.webp": "b036fb4310 11178",
  "img/figuras/oscuro/puente-una-pierna.webp": "9570730aa2 12550",
  "img/figuras/oscuro/remo-barra.webp": "5fcf25de2e 14322",
  "img/figuras/oscuro/remo-ergometro.webp": "c23e4eacd2 17690",
  "img/figuras/oscuro/remo-invertido.webp": "8d72369153 17134",
  "img/figuras/oscuro/remo-mancuerna.webp": "5d36d63a3e 16152",
  "img/figuras/oscuro/remo-polea.webp": "4ed7a0871d 17984",
  "img/figuras/oscuro/rodillas-altas.webp": "2e401a050a 10968",
  "img/figuras/oscuro/rodillas-pecho.webp": "3ded274945 9096",
  "img/figuras/oscuro/saltar-comba.webp": "a8c7923da5 13222",
  "img/figuras/oscuro/saltos-cajon.webp": "e85f89d157 10288",
  "img/figuras/oscuro/saltos-rodillas-pecho.webp": "604413b989 7708",
  "img/figuras/oscuro/saltos-tijera.webp": "2ddf252195 10658",
  "img/figuras/oscuro/sentadilla-barra.webp": "b28d26f17f 17770",
  "img/figuras/oscuro/sentadilla-bulgara.webp": "ee6793e161 14024",
  "img/figuras/oscuro/sentadilla-goblet.webp": "3793d1aab0 11902",
  "img/figuras/oscuro/sentadilla-pared.webp": "861e76be60 7762",
  "img/figuras/oscuro/sentadilla-salto.webp": "adb1334091 6184",
  "img/figuras/oscuro/sentadilla-sumo.webp": "2c09c0a395 12030",
  "img/figuras/oscuro/sentadilla.webp": "227307de06 13718",
  "img/figuras/oscuro/sprawl.webp": "f0aadfcec7 11384",
  "img/figuras/oscuro/subida-cajon.webp": "2d9f632780 7292",
  "img/figuras/oscuro/superman.webp": "b3d7e8b7f3 12054",
  "img/figuras/oscuro/talones-gluteo.webp": "2c1c05ae97 8740",
  "img/figuras/oscuro/toques-hombro.webp": "a9cd41826e 7428",
  "img/figuras/oscuro/triceps-polea.webp": "ca0ea40408 12456",
  "img/figuras/oscuro/zancada-atras.webp": "8ce9433afc 10342",
  "img/figuras/oscuro/zancada-mancuernas.webp": "c752318cf4 9932",
  "img/figuras/oscuro/zancada-salto.webp": "60bf32e855 13992",
  "img/figuras/oscuro/zancada.webp": "c767c46d3c 10174",
  "index.html": "25f42f18bf 6654",
  "js/anim/motion.js": "ee4ef3a963 8327",
  "js/anim/skeleton.js": "530d6d7259 15705",
  "js/anim/view.js": "e9d09c31ff 8564",
  "js/data/catalog.js": "09989bba6c 1350",
  "js/data/exercises-body.js": "d3a504b82b 16616",
  "js/data/exercises-cardio.js": "f7c78d1002 15049",
  "js/data/exercises-gym.js": "5a9fb75d97 30073",
  "js/data/exercises-more.js": "db1248c390 21585",
  "js/data/exercises-stretch.js": "e23aa5c4bc 12357",
  "js/data/exercises.js": "b167def699 26578",
  "js/data/routines.js": "b56dc04535 11796",
  "js/logic/achievements.js": "5c0ff4f67b 22774",
  "js/logic/adapt.js": "a72c10f16b 11307",
  "js/logic/backup.js": "f3ebe6afc1 3523",
  "js/logic/cardio.js": "f9fd94cbcc 5858",
  "js/logic/compare.js": "42de06b37b 3501",
  "js/logic/custom.js": "d974bea8de 4003",
  "js/logic/demo.js": "df04b3758f 1844",
  "js/logic/favs.js": "626cfc6748 617",
  "js/logic/formats.js": "a81857222c 4848",
  "js/logic/ghost.js": "4a885bc771 1880",
  "js/logic/glossary.js": "3435891c74 8258",
  "js/logic/gym.js": "cac11c22b2 1091",
  "js/logic/homecards.js": "38f826261b 707",
  "js/logic/intake.js": "ef05bbaa84 2041",
  "js/logic/intervals.js": "d31c71bb7d 6371",
  "js/logic/moves.js": "fab6840af4 1743",
  "js/logic/order.js": "91ab000578 2438",
  "js/logic/overview.js": "552446d070 1868",
  "js/logic/pain.js": "a2b421e4a0 4272",
  "js/logic/pause.js": "0cd52fdda7 4778",
  "js/logic/photos.js": "6451311f1f 5007",
  "js/logic/planner.js": "fe2b475a23 29441",
  "js/logic/plateau.js": "e3bbf5ac47 4272",
  "js/logic/plates.js": "186187d0c4 2991",
  "js/logic/profile.js": "bc7a8722f7 3734",
  "js/logic/record.js": "ccd0c0538d 3752",
  "js/logic/repeat.js": "96ffd04166 2099",
  "js/logic/rest.js": "ab00030ba3 5374",
  "js/logic/search.js": "b5e20e8e19 16626",
  "js/logic/share.js": "8ebb92ceaf 4292",
  "js/logic/short.js": "74c025b392 5739",
  "js/logic/special.js": "f10f1df10b 1975",
  "js/logic/stats.js": "cbbfcd3334 6649",
  "js/logic/store.js": "0581de77c8 2124",
  "js/logic/stretch.js": "8a8b9ee5d5 4019",
  "js/logic/swap.js": "8f37459b3e 3491",
  "js/logic/targets.js": "2ce609981b 7209",
  "js/logic/tempo.js": "8d25076bf5 2801",
  "js/logic/tests.js": "20738de14a 2404",
  "js/logic/voice.js": "5036b916d5 2193",
  "js/logic/volume.js": "9b8f94b6a2 4699",
  "js/logic/warmplan.js": "6d90d4fb0b 2146",
  "js/logic/workout.js": "28dc5a6623 7898",
  "js/logic/year.js": "43fe3f0bf7 4296",
  "js/main.js": "123939b47a 9324",
  "js/nav.js": "0187fbb442 1515",
  "js/splash.js": "f3fa0b74dd 2366",
  "js/theme.js": "46742d85ad 2105",
  "js/tresd/agarre.js": "bf2720a673 1081",
  "js/tresd/cardio.js": "c69292b869 25970",
  "js/tresd/cuerpo.bin": "4ffc6c8923 1020064",
  "js/tresd/cuerpo.jpg": "28eb6f02cf 1196074",
  "js/tresd/cuerpo.js": "f9bda0ddb0 14205",
  "js/tresd/ejercicios.js": "67707a08e1 82353",
  "js/tresd/escena.js": "64009c296c 11649",
  "js/tresd/figura.js": "2780f70424 4197",
  "js/tresd/grupos.js": "6f734e79e2 334",
  "js/tresd/mapa.js": "c0d626ce24 5191",
  "js/tresd/material.js": "6ee1d8b9a8 21072",
  "js/tresd/movilidad.js": "9734c927da 21828",
  "js/tresd/musculos.png": "d17861d09c 62899",
  "js/tresd/piel.js": "aa695fc4bc 6287",
  "js/tresd/three.js": "7575bb5224 581992",
  "js/util.js": "2662bba2ad 1320",
  "js/vendor/qrcode.js": "fd8291680a 56562",
  "js/version.js": "7f3e09e59d 6891",
  "js/views/achievements.js": "76777d98db 10993",
  "js/views/backup.js": "17b7c96f47 6314",
  "js/views/bodymap.js": "82417d121e 6790",
  "js/views/builder.js": "b266be5fa2 21753",
  "js/views/card.js": "021001884b 10356",
  "js/views/cardio.js": "27b96c8447 11166",
  "js/views/charts.js": "ab878cf6d8 9203",
  "js/views/compare.js": "a29a2ecf44 9524",
  "js/views/diary.js": "fe0c7359f2 1775",
  "js/views/exercise.js": "3036352f6f 7657",
  "js/views/fav.js": "bc17bf6f29 1116",
  "js/views/fold.js": "83c3fa6257 932",
  "js/views/formats.js": "1fb3345428 19767",
  "js/views/free.js": "ec7295383d 19784",
  "js/views/gloss.js": "9fc5ef2d9b 3092",
  "js/views/goal.js": "076c82158f 26093",
  "js/views/history.js": "1106c90ad6 15591",
  "js/views/home.js": "177a4d6047 19817",
  "js/views/icons.js": "46b3b062e7 4858",
  "js/views/intake.js": "0157ce40a9 5295",
  "js/views/intervals.js": "7c3c6435d3 18172",
  "js/views/library.js": "48ac4d4032 3781",
  "js/views/month.js": "cee3426c0e 11831",
  "js/views/more.js": "186911ad80 1514",
  "js/views/note.js": "5c7ef71740 2491",
  "js/views/pain.js": "cb89d60c0b 4188",
  "js/views/pause.js": "864bf5076f 8016",
  "js/views/photos.js": "18d2962ad1 12276",
  "js/views/planlist.js": "bfb24fa520 5985",
  "js/views/plans.js": "980b98971a 7955",
  "js/views/plates.js": "cff9a5fd9a 3766",
  "js/views/player.js": "a77a0cb2a4 46146",
  "js/views/profile.js": "57c5880c37 16045",
  "js/views/progress.js": "9b303c5ce7 14613",
  "js/views/rest.js": "af0efd60f0 4561",
  "js/views/routines.js": "b18a5c066b 5770",
  "js/views/search.js": "77c3b636e3 6939",
  "js/views/share.js": "51c9fcef44 4774",
  "js/views/stretchcard.js": "d21a58ef7a 966",
  "js/views/targets.js": "de37274497 14301",
  "js/views/tempobar.js": "0089a6d3e7 1191",
  "js/views/tests.js": "57934d0925 8258",
  "js/views/timepick.js": "291fbd0430 1064",
  "js/views/ui.js": "c508eb4ac2 10105",
  "js/views/volume.js": "b64fe6a440 4782",
  "js/views/warmup.js": "3b9e227be5 2717",
  "js/views/week.js": "7a6392ddfa 5449",
  "js/views/year.js": "8c68532165 9214",
  "manifest.webmanifest": "67d081a276 666"
};
const CACHE = 'forja-' + VERSION;
const APARTE = f => f.startsWith('img/figuras/'); // si faltan, la app funciona igual: se completan después

const huella = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 10);
const espera = ms => new Promise(f => setTimeout(f, ms));

const HUELLA = f => FILES[f].split(' ')[0], PESO = f => +FILES[f].split(' ')[1]; // cada archivo: «huella bytes»

// Hace algo con cada archivo de la lista, de seis en seis
const deSeis = (lista, haz) => { const cola = [...lista]; return Promise.all(Array.from({ length: 6 }, async () => { while (cola.length) await haz(cola.shift()); })); };

// Lee la respuesta trozo a trozo, para poder ir diciendo cuánto lleva
async function lee(r, suma) {
  if (!r.body?.getReader) { suma((await r.clone().arrayBuffer()).byteLength); return r; }
  const rd = r.body.getReader(), trozos = [];
  for (let t; !(t = await rd.read()).done;) { trozos.push(t.value); suma(t.value.byteLength); }
  return new Response(new Blob(trozos), { headers: { 'content-type': r.headers.get('content-type') || '' } });
}
async function descarga(cache, f, suma) {
  for (let i = 0; ; i++) {
    let n = 0;
    try {
      const r = await fetch(new Request(f, { cache: i ? 'reload' : 'no-cache' })); if (!r.ok) throw Error(f);
      const c = await lee(r, b => { n += b; suma(b); });
      if (await huella(c) !== HUELLA(f)) throw Error(f);
      return await cache.put(f, c);
    } catch (e) { suma(-n); if (i === 3) throw e; await espera(400 * 2 ** i); }
  }
}
// Mira qué falta: lo que ya estaba bien (de un intento anterior o de otra versión) no se baja otra vez
async function pendientes(cache) {
  const otras = (await caches.keys()).filter(k => k.startsWith('forja-') && k !== CACHE), viejas = await Promise.all(otras.map(k => caches.open(k))), faltan = [];
  await deSeis(Object.keys(FILES), async f => {
    if (await cache.match(f)) return;
    for (const v of viejas) { const r = await v.match(f); if (r && await huella(r) === HUELLA(f)) return cache.put(f, r); }
    faltan.push(f);
  });
  return faltan;
}
// Completa la copia y devuelve cuántos archivos han faltado; lo que sí llega se queda.
// `avisa` recibe los bytes que lleva y los que son, para la pantalla de descarga
async function baja(avisa) {
  const cache = await caches.open(CACHE), lista = await pendientes(cache), total = lista.reduce((s, f) => s + PESO(f), 0), mal = [];
  let hecho = 0, ultima = 0;
  const suma = b => { hecho += b; if (avisa && (Date.now() - ultima > 120 || hecho >= total)) { ultima = Date.now(); avisa({ hecho, total }); } };
  const tanda = l => deSeis(l, f => descarga(cache, f, suma).catch(() => { mal.push(f); }));
  await tanda(lista.filter(f => !APARTE(f)));
  if (avisa && mal.length) throw Error('Descarga incompleta: seguirá la próxima vez');
  await tanda(lista.filter(APARTE));
  return mal.length;
}
let completando = null;
const completa = () => completando ||= baja().finally(() => { completando = null; });
const cuenta = async d => { for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage(d); };

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await baja(cuenta);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('forja-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// La app pregunta al abrirse: así se completa lo que faltara y sabe qué versión tiene
self.addEventListener('message', e => {
  if (e.data === 'estado') e.waitUntil(completa().then(faltan => e.ports[0]?.postMessage({ version: VERSION, faltan })));
});

// Primero la copia guardada (rápido y sin conexión); si falta, la red.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    return req.mode === 'navigate' && await cache.match('index.html') || fetch(req);
  })());
});
