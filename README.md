# Dados

Simulador de dados 3D para juegos de mesa: d4, d6, d8, d10, d12 y d20.

La página empieza con un d6. Toca el logo para abrir **Personalizar dados** y elegir hasta 9 dados de cada tipo. Se tira con el botón, la barra espaciadora o agitando el celular (en iPhone, el primer toque de Tirar pide permiso al sensor). Al tirar se muestra el total y el desglose por tipo. Debajo, el **Historial** guarda las últimas 10 tiradas. La configuración y el historial se recuerdan en el navegador.

![Tirada con los seis tipos de dado](docs/screenshots/04-seis-tipos.jpg)

## Tecnologías

- HTML, CSS y JavaScript con módulos ES, sin paso de build.
- [Three.js](https://threejs.org) 0.187 para el 3D, incluido en `src/vendor/` (licencia MIT en `src/vendor/THREE-LICENSE`).
- Fuente Nunito incluida en `assets/fonts/` (subset latino, licencia SIL OFL 1.1 en `assets/fonts/OFL.txt`). No depende de servicios externos.
- Números aleatorios con `crypto.getRandomValues`, sin sesgo.

## Estructura

```
index.html                     entrada de la página
assets/logo.png                logo
src/main.js                    conecta las partes
src/styles/                    tokens, base y componentes
src/features/roll/             lógica de la tirada
src/features/dice/             geometría, caras y escena 3D
src/features/settings/         panel de personalización y guardado
src/features/result/           total y desglose
src/features/history/          últimas 10 tiradas
src/vendor/                    Three.js
docs/                          capturas
```

## Licencia

MIT. Ver [LICENSE](LICENSE).
