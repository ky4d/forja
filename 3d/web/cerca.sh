# Primeros planos: bash cerca.sh nombre 'JSON de angulos.js' n
cd /home/user/forja3d/web; export NODE_PATH=/opt/node-tools/node_modules; timeout 70 node angulos.js "$1" "$2"; ../py/env/bin/python tira.py "$1" $3
