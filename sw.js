// Service worker de Forja: guarda toda la app en el dispositivo para que funcione
// sin internet (por ejemplo, en un gimnasio sin cobertura).
// La lista y la versión las rellena tools/offline.py; no las edites a mano.
const VERSION = 'd08b1fa7a7';
const FILES = {
  "./": "c5e9e887fc 6550",
  "css/foco.css": "c4cd3e94d2 45292",
  "css/styles.css": "28acdc5b3b 146234",
  "fonts/fonts.css": "8b3441b1df 247",
  "fonts/hanken-var.woff2": "d13336905b 35724",
  "icons/apple-touch-icon.png": "5c96d69da1 2051",
  "icons/icon-192.png": "df2dfe6537 2194",
  "icons/icon-512.png": "b2cde18251 8240",
  "icons/icon-maskable-512.png": "154dfb84a7 7431",
  "img/figuras/claro/balanceo-piernas.webp": "88043fb3c3 6282",
  "img/figuras/claro/bici-estatica.webp": "964b8ef497 14720",
  "img/figuras/claro/bird-dog.webp": "db08d1833e 14522",
  "img/figuras/claro/boxeo-sombra.webp": "9d61c08e49 8590",
  "img/figuras/claro/buenos-dias.webp": "27d870bbb2 11914",
  "img/figuras/claro/burpees.webp": "cc2080c483 5416",
  "img/figuras/claro/cinta-correr.webp": "365c542946 16660",
  "img/figuras/claro/circulos-brazos.webp": "3f587ad167 10470",
  "img/figuras/claro/cobra.webp": "706937459b 10382",
  "img/figuras/claro/contractora.webp": "0405f1cce6 15160",
  "img/figuras/claro/crunch.webp": "f1f0242cd1 11236",
  "img/figuras/claro/cuerdas-batalla.webp": "84d7c6a6e2 16506",
  "img/figuras/claro/cuerpo.webp": "a23e47f7f7 10674",
  "img/figuras/claro/curl-biceps.webp": "cb82dfa0a3 9166",
  "img/figuras/claro/curl-femoral.webp": "2562dd6515 15030",
  "img/figuras/claro/curl-martillo.webp": "57b9928a6f 8910",
  "img/figuras/claro/curl-polea.webp": "f315c41a42 11534",
  "img/figuras/claro/dead-bug.webp": "bf60d10c48 14648",
  "img/figuras/claro/dominadas.webp": "a8a8b15e96 11012",
  "img/figuras/claro/elevacion-piernas.webp": "2817fe83e2 10386",
  "img/figuras/claro/elevacion-talones.webp": "d672433778 7622",
  "img/figuras/claro/elevaciones-frontales.webp": "e17914540a 8754",
  "img/figuras/claro/elevaciones-laterales.webp": "0cb9f8319c 11146",
  "img/figuras/claro/elevaciones-y.webp": "4a3a66c3ff 10810",
  "img/figuras/claro/estiramiento-cuadriceps.webp": "cb91aea81a 10254",
  "img/figuras/claro/estiramiento-dorsal.webp": "0717bcfeb1 9110",
  "img/figuras/claro/estiramiento-flexores.webp": "0bb258eb12 11220",
  "img/figuras/claro/estiramiento-gemelos.webp": "42d2d6d374 9428",
  "img/figuras/claro/estiramiento-gluteo.webp": "a5fa96a36b 12514",
  "img/figuras/claro/estiramiento-hombro.webp": "0a537f4b62 9350",
  "img/figuras/claro/estiramiento-isquios.webp": "1d6f9ba595 7062",
  "img/figuras/claro/estiramiento-pecho.webp": "6d87f4e55f 9272",
  "img/figuras/claro/estiramiento-triceps.webp": "4e23f14382 9484",
  "img/figuras/claro/extension-cuadriceps.webp": "2e6993db20 16092",
  "img/figuras/claro/extension-triceps.webp": "41e7364081 7888",
  "img/figuras/claro/face-pull.webp": "c2cedc6b39 13784",
  "img/figuras/claro/flexiones-diamante.webp": "a71a690a3d 5650",
  "img/figuras/claro/flexiones-pica.webp": "2c15fd3995 16346",
  "img/figuras/claro/flexiones-rodillas.webp": "34194afb5a 9908",
  "img/figuras/claro/flexiones.webp": "d6ffa82100 12116",
  "img/figuras/claro/fondos-banco.webp": "d98269a6be 16042",
  "img/figuras/claro/fondos-paralelas.webp": "db339558b0 12704",
  "img/figuras/claro/fondos-suelo.webp": "87b286a40a 17026",
  "img/figuras/claro/gemelos-maquina.webp": "f84ce1df9a 11030",
  "img/figuras/claro/gusano.webp": "add7669365 6856",
  "img/figuras/claro/hip-thrust.webp": "d67771c64f 20964",
  "img/figuras/claro/hollow.webp": "26ba514563 11652",
  "img/figuras/claro/jalon-pecho.webp": "38ed2b320c 12330",
  "img/figuras/claro/kettlebell-swing.webp": "1e2740f4f3 9062",
  "img/figuras/claro/mountain-climbers.webp": "58a14c4ddd 8500",
  "img/figuras/claro/patada-gluteo.webp": "3f140d5d03 14562",
  "img/figuras/claro/peso-muerto-rumano.webp": "c23f2243c0 10688",
  "img/figuras/claro/peso-muerto.webp": "c3d93de789 16600",
  "img/figuras/claro/plancha.webp": "c9b0927246 11614",
  "img/figuras/claro/postura-nino.webp": "b7e0bc4c8f 9768",
  "img/figuras/claro/prensa-piernas.webp": "71bcf7a5b9 24832",
  "img/figuras/claro/press-banca-mancuernas.webp": "9ce7b2d2a3 15598",
  "img/figuras/claro/press-banca.webp": "4aa997d134 15696",
  "img/figuras/claro/press-frances.webp": "586dddd220 17984",
  "img/figuras/claro/press-inclinado-mancuernas.webp": "771829af6b 16360",
  "img/figuras/claro/press-militar.webp": "ade7cc3422 11066",
  "img/figuras/claro/press-pecho-maquina.webp": "747f48d51c 16436",
  "img/figuras/claro/puente-gluteos.webp": "c488f03052 10702",
  "img/figuras/claro/puente-isquios.webp": "2da7784c59 10738",
  "img/figuras/claro/puente-una-pierna.webp": "11a432fd90 12018",
  "img/figuras/claro/remo-barra.webp": "d1200d75eb 13594",
  "img/figuras/claro/remo-ergometro.webp": "61ae33909b 16942",
  "img/figuras/claro/remo-invertido.webp": "b91b64a5d0 16330",
  "img/figuras/claro/remo-mancuerna.webp": "1aff13f097 15212",
  "img/figuras/claro/remo-polea.webp": "7d0e065fb3 17358",
  "img/figuras/claro/rodillas-altas.webp": "7a22af7ebe 10300",
  "img/figuras/claro/rodillas-pecho.webp": "51c4b2b313 8854",
  "img/figuras/claro/saltar-comba.webp": "2b5244e13b 12636",
  "img/figuras/claro/saltos-cajon.webp": "180ec55eb1 9834",
  "img/figuras/claro/saltos-rodillas-pecho.webp": "a35b4ac0c9 6584",
  "img/figuras/claro/saltos-tijera.webp": "193b398f0e 10178",
  "img/figuras/claro/sentadilla-barra.webp": "450a44cafd 16872",
  "img/figuras/claro/sentadilla-bulgara.webp": "b16152ac95 13330",
  "img/figuras/claro/sentadilla-goblet.webp": "662726b3d4 11194",
  "img/figuras/claro/sentadilla-pared.webp": "1837dc8e71 7468",
  "img/figuras/claro/sentadilla-salto.webp": "03a038e18c 5360",
  "img/figuras/claro/sentadilla-sumo.webp": "63c8d75b0e 11492",
  "img/figuras/claro/sentadilla.webp": "17e1174ee3 12916",
  "img/figuras/claro/sprawl.webp": "843bb3c896 10928",
  "img/figuras/claro/subida-cajon.webp": "27ac099d87 6912",
  "img/figuras/claro/superman.webp": "d58ecd29d7 11426",
  "img/figuras/claro/talones-gluteo.webp": "72378185f6 8244",
  "img/figuras/claro/toques-hombro.webp": "2188934ccf 6270",
  "img/figuras/claro/triceps-polea.webp": "4380002fac 12086",
  "img/figuras/claro/zancada-atras.webp": "5b5d270f86 9610",
  "img/figuras/claro/zancada-mancuernas.webp": "40c35b2e7b 9276",
  "img/figuras/claro/zancada-salto.webp": "adb54ae458 13104",
  "img/figuras/claro/zancada.webp": "2e5fd06c17 9514",
  "img/figuras/oscuro/balanceo-piernas.webp": "d386f743cb 6614",
  "img/figuras/oscuro/bici-estatica.webp": "3106b15351 15338",
  "img/figuras/oscuro/bird-dog.webp": "57058b9dbd 15154",
  "img/figuras/oscuro/boxeo-sombra.webp": "15e4e52ad6 9128",
  "img/figuras/oscuro/buenos-dias.webp": "a6940e288a 12602",
  "img/figuras/oscuro/burpees.webp": "5a1f4066fd 6276",
  "img/figuras/oscuro/cinta-correr.webp": "d697b42351 17428",
  "img/figuras/oscuro/circulos-brazos.webp": "432a92625d 11088",
  "img/figuras/oscuro/cobra.webp": "914ebad757 10972",
  "img/figuras/oscuro/contractora.webp": "fa1e179301 15718",
  "img/figuras/oscuro/crunch.webp": "1eee9169ba 11756",
  "img/figuras/oscuro/cuerdas-batalla.webp": "a269e5ed50 16984",
  "img/figuras/oscuro/cuerpo.webp": "6b9f17213a 11418",
  "img/figuras/oscuro/curl-biceps.webp": "9ff26b345e 9644",
  "img/figuras/oscuro/curl-femoral.webp": "c1eec68976 15488",
  "img/figuras/oscuro/curl-martillo.webp": "41da2b31e4 9514",
  "img/figuras/oscuro/curl-polea.webp": "77e7f0c791 11830",
  "img/figuras/oscuro/dead-bug.webp": "2b2492a607 15472",
  "img/figuras/oscuro/dominadas.webp": "2b77313fda 11496",
  "img/figuras/oscuro/elevacion-piernas.webp": "f71eb55098 10976",
  "img/figuras/oscuro/elevacion-talones.webp": "6ff2b38a2c 8106",
  "img/figuras/oscuro/elevaciones-frontales.webp": "c9f5d2a58f 9358",
  "img/figuras/oscuro/elevaciones-laterales.webp": "c4996bf3fc 11924",
  "img/figuras/oscuro/elevaciones-y.webp": "2b55a3a411 11508",
  "img/figuras/oscuro/estiramiento-cuadriceps.webp": "39b90c0d45 10774",
  "img/figuras/oscuro/estiramiento-dorsal.webp": "c25a90e35f 9508",
  "img/figuras/oscuro/estiramiento-flexores.webp": "d3d7902ce4 11708",
  "img/figuras/oscuro/estiramiento-gemelos.webp": "29ce341d24 9848",
  "img/figuras/oscuro/estiramiento-gluteo.webp": "4e71e94caa 13244",
  "img/figuras/oscuro/estiramiento-hombro.webp": "5ea2de15ee 9824",
  "img/figuras/oscuro/estiramiento-isquios.webp": "a811f7baa9 8374",
  "img/figuras/oscuro/estiramiento-pecho.webp": "d7e799e091 9740",
  "img/figuras/oscuro/estiramiento-triceps.webp": "9672df451b 10102",
  "img/figuras/oscuro/extension-cuadriceps.webp": "15a9ba6aef 16660",
  "img/figuras/oscuro/extension-triceps.webp": "9d0b24ac88 8400",
  "img/figuras/oscuro/face-pull.webp": "cba5673332 14332",
  "img/figuras/oscuro/flexiones-diamante.webp": "2aef91a720 6752",
  "img/figuras/oscuro/flexiones-pica.webp": "8ed70fa5a3 18030",
  "img/figuras/oscuro/flexiones-rodillas.webp": "0896b09ccb 10382",
  "img/figuras/oscuro/flexiones.webp": "9c745380ce 13066",
  "img/figuras/oscuro/fondos-banco.webp": "d9cb9d4cde 16926",
  "img/figuras/oscuro/fondos-paralelas.webp": "487cd5c337 13336",
  "img/figuras/oscuro/fondos-suelo.webp": "353d6a40ab 18320",
  "img/figuras/oscuro/gemelos-maquina.webp": "cf561b1536 11676",
  "img/figuras/oscuro/gusano.webp": "3c8aaecc38 8350",
  "img/figuras/oscuro/hip-thrust.webp": "7de44b3cb9 21812",
  "img/figuras/oscuro/hollow.webp": "34d9423a69 12276",
  "img/figuras/oscuro/jalon-pecho.webp": "6c3f805050 12780",
  "img/figuras/oscuro/kettlebell-swing.webp": "6d7b357b7f 9602",
  "img/figuras/oscuro/mountain-climbers.webp": "14c8726a1a 10346",
  "img/figuras/oscuro/patada-gluteo.webp": "bf995beccb 15266",
  "img/figuras/oscuro/peso-muerto-rumano.webp": "592b98206e 11430",
  "img/figuras/oscuro/peso-muerto.webp": "838bb34efc 17612",
  "img/figuras/oscuro/plancha.webp": "e914419df3 12128",
  "img/figuras/oscuro/postura-nino.webp": "77c90d28d0 10022",
  "img/figuras/oscuro/prensa-piernas.webp": "d3608b5491 25274",
  "img/figuras/oscuro/press-banca-mancuernas.webp": "49253b4d4f 16616",
  "img/figuras/oscuro/press-banca.webp": "75b12169bf 16498",
  "img/figuras/oscuro/press-frances.webp": "e39f023d50 18764",
  "img/figuras/oscuro/press-inclinado-mancuernas.webp": "3712fce339 17482",
  "img/figuras/oscuro/press-militar.webp": "2885413c58 11790",
  "img/figuras/oscuro/press-pecho-maquina.webp": "e3ad6739d3 16760",
  "img/figuras/oscuro/puente-gluteos.webp": "61d8489e9c 11118",
  "img/figuras/oscuro/puente-isquios.webp": "df3de6e22b 11184",
  "img/figuras/oscuro/puente-una-pierna.webp": "82e14ccc38 12534",
  "img/figuras/oscuro/remo-barra.webp": "2e5f487bad 14376",
  "img/figuras/oscuro/remo-ergometro.webp": "386a68b380 17758",
  "img/figuras/oscuro/remo-invertido.webp": "779b5c0804 17118",
  "img/figuras/oscuro/remo-mancuerna.webp": "dabe9ddfb5 16196",
  "img/figuras/oscuro/remo-polea.webp": "4ed7a0871d 17984",
  "img/figuras/oscuro/rodillas-altas.webp": "8be24b0fde 10988",
  "img/figuras/oscuro/rodillas-pecho.webp": "8e2e96c0d2 9132",
  "img/figuras/oscuro/saltar-comba.webp": "791d8ff3d0 13244",
  "img/figuras/oscuro/saltos-cajon.webp": "9e3a8db5e1 10332",
  "img/figuras/oscuro/saltos-rodillas-pecho.webp": "186f5589d6 7690",
  "img/figuras/oscuro/saltos-tijera.webp": "5d2358dc62 10652",
  "img/figuras/oscuro/sentadilla-barra.webp": "f22dbd6116 17764",
  "img/figuras/oscuro/sentadilla-bulgara.webp": "ee6793e161 14024",
  "img/figuras/oscuro/sentadilla-goblet.webp": "3793d1aab0 11902",
  "img/figuras/oscuro/sentadilla-pared.webp": "861e76be60 7762",
  "img/figuras/oscuro/sentadilla-salto.webp": "adb1334091 6184",
  "img/figuras/oscuro/sentadilla-sumo.webp": "682cade436 12030",
  "img/figuras/oscuro/sentadilla.webp": "e8bbd9bd37 13716",
  "img/figuras/oscuro/sprawl.webp": "e79038f8a9 11386",
  "img/figuras/oscuro/subida-cajon.webp": "2d9f632780 7292",
  "img/figuras/oscuro/superman.webp": "482ad93142 12044",
  "img/figuras/oscuro/talones-gluteo.webp": "79ca981054 8726",
  "img/figuras/oscuro/toques-hombro.webp": "2e93adaeed 7458",
  "img/figuras/oscuro/triceps-polea.webp": "ca0ea40408 12456",
  "img/figuras/oscuro/zancada-atras.webp": "8ce9433afc 10342",
  "img/figuras/oscuro/zancada-mancuernas.webp": "c752318cf4 9932",
  "img/figuras/oscuro/zancada-salto.webp": "1b7deb7d35 14064",
  "img/figuras/oscuro/zancada.webp": "c767c46d3c 10174",
  "index.html": "c5e9e887fc 6550",
  "js/anim/motion.js": "ee4ef3a963 8327",
  "js/anim/skeleton.js": "530d6d7259 15705",
  "js/anim/view.js": "9c48cf306c 8908",
  "js/data/catalog.js": "09989bba6c 1350",
  "js/data/exercises-body.js": "d3a504b82b 16616",
  "js/data/exercises-cardio.js": "f7c78d1002 15049",
  "js/data/exercises-gym.js": "5a9fb75d97 30073",
  "js/data/exercises-more.js": "db1248c390 21585",
  "js/data/exercises-stretch.js": "e23aa5c4bc 12357",
  "js/data/exercises.js": "b167def699 26578",
  "js/data/faults.js": "b07529fdb0 4897",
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
  "js/splash.js": "c53050138f 4916",
  "js/theme.js": "46742d85ad 2105",
  "js/tresd/agarre.js": "bf2720a673 1081",
  "js/tresd/cardio.js": "c69292b869 25970",
  "js/tresd/cuerpo.bin": "815c3c7957 1085896",
  "js/tresd/cuerpo.jpg": "28eb6f02cf 1196074",
  "js/tresd/cuerpo.js": "8e22257731 14617",
  "js/tresd/ejercicios.js": "67707a08e1 82353",
  "js/tresd/errores.js": "81852dda75 16661",
  "js/tresd/escena.js": "2fb4cf014a 15148",
  "js/tresd/figura.js": "40cd791792 6060",
  "js/tresd/grupos.js": "6f734e79e2 334",
  "js/tresd/mapa.js": "d7c517ddaa 6082",
  "js/tresd/material.js": "6ee1d8b9a8 21072",
  "js/tresd/movilidad.js": "9734c927da 21828",
  "js/tresd/musculos.png": "d17861d09c 62899",
  "js/tresd/nombres.js": "b71bde5dd0 5412",
  "js/tresd/piel.js": "39fbce8176 7362",
  "js/tresd/three.js": "7575bb5224 581992",
  "js/util.js": "2662bba2ad 1320",
  "js/vendor/qrcode.js": "fd8291680a 56562",
  "js/version.js": "7f3e09e59d 6891",
  "js/views/achievements.js": "76777d98db 10993",
  "js/views/backup.js": "17b7c96f47 6314",
  "js/views/bodymap.js": "ddf9140847 8230",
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
  "js/views/musculo.js": "0caec48963 3573",
  "js/views/note.js": "5c7ef71740 2491",
  "js/views/pain.js": "cb89d60c0b 4188",
  "js/views/pause.js": "864bf5076f 8016",
  "js/views/photos.js": "18d2962ad1 12276",
  "js/views/planlist.js": "bfb24fa520 5985",
  "js/views/plans.js": "980b98971a 7955",
  "js/views/plates.js": "cff9a5fd9a 3766",
  "js/views/player.js": "a77a0cb2a4 46146",
  "js/views/profile.js": "57c5880c37 16045",
  "js/views/progress.js": "edc5dda88c 14652",
  "js/views/rest.js": "af0efd60f0 4561",
  "js/views/routines.js": "b18a5c066b 5770",
  "js/views/search.js": "77c3b636e3 6939",
  "js/views/share.js": "51c9fcef44 4774",
  "js/views/stretchcard.js": "d21a58ef7a 966",
  "js/views/targets.js": "de37274497 14301",
  "js/views/tempobar.js": "0089a6d3e7 1191",
  "js/views/tests.js": "57934d0925 8258",
  "js/views/timepick.js": "291fbd0430 1064",
  "js/views/ui.js": "cdd5ad7f28 12416",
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
