# Marca: `kapiuara`

Nombre elegido el 2026-10-23 para reemplazar el provisorio `capy`. Este documento
registra **qué significa, de dónde sale y con qué evidencia se verificó que está
libre**, para no volver a discutirlo y para no repetir el error que mató a `capy`:
elegir un nombre sin chequear colisiones.

## Por qué se cambia

`capy` no servía como marca definitiva: chocaba con **Capy.ai** (plataforma de agentes
de código) y con **HappyCapy**, y tanto el scope `@capy` en npm como el usuario
`capy` en GitHub ya estaban tomados. Antes se había descartado "bunny" por el choque
con bunny.net/CDN.

## Qué significa

`kapiuara` es la forma ASCII de la raíz etimológica del carpincho: el **tupí antiguo
`kapi'iûara`**, que significa literalmente **"comedor de pasto"**.

El desglose morfológico documentado es:

| Partícula | Significado                  |
| --------- | ---------------------------- |
| `kaá`     | hoja                         |
| `píi`     | delgado                      |
| `ú`       | comer                        |
| `ara`     | sufijo de agente ("el que…") |

De ahí salen el portugués _capivara_ y el español _capibara_. Es decir: `kapiuara`
no es una palabra inventada, es **el nombre original del animal**, anterior al
término gastado que generaba las colisiones.

### Fuentes

