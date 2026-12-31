// Service worker de Forja: guarda toda la app en el dispositivo para que funcione
// sin internet (por ejemplo, en un gimnasio sin cobertura).
// La lista y la versión las rellena tools/offline.py; no las edites a mano.
const VERSION = 'dc5eef3f74';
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
  "img/figuras/claro/balanceo-piernas.webp": "817d642006 6252",
  "img/figuras/claro/bici-estatica.webp": "7273136fa0 14746",
  "img/figuras/claro/bird-dog.webp": "2266c369cb 14332",
  "img/figuras/claro/boxeo-sombra.webp": "2b064071ac 8594",
  "img/figuras/claro/buenos-dias.webp": "c3d13bf7a2 12014",
  "img/figuras/claro/burpees.webp": "c824f61d05 5442",
  "img/figuras/claro/cinta-correr.webp": "2a652b4e2a 16722",
  "img/figuras/claro/circulos-brazos.webp": "3b4538dfc5 10294",
  "img/figuras/claro/cobra.webp": "d576ceba72 10446",
  "img/figuras/claro/contractora.webp": "a6fd47c3d8 15142",
  "img/figuras/claro/crunch.webp": "4a08005362 11374",
  "img/figuras/claro/cuerdas-batalla.webp": "82069c3eaf 16474",
  "img/figuras/claro/curl-biceps.webp": "716d0e38ff 9156",
  "img/figuras/claro/curl-femoral.webp": "307c38e3a5 14960",
  "img/figuras/claro/curl-martillo.webp": "6394d07364 8978",
  "img/figuras/claro/curl-polea.webp": "f23d8f2740 11548",
  "img/figuras/claro/dead-bug.webp": "a4ce7930ac 14794",
  "img/figuras/claro/dominadas.webp": "2a7e1dfffe 10920",
  "img/figuras/claro/elevacion-piernas.webp": "62fd0dbba1 10360",
  "img/figuras/claro/elevacion-talones.webp": "b9885e8d6f 7588",
  "img/figuras/claro/elevaciones-frontales.webp": "c901362b0b 9024",
  "img/figuras/claro/elevaciones-laterales.webp": "cbcb7fc4c3 11204",
  "img/figuras/claro/elevaciones-y.webp": "0bdb1e33ca 10736",
  "img/figuras/claro/estiramiento-cuadriceps.webp": "5b22bd0ee4 10300",
  "img/figuras/claro/estiramiento-dorsal.webp": "58727df244 9176",
  "img/figuras/claro/estiramiento-flexores.webp": "94a8890ed3 11228",
  "img/figuras/claro/estiramiento-gemelos.webp": "4baef69c17 9432",
  "img/figuras/claro/estiramiento-gluteo.webp": "3c417033c3 12528",
  "img/figuras/claro/estiramiento-hombro.webp": "59c2707352 9288",
  "img/figuras/claro/estiramiento-isquios.webp": "bec2273e2a 7342",
  "img/figuras/claro/estiramiento-pecho.webp": "4b0fb182d0 9190",
  "img/figuras/claro/estiramiento-triceps.webp": "31d74814b9 9536",
  "img/figuras/claro/extension-cuadriceps.webp": "b4ba018be2 16050",
  "img/figuras/claro/extension-triceps.webp": "6e1cccd46e 7878",
  "img/figuras/claro/face-pull.webp": "5ad6608877 13780",
  "img/figuras/claro/flexiones-diamante.webp": "f866e1801d 5590",
  "img/figuras/claro/flexiones-pica.webp": "0317c5c6f7 16368",
  "img/figuras/claro/flexiones-rodillas.webp": "11c8e94167 9930",
  "img/figuras/claro/flexiones.webp": "5cb7884e77 12070",
  "img/figuras/claro/fondos-banco.webp": "3d266598ff 16102",
  "img/figuras/claro/fondos-paralelas.webp": "d56927fbd4 12738",
  "img/figuras/claro/fondos-suelo.webp": "bb4c6bde91 17076",
  "img/figuras/claro/gemelos-maquina.webp": "37e7505df0 11036",
  "img/figuras/claro/gusano.webp": "100057c6f2 6912",
  "img/figuras/claro/hip-thrust.webp": "bc6c6ffa0d 21006",
  "img/figuras/claro/hollow.webp": "a9a8a8e184 11614",
  "img/figuras/claro/jalon-pecho.webp": "6c535c1b10 12320",
  "img/figuras/claro/kettlebell-swing.webp": "423e9c1f97 9250",
  "img/figuras/claro/mountain-climbers.webp": "b651d24a5b 8556",
  "img/figuras/claro/patada-gluteo.webp": "1e4f0f7995 14544",
  "img/figuras/claro/peso-muerto-rumano.webp": "3247f4c78f 10736",
  "img/figuras/claro/peso-muerto.webp": "a8f5a6a037 16706",
  "img/figuras/claro/plancha.webp": "39724d61e3 11552",
  "img/figuras/claro/postura-nino.webp": "ae8fa902ee 9758",
  "img/figuras/claro/prensa-piernas.webp": "19796d0f11 24808",
  "img/figuras/claro/press-banca-mancuernas.webp": "3b0a55842e 15610",
  "img/figuras/claro/press-banca.webp": "88de2752ad 15582",
  "img/figuras/claro/press-frances.webp": "32a3802ce6 18044",
  "img/figuras/claro/press-inclinado-mancuernas.webp": "0aea112323 16394",
  "img/figuras/claro/press-militar.webp": "4ff13b4e36 10958",
  "img/figuras/claro/press-pecho-maquina.webp": "f97abdb0ad 16418",
  "img/figuras/claro/puente-gluteos.webp": "eb01d44e8b 10740",
  "img/figuras/claro/puente-isquios.webp": "7b95bb95a5 10730",
  "img/figuras/claro/puente-una-pierna.webp": "af06aaa867 12038",
  "img/figuras/claro/remo-barra.webp": "706e0bec9f 13558",
  "img/figuras/claro/remo-ergometro.webp": "a54b7b26d8 16876",
  "img/figuras/claro/remo-invertido.webp": "2b46052913 16246",
  "img/figuras/claro/remo-mancuerna.webp": "399d0bc6b7 15236",
  "img/figuras/claro/remo-polea.webp": "3ca02421b1 17446",
  "img/figuras/claro/rodillas-altas.webp": "ef915a3eb7 10378",
  "img/figuras/claro/rodillas-pecho.webp": "94e86ba004 8834",
  "img/figuras/claro/saltar-comba.webp": "e312bfbb2d 12626",
  "img/figuras/claro/saltos-cajon.webp": "2c457454d1 10156",
  "img/figuras/claro/saltos-rodillas-pecho.webp": "e6c2fea135 6602",
  "img/figuras/claro/saltos-tijera.webp": "a06fb69b49 10240",
  "img/figuras/claro/sentadilla-barra.webp": "e4aea7ac43 16940",
  "img/figuras/claro/sentadilla-bulgara.webp": "6600e0f805 13434",
  "img/figuras/claro/sentadilla-goblet.webp": "edb787691c 11274",
  "img/figuras/claro/sentadilla-pared.webp": "b45a24a13c 7462",
  "img/figuras/claro/sentadilla-salto.webp": "70d593f754 5306",
  "img/figuras/claro/sentadilla-sumo.webp": "e1c8443e3c 11494",
  "img/figuras/claro/sentadilla.webp": "c7cdd71e2e 12926",
  "img/figuras/claro/sprawl.webp": "e9c850441d 10762",
  "img/figuras/claro/subida-cajon.webp": "427e079b83 6926",
  "img/figuras/claro/superman.webp": "f547886eb0 11548",
  "img/figuras/claro/talones-gluteo.webp": "318cd446dc 8286",
  "img/figuras/claro/toques-hombro.webp": "4d29725c92 6304",
  "img/figuras/claro/triceps-polea.webp": "901ec7c585 12096",
  "img/figuras/claro/zancada-atras.webp": "4505a7e7b0 9642",
  "img/figuras/claro/zancada-mancuernas.webp": "5a874d7d3f 9326",
  "img/figuras/claro/zancada-salto.webp": "5731abb94e 13110",
  "img/figuras/claro/zancada.webp": "396421fe44 9406",
  "img/figuras/oscuro/balanceo-piernas.webp": "0d4e4abb58 6612",
  "img/figuras/oscuro/bici-estatica.webp": "6c367d935d 15354",
  "img/figuras/oscuro/bird-dog.webp": "f4555d455b 14904",
  "img/figuras/oscuro/boxeo-sombra.webp": "d7ca277cda 9190",
  "img/figuras/oscuro/buenos-dias.webp": "18c6947f61 12636",
  "img/figuras/oscuro/burpees.webp": "980a3bf97b 6190",
  "img/figuras/oscuro/cinta-correr.webp": "9e927955bc 17378",
  "img/figuras/oscuro/circulos-brazos.webp": "e94386293b 10958",
  "img/figuras/oscuro/cobra.webp": "d7e2289d5c 11094",
  "img/figuras/oscuro/contractora.webp": "db084477f1 15672",
  "img/figuras/oscuro/crunch.webp": "e19d83aed8 11798",
  "img/figuras/oscuro/cuerdas-batalla.webp": "bbb1a13ea9 17060",
  "img/figuras/oscuro/curl-biceps.webp": "33568adb78 9710",
  "img/figuras/oscuro/curl-femoral.webp": "8396cc019e 15424",
  "img/figuras/oscuro/curl-martillo.webp": "962dcab493 9468",
  "img/figuras/oscuro/curl-polea.webp": "1a5d461f5e 11830",
  "img/figuras/oscuro/dead-bug.webp": "f7f019aed9 15508",
  "img/figuras/oscuro/dominadas.webp": "4bc997beb4 11414",
  "img/figuras/oscuro/elevacion-piernas.webp": "568f034788 10970",
  "img/figuras/oscuro/elevacion-talones.webp": "15c151777c 8142",
  "img/figuras/oscuro/elevaciones-frontales.webp": "4242500508 9674",
  "img/figuras/oscuro/elevaciones-laterales.webp": "a0d92e24bd 11956",
  "img/figuras/oscuro/elevaciones-y.webp": "05f436e484 11450",
  "img/figuras/oscuro/estiramiento-cuadriceps.webp": "f9df42cbe6 10844",
  "img/figuras/oscuro/estiramiento-dorsal.webp": "00472d58cb 9464",
  "img/figuras/oscuro/estiramiento-flexores.webp": "b585d70d93 11646",
  "img/figuras/oscuro/estiramiento-gemelos.webp": "f9fe89f71d 9874",
  "img/figuras/oscuro/estiramiento-gluteo.webp": "c3297e6030 13266",
  "img/figuras/oscuro/estiramiento-hombro.webp": "547c8ea64f 9818",
  "img/figuras/oscuro/estiramiento-isquios.webp": "43080922a7 8632",
  "img/figuras/oscuro/estiramiento-pecho.webp": "78e6de0727 9716",
  "img/figuras/oscuro/estiramiento-triceps.webp": "ef8ed3ae19 10090",
  "img/figuras/oscuro/extension-cuadriceps.webp": "5f99c36cb9 16730",
  "img/figuras/oscuro/extension-triceps.webp": "6dfe5fc1a1 8374",
  "img/figuras/oscuro/face-pull.webp": "0ba78a29bd 14394",
  "img/figuras/oscuro/flexiones-diamante.webp": "a8e9dc74fd 6886",
  "img/figuras/oscuro/flexiones-pica.webp": "60b86010e6 17956",
  "img/figuras/oscuro/flexiones-rodillas.webp": "2a7fab58e2 10430",
  "img/figuras/oscuro/flexiones.webp": "bf6574bdd2 13054",
  "img/figuras/oscuro/fondos-banco.webp": "1b4252f006 16838",
  "img/figuras/oscuro/fondos-paralelas.webp": "5ce056b7fe 13306",
  "img/figuras/oscuro/fondos-suelo.webp": "01c94d2436 18440",
  "img/figuras/oscuro/gemelos-maquina.webp": "4e0e0384ea 11706",
  "img/figuras/oscuro/gusano.webp": "88ed30cfde 8322",
  "img/figuras/oscuro/hip-thrust.webp": "e9cadfe154 21974",
  "img/figuras/oscuro/hollow.webp": "7488bc030d 12238",
  "img/figuras/oscuro/jalon-pecho.webp": "b8e1d853ff 12802",
  "img/figuras/oscuro/kettlebell-swing.webp": "db0ca68e35 9748",
  "img/figuras/oscuro/mountain-climbers.webp": "d0943a5ac7 10264",
  "img/figuras/oscuro/patada-gluteo.webp": "1e7eeea29a 15240",
  "img/figuras/oscuro/peso-muerto-rumano.webp": "2c1e453fc4 11486",
  "img/figuras/oscuro/peso-muerto.webp": "72ba9b228a 17694",
  "img/figuras/oscuro/plancha.webp": "6ce3d22e9a 11976",
  "img/figuras/oscuro/postura-nino.webp": "1e60df4783 9928",
  "img/figuras/oscuro/prensa-piernas.webp": "093da87698 25246",
  "img/figuras/oscuro/press-banca-mancuernas.webp": "51e5eb479a 16568",
  "img/figuras/oscuro/press-banca.webp": "1009981a94 16468",
  "img/figuras/oscuro/press-frances.webp": "4c26eea628 18770",
  "img/figuras/oscuro/press-inclinado-mancuernas.webp": "ce64fd38cb 17456",
  "img/figuras/oscuro/press-militar.webp": "3f46e03259 11730",
  "img/figuras/oscuro/press-pecho-maquina.webp": "71492f773c 16952",
  "img/figuras/oscuro/puente-gluteos.webp": "93a8d4d66b 11046",
  "img/figuras/oscuro/puente-isquios.webp": "d24c145bb1 11190",
  "img/figuras/oscuro/puente-una-pierna.webp": "9ff36d340e 12550",
  "img/figuras/oscuro/remo-barra.webp": "aa7070cd7b 14344",
  "img/figuras/oscuro/remo-ergometro.webp": "511e1f2600 17680",
  "img/figuras/oscuro/remo-invertido.webp": "61337e2fa6 17118",
  "img/figuras/oscuro/remo-mancuerna.webp": "580d1b2769 16134",
  "img/figuras/oscuro/remo-polea.webp": "81cccfcfc9 18008",
  "img/figuras/oscuro/rodillas-altas.webp": "b5727fa573 10996",
  "img/figuras/oscuro/rodillas-pecho.webp": "e9dbaf604f 9200",
  "img/figuras/oscuro/saltar-comba.webp": "7c5ec7a1a1 13216",
  "img/figuras/oscuro/saltos-cajon.webp": "aafcfd0f79 10506",
  "img/figuras/oscuro/saltos-rodillas-pecho.webp": "039970e362 7694",
  "img/figuras/oscuro/saltos-tijera.webp": "3f3d359f0b 10734",
  "img/figuras/oscuro/sentadilla-barra.webp": "f465c47c66 17670",
  "img/figuras/oscuro/sentadilla-bulgara.webp": "133a397b51 14058",
  "img/figuras/oscuro/sentadilla-goblet.webp": "f2b7aaa2d9 12020",
  "img/figuras/oscuro/sentadilla-pared.webp": "0d27d66e59 7796",
  "img/figuras/oscuro/sentadilla-salto.webp": "b047fedfc7 6128",
  "img/figuras/oscuro/sentadilla-sumo.webp": "b0c99892b3 12056",
  "img/figuras/oscuro/sentadilla.webp": "b4fa7c14f3 13668",
  "img/figuras/oscuro/sprawl.webp": "4cac63c0ef 11276",
  "img/figuras/oscuro/subida-cajon.webp": "145ed9195c 7302",
  "img/figuras/oscuro/superman.webp": "80c6007325 12192",
  "img/figuras/oscuro/talones-gluteo.webp": "70b1a51857 8788",
  "img/figuras/oscuro/toques-hombro.webp": "f526c988f3 7422",
  "img/figuras/oscuro/triceps-polea.webp": "ee92848f2e 12492",
  "img/figuras/oscuro/zancada-atras.webp": "8548f9c07e 10308",
  "img/figuras/oscuro/zancada-mancuernas.webp": "9693467c8d 9972",
  "img/figuras/oscuro/zancada-salto.webp": "54ecd4e10d 13902",
  "img/figuras/oscuro/zancada.webp": "91888e8dbe 9988",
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
  "js/tresd/cardio.js": "6a931240e8 25923",
  "js/tresd/cuerpo.bin": "8ef6c41889 821036",
  "js/tresd/cuerpo.jpg": "28eb6f02cf 1196074",
  "js/tresd/cuerpo.js": "e7a4bbf3cb 10439",
  "js/tresd/ejercicios.js": "67707a08e1 82353",
  "js/tresd/escena.js": "04d3dd2862 11532",
  "js/tresd/figura.js": "2780f70424 4197",
  "js/tresd/grupos.js": "6f734e79e2 334",
  "js/tresd/mapa.js": "c0d626ce24 5191",
  "js/tresd/material.js": "6ee1d8b9a8 21072",
  "js/tresd/movilidad.js": "68f9c43e92 21751",
  "js/tresd/musculos.png": "d17861d09c 62899",
  "js/tresd/piel.js": "d9b64e86e8 5249",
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
