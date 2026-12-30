# Recalcula las correcciones de axila, hombro y cara a partir de las posturas
cd /home/user/forja3d/web && NODE_PATH=/opt/node-tools/node_modules node huesos_pose.js && cd ../py && env/bin/python 45_correccion.py && env/bin/python 6_exporta.py && bash ../web/copia.sh
