# Kovat · App de entrenamiento con animaciones 2D

> Antes se llamaba Forja. Los nombres internos (`forja.v1`, `forja.cuenta`, `forja-fotos`…, el repositorio y su dirección web) siguen igual a propósito: cambiarlos haría perder los datos guardados en los móviles.

Web app sin compilación (HTML + módulos JS). Para probarla en local:

    python3 -m http.server 8000   # y abre http://localhost:8000

## Estructura
- `js/main.js`: enrutado por `#ruta` y navegación en cinco pestañas (Hoy, Biblioteca, Entrenar, Progreso y Yo). En el móvil van en una barra fija abajo y en pantallas anchas en la cabecera. Biblioteca y Progreso muestran sus apartados como fichas arriba (`#subnav`); lo menos diario de Progreso está en «Más» (`js/views/more.js`, #mas) y Yo es una lista.
- `js/views/fold.js`: apartados plegados (`fold`) y filas que llevan a otra pantalla (`linkRow`). Hoy, Entrenar, Progreso y Yo enseñan lo diario y pliegan el resto; al llegar con el buscador o con un enlace (`#perfil=medidas`, `=copia`, `=hoy`, `#progreso=estanc`) se abre el apartado. Lo que está a medias, un fallo al guardar o una molestia activa no se pliegan nunca.
- `js/logic/homecards.js`: qué tarjetas de Hoy se quedan siempre abiertas (`store.home`), elegidas en Yo › Qué ves en Hoy.
- `js/anim/skeleton.js`: motor de animación. Esqueleto 2D en vista lateral, poses por ángulos, IK de dos segmentos, anclajes (pie o mano fijos), interpolación y dibujo en canvas.
- `js/anim/view.js`: `AnimationView`, un único bucle de animación para todos los canvas, con contador de repeticiones y etiquetas de fase. `roomFor` mide los textos que van encima del dibujo para que la figura no quede debajo.
- `js/tresd/`: figura 3D. `ejercicios.js` (fuerza y core), `movilidad.js` (estiramientos y movilidad) y `cardio.js` tienen las posturas. `mapa.js` dice qué ejercicios la tienen y cómo se reparte su recorrido entre las fases de la animación; `figura.js` la carga la primera vez que hace falta y se la presta a la vista que esté encima; `escena.js` la dibuja (solo cuando algo cambia). Los demás archivos salen de la rama `prueba-3d` (`3d/pagina`): si cambian allí, se copian aquí. Licencia y créditos en `LICENCIA.md`.
- `img/figuras/`: imágenes fijas de la figura: en claro y oscuro, para las listas y la imagen de compartir. Se rehacen con `tools/figuras.js` y `tools/figuras.py`.
- Vistas de la figura: `AnimationView` con `live` usa el 3D en movimiento y con `touch` deja girarlo; sin `live`, la imagen fija. Si no hay 3D (móvil sin WebGL o figura «Sencilla» en Yo), dibuja el muñeco 2D.
- `js/anim/motion.js`: movimiento de la interfaz (cambio de pantalla, ventanas, apartados, serie hecha, récord, resumen, gráficas, nivel). La pantalla ya está en su estado final y la animación solo cuenta cómo ha llegado; con «Reducir movimiento» no se anima nada. Lo último enseñado (experiencia, día completado) se guarda en `forja.visto`.
- `js/data/catalog.js`: tipos de ejercicio, músculos, material y niveles.
- `js/data/exercises.js`, `js/data/exercises-more.js`, `js/data/exercises-body.js` (peso corporal), `js/data/exercises-stretch.js` (estiramientos) `js/data/exercises-gym.js` (poleas, máquinas, más pesos libres y tren inferior sin máquinas) y `js/data/exercises-cardio.js` (comba, saltos, boxeo de sombra, cuerdas de batalla, remo, bici estática y cinta) y `js/data/exercises-home.js` (en casa, con mochila, garrafas, silla, mesa, gomas y demás): 116 ejercicios con su ficha técnica y sus fotogramas clave. Las poleas, las máquinas y los bancos inclinados se dibujan con los accesorios `cable` y `line` del motor de animación; el remo, la bici y la cinta con `rower`, `bike` y `treadmill`, y la comba y las cuerdas con el material `jumprope` y `ropes`.
- `js/data/routines.js`: circuitos, sesiones diarias, planes semanales y programas mensuales con progresión.
- `js/logic/workout.js`: pasa una sesión a pasos de trabajo y descanso, estima la duración y dice qué toca cada día.
- `js/logic/planner.js`: planificador por objetivos. Con uno o dos objetivos combinados (el más orientado a fuerza marca la estructura y el otro la ajusta), plazo, nivel, días y material genera cada sesión (eligiendo ejercicios por patrón de movimiento), los días de descanso, las fases de 4 semanas (carga, progresión, descarga) y avisos de ritmo realista. Se adapta a la edad, el sexo, la altura y el peso (bajo impacto con 60+ años o IMC ≥ 30, descansos más largos desde los 50, sin cargas máximas en menores de 16, peso objetivo sano para la altura) y estima calorías y proteína diarias (Mifflin-St Jeor). El plan no se guarda: se regenera igual a partir de los parámetros.
- `js/logic/adapt.js`: plan que se adapta. Sugiere el peso de cada ejercicio según las repeticiones completadas la última vez (sube si las completas todas, baja un 10 % tras dos sesiones cortas), ajusta las series según cómo valoras las sesiones (fácil, bien, muy duro), recoloca en un día libre la sesión perdida de la semana y propone cambios que aplicas con un botón: calorías según la tendencia del peso, menos días si no llegas al cumplimiento y cambio de nivel. Los cambios de días o nivel se aplican desde el lunes siguiente sin alterar las semanas pasadas.
- `js/logic/backup.js` y `js/views/backup.js`: copia de seguridad de todos los datos (archivo JSON, menú de compartir del móvil o texto) y restauración con vista previa. Está en Mi perfil; Inicio avisa si hace más de 30 días de la última.
- `js/logic/swap.js`: cambiar un ejercicio por otro equivalente (mismo patrón de movimiento o mismos músculos, con material parecido primero). Solo para hoy desde el reproductor, o siempre: los cambios guardados se aplican a todas las sesiones y se deshacen en Mi perfil.
- `js/views/free.js`: entreno libre (ruta «libre»): eliges ejercicio, apuntas repeticiones y kilos (o segundos) de cada serie y al guardarla empieza el descanso. Se guarda al momento y al terminar pasa al historial. La sesión guiada en curso también se guarda en el móvil a cada paso y se retoma si la app se cierra.
- `js/logic/achievements.js` y `js/views/achievements.js`: logros (#logros). 42 logros en siete categorías (constancia, fuerza, volumen, objetivo, exploración, cuerpo y secretos), casi todos con grados de bronce, plata y oro. Se calculan desde el historial, así que cuentan los entrenamientos anteriores, y una vez conseguidos no se pierden (`store.ach`). Nivel y experiencia, reto del mes que cambia cada mes y se ajusta a tus días de entreno, y celebración al terminar un entreno.
- `js/views/month.js`: resumen del mes (#resumen): días entrenados en calendario, horas, series y kilos comparados con el mes anterior (el mes en curso, hasta el mismo día), reto, récords, logros, músculos, ejercicios más hechos, cambios en las medidas y cumplimiento del plan. Navegación por meses y botón para compartirlo como texto.
- `js/logic/photos.js` y `js/views/photos.js`: fotos de progreso (#fotos). Se comprimen (1400 px, JPEG) y se guardan en IndexedDB, solo en el dispositivo; la lista con fecha y postura va en `store.photos`. Comparación lado a lado o deslizando, con el peso de cada fecha, galería con visor y opción de incluirlas en la copia de seguridad.
- `js/logic/plates.js` y `js/views/plates.js`: calculadora de discos (#discos). Discos por lado según la barra y los discos de tu gimnasio (`store.plates`); se muestra también al entrenar con barra y en las series de aproximación.
- Biseries: en el creador, un ejercicio con `pair: true` se une al anterior; `buildSteps` los alterna sin descanso entre ellos (biserie, triserie o serie gigante) y descansa tras el último.
- `js/views/note.js`: notas por ejercicio (`store.notes`), editables desde la ficha del ejercicio, el entreno guiado y el entreno libre.
- `js/logic/voice.js`: modo manos libres. Empieza siempre sin voz (no se guarda; cada entreno guiado nuevo arranca con «Voz: no»). Con «Voz: sí» dice el ejercicio, la serie, las reps y el peso, cuenta las reps, avisa a los 10 s y cuenta 3-2-1 en descansos e intervalos; también en el temporizador de descanso y el entreno libre.
- `js/views/bodymap.js`: mapa del cuerpo en Progreso. Silueta de frente y de espaldas coloreada por series a la semana (esta semana o media de 4) o por días desde el último entreno (recuperación), con leyenda, detalle al tocar y tabla.
- `js/logic/plateau.js`: detector de estancamiento (3+ sesiones sin superar la mejor marca en 2+ semanas; no cuenta calentamientos, estiramientos, cardio ni los ejercicios hechos siempre con los segundos que marca la sesión). Aviso en Inicio, Progreso y el entreno; opciones: bajar un 10 % (el peso propuesto baja hasta la siguiente sesión), cambiar el rango de reps, semana de descarga o ahora no (`store.plateau`).
- `js/logic/repeat.js`: repetir un entreno anterior desde Inicio o Entrenar. Las sesiones y circuitos que siguen existiendo se repiten tal cual; si no, se monta una sesión con los mismos ejercicios y series, y el peso lo propone el historial.
- `js/logic/intake.js` y `js/views/intake.js`: proteína y agua del día en Inicio (`store.intake`, 90 días). Objetivo de proteína del plan o 1,6 g/kg; agua 35 ml/kg (+500 ml si entrenas). Botones rápidos, deshacer y últimos 7 días.
- `js/data/exercises-stretch.js` y `js/logic/stretch.js`: estiramientos según lo entrenado. Un estiramiento por grupo muscular; la vuelta a la calma de las sesiones se elige según sus ejercicios, y al acabar un entreno (guiado sin vuelta a la calma o libre) se ofrece una a medida. También desde Entrenar.
- `js/logic/warmplan.js`: calentamiento a medida. Cambia el calentamiento fijo de las sesiones (bloque `warm`) por uno según sus músculos: subir pulsaciones, movilidad de hombros o cadera (círculos de brazos, balanceo de piernas, gusano) y una serie fácil del movimiento principal.
- `js/logic/share.js` y `js/views/share.js`: compartir rutinas propias (sesiones y circuitos) desde Crear, con enlace y código QR. La rutina va dentro del enlace (`#importar=…`, comprimida con deflate) y quien lo abre la ve y la guarda en sus rutinas. El QR lo genera `js/vendor/qrcode.js` (qrcode-generator 1.4.4, de Kazuhiko Arase, con licencia MIT).
- `js/logic/gym.js`: modo gimnasio. Durante el entreno guiado: tema oscuro, botones y números grandes, sin barras de navegación y pantalla siempre encendida (Wake Lock). Se elige en Entrenar o desde el propio entreno.
- `js/logic/pain.js` y `js/views/pain.js`: molestias (#molestias, en Yo). Marcas hombro, codo y muñeca, zona lumbar, cadera, rodilla o tobillo, y las sesiones cambian solas los ejercicios que cargan esa zona por alternativas con el mismo material; si no hay ninguna, el ejercicio se quita. Aviso en Inicio, en el entreno libre y en la ficha.
- `js/logic/ghost.js`: «tu yo de hace un mes». En cada serie, guiada o libre, lo que hiciste en ese ejercicio hace unas 4 semanas, marcado cuando lo superas.
- `js/logic/cardio.js` y `js/views/cardio.js` (#cardio): cardio con distancia (correr, caminar, bici, remo, elíptica, nadar). Se guarda en el historial con `cardio: { kind, secs, km }`; ritmo o velocidad, récords, km por semana, gráfica de ritmo y cronómetro.
- `js/views/warmup.js`: series de aproximación calculadas para el peso de trabajo (barra vacía, 50 %, 70 %, 85 %; con mancuernas o kettlebell, 50 % y 75 %).
- `js/logic/rest.js` y `js/views/rest.js`: temporizador de descanso para entrenar por libre (ruta «descanso»): tiempos rápidos, ±15 s, contador de series, pitidos en los últimos 3 s, vibración donde se pueda y pantalla encendida mientras cuenta. Sigue contando en las demás pantallas, con una barra arriba.
- `js/logic/short.js` y `js/views/timepick.js`: «¿Cuánto tiempo tienes?» en Inicio y Entrenar. Recorta la sesión de hoy a 15, 20, 30, 45 o 60 min quitando primero lo menos importante; solo vale para hoy y no se guarda.
- `js/logic/tempo.js` y `js/views/tempobar.js`: ritmo de cada repetición (3-1-1, 4-2-1, 2-0-1). La animación va a esa velocidad y una barra marca frenar, aguantar y hacer fuerza. Se elige en la ficha o en el entreno (`store.tempo`).
- `js/logic/formats.js` y `js/views/formats.js` (#formatos): EMOM, AMRAP y Tabata con récord en cada uno, y los que crees tú (`store.myFormats`). El resultado va en el historial como `fmt: { id, kind, score, per }`; el que está a medias se guarda en `forja.formato`.
- `js/logic/intervals.js` y `js/views/intervals.js` (#intervalos): cardio por intervalos, por tiempo o por distancia, guiado con pitidos. Va en el historial como cardio con `cardio.int: { key, label, n, laps, m }`; los propios, en `store.myIntervals`; el que está a medias, en `forja.intervalos`.
- `js/logic/pause.js` y `js/views/pause.js` (#pausa): pausas por vacaciones o enfermedad (`store.pauses`). El programa se corre por semanas enteras, la racha no se rompe y la vuelta es más suave.
- `js/logic/kit.js`, `js/logic/casa.js`, `js/views/casa.js` (#casa) y `js/views/place.js`: entrenar en casa. «Mi material» (qué tienes y cuánto pesa), «Hoy en casa» (cambia solo la sesión de hoy por lo que puedes hacer, sin tocar el plan ni los pesos del gimnasio), niveles de cada movimiento con subida automática, avisos de seguridad y entrenos rápidos de 10, 20 y 30 minutos con opción sin saltos. Las figuras 3D están en `js/tresd/casa.js` y los objetos en `js/tresd/objetos.js`.
- `js/logic/record.js`: lo que falta en cada serie para batir el récord. `js/logic/order.js`: cambiar el orden de los ejercicios durante el entreno.
- `js/views/diary.js`: nota de cada entreno (`note` en el historial). `js/logic/compare.js` y `js/views/compare.js` (#comparar): dos entrenos serie a serie.
- `js/logic/overview.js` y `js/views/planlist.js`: todos los ejercicios del entreno guiado, antes de empezar y en cualquier momento con «Ver ejercicios», con lo hecho, lo que toca y lo que falta (`W.marks` guarda las series apuntadas).
- `js/logic/glossary.js` y `js/views/gloss.js` (#glosario): palabras explicadas; `gl('rpe', 'RPE')` pinta una palabra que se puede tocar.
- `js/logic/moves.js` y `js/views/week.js` (#semana): cambiar sesiones de día dentro de la semana, intercambiándolas (`store.moves`, ligado al plan activo). Avisa si dos días seguidos cargan los mismos músculos.
- `js/logic/favs.js` y `js/views/fav.js`: favoritos de ejercicios, sesiones y circuitos (`store.favs`), que salen los primeros.
- `js/logic/search.js` y `js/views/search.js` (#buscar): buscador general, con la lupa de la cabecera. Ejercicios (también por músculo, material, nombre de gimnasio o tus notas), sesiones y planes, entrenos hechos (por nombre, ejercicio o fecha) y apartados y ajustes de la app. No distingue tildes y, si nada coincide, prueba con palabras parecidas. Guarda las últimas búsquedas (`store.searches`). Al añadir una pantalla nueva, hay que ponerla en `SECTIONS`.
- `js/views/exercise.js` (#ejercicio=id): página de cada ejercicio con evolución, mejores series, próxima marca a batir e historial.
- `js/logic/tests.js` y `js/views/tests.js` (#tests): flexiones, plancha y sentadillas en un minuto cada 4 semanas (`store.tests`), con gráfica y aviso en Inicio cuando toca repetir.
- `js/views/history.js` (#historial): todos los entrenos por meses, sin límite; al tocar uno se corrige (series, pesos, fecha, duración), se borra (con «Deshacer») o se crea su imagen. También añade entrenos pasados (`#historial=nuevo`). Usa `store.editHistory`.
- `js/logic/targets.js` y `js/views/targets.js` (#metas): metas por ejercicio (`store.targets`) con camino en línea recta, trabajo y marca de cada semana, ritmo razonable según tu nivel y aviso en Inicio si vas por detrás. Se dan por conseguidas solo al hacer esa serie de verdad.
- `js/logic/special.js`: series especiales en la última serie (`tech` en el ejercicio: `drop`, `fail` o `pause`). Los trozos extra se apuntan con `mini: true` y sin `target`, así no cuentan como series ni cambian el peso propuesto.
- `js/logic/volume.js` y `js/views/volume.js` (#series): series por músculo de lunes a domingo, lo que queda en el plan, lo que falta (`store.weekSets`) y una sesión corta para completarlo.
- `js/logic/year.js` y `js/views/year.js` (#ano, #ano=2025): resumen del año en pantallas que se pasan una a una.
- `js/views/card.js`: imagen de 1080 × 1350 para compartir un entreno, un formato o el año; se dibuja en el móvil.
- `js/theme.js`: modo claro, oscuro o automático (el del sistema). Botón en la cabecera y opción «Apariencia» en Mi perfil; se guarda con tus datos y se aplica antes de pintar la página.
- `js/splash.js`: pantalla de carga: el nombre y una barra que se carga, 1,5 segundos (la animación está en `css/foco.css`).
- `js/logic/profile.js`: perfil personal y medidas corporales con fecha (peso, grasa, masa muscular, perímetros) e IMC.
- `js/logic/store.js`: plan activo e historial (localStorage).
- `js/views/`: pantallas (inicio, biblioteca, sesiones y circuitos, planes, reproductor).
- `debug.html`: muestra todos los fotogramas clave de todos los ejercicios (sirve para crear animaciones).

## Añadir un ejercicio
Añade un objeto a `EXERCISES` con sus `anim.frames`. Cada fotograma es una pose:
`{ anchor:['ankleN',0,.05], torso:30, arms:[90,90], legs:[80,-20] }`
(ángulos de las extremidades: 0 = abajo, 90 = adelante; tronco: 0 = vertical).

## Instalar en el móvil y usar sin conexión

Kovat es una app web instalable (PWA). `sw.js` guarda en el dispositivo todos los archivos de la app, incluida la fuente de `fonts/` (Hanken Grotesk, licencia OFL), y `manifest.webmanifest` le da nombre e icono (`icons/`). Así funciona sin internet ni cobertura.

1. Sube la carpeta a un alojamiento con HTTPS (por ejemplo, GitHub Pages).
2. En el iPhone, abre la dirección en Safari, toca Compartir y luego «Añadir a pantalla de inicio».
3. Ábrela una vez con conexión desde el icono. A partir de ahí funciona sin red.

Tus datos (perfil, medidas, historial) se guardan solo en ese dispositivo.

Después de cambiar cualquier archivo, ejecuta `python3 tools/offline.py` antes de subir la app. Actualiza la lista y la versión de `sw.js`, y el móvil descarga la versión nueva la próxima vez que abras Kovat con conexión. Solo baja los archivos que cambian; si se corta, conserva lo descargado y sigue la próxima vez. Al abrir la app con una versión nueva sale la pantalla de descarga (`js/version.js`), que no deja entrar hasta terminar. Hay tres excepciones: sin conexión se entra directamente; si la descarga falla o pasa 15 segundos sin avanzar, aparece un botón para entrar con la versión actual; y con un entreno, un descanso o un formulario a medias no se interrumpe, sino que después sale el aviso «Actualizar». Al pie de Yo se ve la versión instalada.

## Diseño

`css/styles.css` define los colores (`--bg`, `--panel`, `--ink`, `--red`, `--grad`…) para claro y oscuro y, al final, el bloque «Diseño 2» con las tarjetas, la barra de pestañas flotante y las pantallas rediseñadas. `js/views/icons.js` reúne los iconos de línea que usan Inicio, Entrenar, Biblioteca, Progreso y Perfil.

El entreno guiado tiene una barra superior compacta (salir sin terminar, tiempo, Terminar), «Ver ejercicios» y «Opciones» (sonido, voz, avance automático, modo gimnasio y ritmo) en una línea, una tarjeta con la serie y un anillo de progreso (repeticiones, tiempo o descanso) y, en el móvil, una barra fija de controles abajo; mientras dura se oculta la barra de pestañas (clase `inlive`). La ficha de ejercicio es una hoja con cabecera, datos en mosaicos, pasos numerados, consejos y errores marcados, alternativas en lista y el botón «Practicar ahora» siempre visible.

## Cuentas (opcionales)

> Ocultas en la web por ahora: se abren con `ABIERTAS = true` en `js/cuenta/api.js`, cuando esté conectado el correo.

Sin cuenta, todo se queda en el dispositivo. Con cuenta, los datos se guardan también en Supabase (proyecto «Forja», París) y se juntan entre dispositivos.

- `js/cuenta/api.js`: entrar con un código por correo y leer o guardar los datos. La clave que lleva es pública; protegen los datos las reglas de `supabase/migrations`.
- `js/cuenta/sync.js`: cuándo se sube y se baja. Primero se guarda siempre en el dispositivo.
- `js/cuenta/mezcla.js`: cómo se juntan los cambios de dos dispositivos.
- `supabase/correo.html`: texto del correo con el código, para las plantillas «Confirm sign up» y «Magic link or OTP». En el plan gratuito hace falta un SMTP propio para poder cambiarlas.

No se suben las fotos de progreso ni el entreno a medias.
