# Recalcula el agarre y fotografía las manos
cd /home/user/forja3d/py && env/bin/python 47_agarre.py && bash ../web/copia.sh; cd ../web; export NODE_PATH=/opt/node-tools/node_modules; f(){ timeout 70 node manos.js "$1" "$2"; ../py/env/bin/python tira.py "$1" 5; }
(f h1 'muerto,0,0,10;muerto,0,180,10;muerto,0,270,0,R;press,0,0,40;press,0,180,10' & f h2 'curl,0,0,5;curl,0,-50,0;curl,0,180,0;militar,1,0,0;zancada,0,90,0' & f h3 'dominadas,0,0,0;dominadas,0,180,0;fondos,0,90,10;fondos,0,-60,10;sentadilla,0,20,20' & wait)
