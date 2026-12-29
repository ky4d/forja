cd /home/user/forja3d/web; S=/tmp/claude-0/s/120728533505/scratchpad
(timeout 60 node foto.js "prueba.html?ej=sentadilla&v=0,90,215&$1" $S/p1.png 1800 640 & timeout 60 node foto.js "prueba.html?ej=press&v=0,90,40&el=15&caja=0,.6,.95&$1" $S/p2.png 1800 560 & timeout 60 node foto.js "prueba.html?ej=laterales&t=0.5,1&v=0,150,40&caja=0,1.1,.8&$1" $S/p3.png 1800 620 & wait)
