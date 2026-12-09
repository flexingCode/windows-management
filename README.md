# Administración de ventanas

Página en React para inspeccionar el permiso [`window-management`](https://chromeenterprise.google/intl/es-419_ALL/policies/default-window-management-setting/), el que gobierna la política de Chrome Enterprise `DefaultWindowManagementSetting`.

Al pulsar **Pedir permiso y leer pantallas**, Chrome muestra el aviso (salvo que una política lo permita o lo bloquee). Si se concede, la página lee `window.getScreenDetails()` y muestra:

- el arreglo `screens` y la `currentScreen`
- en cada pantalla: `label`, `isPrimary`, `isInternal`, `devicePixelRatio`, `left`, `top`, tamaño, área útil, color y orientación
- el mapa del escritorio virtual y la posición de esta ventana
- los listeners `screenschange`, `currentscreenchange`, `change` de cada pantalla, `change` de `window.screen`, `change` de la orientación y `change` del permiso

Sin el permiso solo se ve `window.screen`, que describe la pantalla actual.

## Requisitos

Chrome o Edge, en una pestaña principal (no dentro de un iframe) y en un contexto seguro. Firefox y Safari no implementan esta API.

## Desarrollo

```bash
npm install
npm run dev
```

El servidor de desarrollo queda en el puerto 4731. Ábrelo en Chrome y concede el permiso.

## Política de empresa

| Valor | Efecto |
| --- | --- |
| 1 | Permitir el permiso sin preguntar |
| 2 | Bloquearlo. `getScreenDetails()` falla con `NotAllowedError` |
| 3 | Preguntar (predeterminado) |

La página no puede leer el valor configurado por el administrador. Se deduce por si Chrome pregunta, concede en silencio o rechaza en silencio.
# window-permission-chromiun
