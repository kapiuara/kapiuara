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

- [Wiktionary — _capybara_](https://en.wiktionary.org/wiki/capybara): traza el inglés
  _capybara_ ← español _capibara_ ← portugués _capivara_ ← tupí antiguo `kapi'iûara`,
  glosado como _"grass eater"_.
- [Wikipedia — _Capybara_](https://en.wikipedia.org/wiki/Capybara): desglosa
  `ka'apiûara` como `kaá` + `píi` + `ú` + `ara`, "el que come hojas delgadas".
- [RAE, diccionario histórico — _capibara_](https://www.rae.es/dhle/capibara): registra
  el español _capibara_ como préstamo del guaraní y documenta que el guaraní actual
  conserva la forma `kapi'yva` y variantes como `kapiygua`. Cita a Houaiss para el
  portugués _capivara_ desde el tupí `kapii` ("pasto") + `gwara` ("comedor").

Ojo: las URLs de estas fuentes contienen `capybara` y el renombre mecánico no respeta
límites de palabra, así que después de cualquier renombre hay que revisarlas a mano (así se
rompieron dos en un renombre anterior).

**Lectura descartada:** varias páginas de baja calidad (guías de pronunciación
duplicadas en dominios no relacionados) afirman que significa "señor de los pastos"
o "que vive en agua y tierra". Contradicen a Wikipedia y Wiktionary y no documentan
su derivación. La lectura respaldada es "comedor de pasto".

## Evidencia de disponibilidad

Verificado el 2026-10-23 contra las fuentes autoritativas de cada eje, no contra
revendedores ni buscadores de dominios:

| Eje                                 | Fuente consultada                                    | Resultado                       |
| ----------------------------------- | ---------------------------------------------------- | ------------------------------- |
| Usuario/org de GitHub               | `github.com/kapiuara`                                | HTTP 404 → **libre**            |
| Paquete npm suelto                  | `registry.npmjs.org/kapiuara`                        | HTTP 404 → **libre**            |
| `kapiuara.com`                      | **RDAP de Verisign** (registro autoritativo del TLD) | HTTP 404 + NXDOMAIN → **libre** |
| `.dev` `.io` `.app` `.sh` `.design` | RDAP                                                 | todos 404 → **libres**          |
| Conflictos de marca/producto        | búsqueda web                                         | cero resultados                 |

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

Son dos tokens distintos, cada uno con su comando:

- **Marca `kapiuara`** (`kapiuara` / `Kapiuara` / `KAPIUARA`): el scope de npm
  (`@kapiuara/ui`), el dominio, la organización y el repo de GitHub. Se renombra con
  `pnpm rename-brand <nuevo> [--dry-run]`.
- **Prefijo de código `kapi`** (`kapi` / `Kapi` / `KAPI`): componentes y tipos
  (`KapiButton`, `KapiTableColumn`), clases y tokens CSS (`--kapi-*`, `.kapi`), claves de
  localStorage (`kapi:theme`) y nombres de archivo. Se renombra con
  `pnpm rename-prefix <nuevo> [--dry-run]`.

`renameBrand.test.mjs` pone `pnpm check` en rojo si algún archivo escribe cualquiera de
los dos tokens con otra capitalización.

## Estado

| Eje                                     | Estado                                           |
| --------------------------------------- | ------------------------------------------------ |
| Nombre                                  | **`kapiuara`**, elegido el 2026-10-23            |
| Organización de GitHub                  | **hecha** — `github.com/kapiuara`                |
| Repo                                    | **transferido** — `github.com/kapiuara/kapiuara` |
| Organización de npm y scope `@kapiuara` | **hecha**, plan gratuito                         |
| Renombre del código                     | **hecho** — PRs #41, #42 y #44                   |
| Dominios                                | **`kapiuara.com` hecho**, `.dev` pendiente       |

La reserva del scope de npm se verificó contra el registry, que era el único eje que no
se podía confirmar durante la búsqueda:

```
GET https://registry.npmjs.org/-/whoami           -> 200  nicolas.arquiel
GET https://registry.npmjs.org/-/org/kapiuara/user -> 200  {"nicolas.arquiel": "owner"}
GET https://registry.npmjs.org/@kapiuara%2Fui      -> 404  (nada publicado, correcto)
```

### Publicación

Nada se publica todavía: los tres paquetes son `private: true`, sin changesets y sin
`publishConfig`. Para abrirlo al público más adelante alcanza con sacar `private`, agregar
`publishConfig` y sumar changesets; el plan gratuito de la organización ya cubre paquetes
públicos ilimitados, así que no hay nada que pagar ni que rehacer.

Cuando se publique, el token de npm para CI tiene que ser **granular** (limitado al scope
`@kapiuara`, con read+write solo de paquetes) o de tipo **automation**, que además saltea
el 2FA. Un token classic de acceso completo puede publicar _y administrar otros tokens_:
es mucho más poder del que necesita un pipeline.

## Dominios

**`kapiuara.com` está registrado** desde el 2026-10-23 en Cloudflare Registrar, con
vencimiento el 2027-10-23 (verificado por RDAP). Falta **`kapiuara.dev`** como seguro —
al 2026-10-23 sigue libre— y apuntar el catálogo del design system al subdominio
**`ui.kapiuara.com`**. Un dominio alcanza para todos los subdominios que haga falta.

### Dónde registrarlo

**Cloudflare Registrar**, y el motivo no es el precio de hoy sino el de dentro de diez
años: cobra el costo mayorista del registro más la tasa de ICANN, **sin markup, también en
la renovación**. La trampa habitual de los registradores es primer año regalado y
renovación carísima, y una marca se tiene una década.

**Contra honesto:** solo registra dominios que usen **DNS de Cloudflare**. Es lock-in: para
mover el DNS a otro proveedor habría que transferir el dominio. Acá casi no pesa, porque el
subdominio `ui.kapiuara.com` necesita DNS de todas formas y el de Cloudflare es gratis.

**Alternativa:** **Porkbun**, si ese lock-in molesta. Funciona con DNS externo y cubre más
TLDs, a cambio de unos centavos más por año.

Precios de referencia, de **comparadores terceros y no de fuentes primarias**: Cloudflare
~USD 10,46 el `.com` y ~12,20 el `.dev`; Porkbun ~10,37 y ~12,48. Las cifras varían entre
sitios, así que **el precio real sale del checkout del registrador**, no de esta tabla.

### `.com.ar` y `.ar`

Es **opcional y no hace falta**. La marca cubre paquetes de npm y un design system con
audiencia internacional: ahí el `.com` es el ancla y el ccTLD no agrega nada. Si igual se
lo quiere, hay que saber tres cosas:

1. **No se compra en Cloudflare ni en Porkbun.** Se registra directo en
   [NIC Argentina](https://nic.ar/es/ayuda/instructivos/registro-de-dominio), que es un
   trámite aparte.
2. **Pide CUIT/CUIL y Clave Fiscal.** La página oficial de NIC dice **nivel 2 o superior**;
   varias guías de terceros afirman nivel 3. Las fuentes se contradicen: hay que
   confirmarlo en nic.ar. Quien no es residente usa ID y contraseña en lugar de Clave
   Fiscal.
3. **Precio:** una guía de 2026 (con 127 días de antigüedad al consultarla) da
   AR$ 8.500/año el `.com.ar` y AR$ 25.500/año el `.ar`; otros sitios dan cifras bastante
   distintas. Ninguna es oficial. El precio real sale del buscador de NIC. La renovación
   tiene 45 días de gracia.

**Disponibilidad sin verificar:** `kapiuara.com.ar`, `kapiuara.ar` y `kapiuara.net.ar` dan
NXDOMAIN en DNS, pero eso es **evidencia débil**: un dominio registrado y sin usar también
da NXDOMAIN. La zona `.ar` no se sirve por RDAP y los endpoints públicos de nic.ar
devuelven 404, así que el único chequeo que vale es el buscador de NIC estando logueado.
