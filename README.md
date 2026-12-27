# EECA · UCV — Residencia Estudiantil III

Recorrido 3D de la Escuela de Estadística y Ciencias Actuariales, adscrita a FACES, en la Ciudad Universitaria de Caracas. La sede comparte edificio con la Escuela de Artes. No es el edificio principal de la facultad.

## Ejecutar

Node.js 24, npm y un navegador con WebGL 2.

```bash
npm ci
npm run dev
```

Abre [localhost:3000](http://localhost:3000). Para verificar y servir la versión de producción:

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
npm start
```

## Recorrido

Arrastra para girar. Acércate con la rueda o con dos dedos. Toca una vista para recuperar su encuadre.

| Tecla | Acción |
| --- | --- |
| 1 / 2 / 3 | Acceso norte desde arriba / galerías del sur / celosía desde los escalones |
| 4 / C | Ver el aula / alternar entre el corte didáctico y la vista exterior |
| 5 | Atardecer con El Ávila |
| M / A / N | Mañana / atardecer / noche |
| T | Iniciar o pausar la órbita |
| H / Esc | Ocultar los controles para grabar / volver |

El modo grabación solicita pantalla completa cuando está disponible. No captura video por sí mismo: usa el grabador de pantalla del dispositivo.

## Navidad en la EECA

Pulsa **Navidad** junto al nombre de la vista para ver o descargar el video de 20 segundos con música instrumental original. Se carga al abrir el reproductor. Ciérralo con **Esc** o con la **X** para volver al recorrido. Las guirnaldas y el árbol de luces sobre la celosía son efectos exclusivos del video, no elementos de la reconstrucción.

Muestras instrumentales: [VSCO 2 Community Edition, CC0](https://github.com/sgossner/VSCO-2-CE).

## Alcance de la reconstrucción

- [Luis Godoy y Reigadas Fernández, UCV, 2006](https://saber.ucv.ve/bitstream/10872/11145/1/TEG_Luis-Reigadas.pdf#page=44), § II.3 y figuras IV.1.10–13: seis módulos, núcleos de circulación II y V, cuatro niveles y cubierta. El estudio documenta la retirada de los tanques originales.
- [Intégrate EECA](https://www.integrateucv.com/): [acceso y celosía](https://www.integrateucv.com/escuela-3.jpeg) y [galerías y parasoles](https://www.integrateucv.com/escuela-4.jpeg). [Wikimedia Commons, febrero de 2024](https://commons.wikimedia.org/wiki/File:Escuela_de_Estad%C3%ADstica_y_Ciencias_Actuariales_UCV_Caracas_Venezuela_Feb_2024_(5).jpg): testero y planta baja. Las fotos son referencias, no texturas de la escena.
- Las dimensiones de las fachadas, los acabados, el arbolado y los volúmenes vecinos son aproximaciones, no un levantamiento. El aula, el mobiliario y la tabla de mortalidad son ilustrativos.
- Contexto urbano: [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). Perfil del valle: [SRTM](https://www.earthdata.nasa.gov/data/instruments/srtm), tesela N10W067. Cielos, reflejos, vegetación y superficies adaptados de [Poly Haven, CC0](https://polyhaven.com/license).

## Iluminación precalculada

Los mapas de `public/maps` se incluyen en el proyecto. Al cambiar la geometría en `src/lib/residencia.ts` o la distribución del atlas en `src/lib/lightmap.ts`, vuelve a generar `luz.webp` desde la raíz. Este paso opcional usa Python 3.10+ con `numpy`, `scipy`, `Pillow` y `embreex`; no se ejecuta durante el build.

```bash
python scripts/bake.py
```
