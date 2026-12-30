# Prueba 3D (futura versión 2.0)

Fuera de la app: no se publica con ella. `pagina/` es el visor terminado; `py/` genera la figura y `web/` son las pruebas.

Orden: `1_piezas.py` (atlas → piezas), `2_union.py` (superficie única), `3_malla.py` (malla ligera y huesos), `4_ayudantes.py` (pesos), `5_hornea.py` (texturas), `web/huesos_pose.js` y `45_correccion.py` (axila y cara), `6_exporta.py` y `web/copia.sh`. Los scripts leen y escriben en `../out` y `../fuentes` (el atlas, que no se incluye por tamaño).

## Licencia de la figura
Adaptada de Z-Anatomy (CC BY-SA 4.0), basado en BodyParts3D, © The Database Center for Life Science (CC BY-SA 2.1 Japón).
Cambios: piezas unidas, más volumen muscular, esqueleto de animación y texturas nuevas. `cuerpo.bin`, `cuerpo.jpg` y `musculos.png` se comparten con licencia CC BY-SA 4.0.

Cuarenta y cinco ejercicios en `web/ejercicios.js` (pierna, empuje, tirón y abdomen). Si cambia la postura de `laterales` o `militar`, hay que volver a pasar `py/hombro.sh`, que esculpe la axila y el hombro en esas posturas. Comprobaciones: `web/menu.js` (página), `web/mide.js` (manos, pies, suelo y ángulos), `web/fotos.sh` y `web/cerca.sh` (imágenes).

Agarre: `py/47_agarre.py` calcula sobre la malla cómo rodea la mano una barra de 15 mm de radio y escribe `web/agarre.js`; hay que repetirlo si cambia la malla o los pesos. `web/puno.js` mide que la barra pase por el centro del puño y `web/manos.js` saca primeros planos.
Máquinas y poleas: cada una es un grupo de `web/material.js` con sus piezas móviles en `userData`; `coloca` las mueve según la postura (placas, cables con `tensa`, palancas). Cada ejercicio deja en `agarres` el centro y el eje de cada asa, y `web/puno.js` comprueba que pasa por el puño.
`web/apoyo.js` mide a qué altura de la esterilla queda cada parte del cuerpo; `web/frente.js`, cuándo el brazo va al frente (ahí se apagan las correcciones del hombro).