- [Wiktionary — _capybara_](https://www.wiktionary.com/wiki/capybara): traza el inglés
  _capybara_ ← español _capibara_ ← portugués _capivara_ ← tupí antiguo `kapi'iûara`,
  glosado como _"grass eater"_.
- [Wikipedia — _Capybara_](https://Www.wikipedia.org/wiki/Capybara): desglosa
  `ka'apiûara` como `kaá` + `píi` + `ú` + `ara`, "el que come hojas delgadas".
- [RAE, diccionario histórico — _capibara_](https://www.rae.es/dhle/capibara): registra
  el español _capibara_ como préstamo del guaraní y documenta que el guaraní actual
  conserva la forma `kapi'yva` y variantes como `kapiygua`. Cita a Houaiss para el
  portugués _capivara_ desde el tupí `kapii` ("pasto") + `gwara` ("comedor").

**Lectura descartada:** varias páginas de baja calidad (guías de pronunciación
duplicadas en dominios no relacionados) afirman que significa "señor de los pastos"
o "que vive en agua y tierra". Contradicen a Wikipedia y Wiktionary y no documentan
su derivación. La lectura respaldada es "comedor de pasto".

## Evidencia de disponibilidad

Verificado el 2026-10-23 contra las fuentes autoritativas de cada eje, no contra
revendedores ni buscadores de dominios:

| Eje                                                 | Fuente consultada                                    | Resultado                       |
| --------------------------------------------------- | ---------------------------------------------------- | ------------------------------- |
| Usuario/org de GitHub                               | `github.com/kapiuara`                                | HTTP 404 → **libre**            |
| Paquete npm suelto                                  | `registry.npmjs.org/kapiuara`                        | HTTP 404 → **libre**            |
| `kapiuara.com`                                      | **RDAP de Verisign** (registro autoritativo del TLD) | HTTP 404 + NXDOMAIN → **libre** |
| `.dev` `.io` `.app` `.sh` `.design` `.com.uy` `.uy` | RDAP                                                 | todos 404 → **libres**          |
| Conflictos de marca/producto                        | búsqueda web                                         | cero resultados                 |

Los conflictos más cercanos encontrados fueron **KAIRUKU** (software de gestión de
ventas de productos médicos, Canadá) y **KIPAWA** (DAMA S.P.A., ropa y software).
Ninguno es un choque plausible.

### Eje sin verificar

La disponibilidad del **scope de npm** (`@kapiuara`) no se puede confirmar desde
APIs públicas: `npmjs.com` devuelve 403 a bots, el endpoint de búsqueda por scope
devuelve `total: 0` incluso para `react`, y el de usuarios devuelve 401.

**No hay comando de CLI para esto.** `npm org` solo expone `set`, `rm` y `ls`
(verificado en npm 11.13.0); `npm org create` no existe, y `pnpm org` tampoco.
Las organizaciones se crean **desde la web**, en el menú de perfil de `npmjs.com`
→ _Add an Organization_. El nombre de la organización **es** el scope, así que
crearla reserva `@kapiuara`. Ver
[docs.npmjs.com/creating-an-organization](https://docs.npmjs.com/creating-an-organization).

Al crearla se elige plan: **"Unlimited public packages" (gratis)** o _"Unlimited
private packages"_ (pago). El plan gratuito alcanza para reservar el nombre, porque
los paquetes de este repo son `private: true` y no se publican.

## npm o pnpm: el registro es uno solo

`pnpm` es un **cliente**, no un registro. Tanto `npm` como `pnpm` hablan con el mismo
`registry.npmjs.org`, así que el scope `@kapiuara` vive en npmjs.com sin importar con
qué gestor se instale o se publique. La regla práctica:

| Tarea                                          | Herramienta                                                          |
| ---------------------------------------------- | -------------------------------------------------------------------- |
| Instalar, correr scripts, workspaces, publicar | **`pnpm`** (es el gestor del repo, fijado en `packageManager`)       |
| Crear la organización y reservar el scope      | **la web de npmjs.com** (no hay CLI)                                 |
| Administrar miembros y permisos de la org      | **`npm`** (`npm org set/rm/ls`; `pnpm` no implementa estos comandos) |

No son alternativas que compitan: `pnpm` para el día a día del repo, `npm` solo para
lo poco que `pnpm` no cubre.

## Candidatos descartados

Todos estaban técnicamente libres; se descartaron por razones de fondo.

| Candidato                                        | Por qué no                                                                                                                                                                                      |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pyaguapy`                                       | Significa "paz / sosiego" en guaraní, semánticamente ideal para un design system, pero empieza con `py`: `@pyaguapy/ui` sugiere Python a una audiencia de JS/TS.                                |
| `kyreyi`                                         | El significado está en disputa entre las fuentes: una lo da como "óptimo", otra como "ganas, deseo". No se adopta una marca cuyo significado no se puede afirmar.                               |
| `kapiui`, `kapiyvui`, `kapisuave`                | Hornean el nombre de un paquete hijo (`ui`) o del design system en el nombre paraguas, que tiene que cubrir también `tokens`, `access` y lo que venga.                                          |
| `aguyje` ("gracias"), `kaaguy` ("bosque")        | `.com` tomado.                                                                                                                                                                                  |
| `kapiyva`, `kapiva`, `kapiba`, `kapyba`, `kapiy` | Usuario de GitHub tomado.                                                                                                                                                                       |
| `kapiygua`, `kapiyba`                            | Libres en todos los ejes y con la misma raíz; `kapiuara` se eligió por tener el respaldo etimológico más fuerte y por no arrastrar la secuencia `ygua`, difícil de deletrear fuera del guaraní. |

También se verificó que **todo el vocabulario guaraní corto está tomado como usuario
de GitHub**: `ysyry`, `kangy`, `vevui`, `guapy`, `yvoty`, `panambi`, `arai`,
`kuarahy`, `guyra`, `pora`, `mbarete`.

## Cómo se escribe

La marca se escribe **solo** como `kapiuara`, `Kapiuara` o `KAPIUARA`: scope de npm,
prefijo de componentes y tipos (`KapiuaraButton`, `KapiuaraTableColumn`), clases y
tokens CSS (`--kapiuara-*`, `.kapiuara-suave`), claves de localStorage
(`kapiuara:theme`), nombres de archivo. `renameBrand.test.mjs` pone `pnpm check` en
rojo si algún archivo la escribe con otra capitalización.

## Pendiente

- [ ] Reservar el scope creando la organización `kapiuara` en la web de npmjs.com,
      con el plan gratuito.
- [ ] Decidir el registro antes de publicar. **Hoy nada se publica:** los tres
      paquetes son `private: true`, sin changesets y sin `publishConfig`, y así
      quedan. Para abrirlo al público más adelante alcanza con sacar `private`,
      agregar `publishConfig` y sumar changesets; el plan gratuito de la organización
      ya cubre paquetes públicos ilimitados, así que no hay nada que pagar ni que
      rehacer.
- [ ] Registrar `kapiuara.com` (ancla de marca) y `kapiuara.dev`.
- [ ] Crear la **organización** `kapiuara` en GitHub y mover los repos ahí. No una
      cuenta personal nueva: los [términos de servicio de GitHub](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)
      permiten una sola cuenta gratuita por persona.
- [ ] Ejecutar el renombre mecánico: `pnpm rename-brand kapiuara --dry-run` primero,
      después sin el flag, y luego `pnpm install` + `pnpm -r format` + `pnpm check`.
      Ver "Renombre mecánico" en `CLAUDE.md`. **Ojo:** cambia las claves de
      localStorage, así que los usuarios pierden el tema y la preferencia de
      movimiento una vez.
