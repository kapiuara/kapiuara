# Personalizar la librería

Tres puertas, de la más barata a la más cara. Usá la primera que alcance.

## 1. Tokens: cambiar los valores, no las reglas

Todo el CSS de la librería lee variables `--kapi-*`. Cambiarlas repinta todo sin tocar una
sola regla:

```css
.kapi {
  --kapi-primary: #0b2545;
  --kapi-radius-md: 8px;
}
```

`KapiRoot` y `KapiShell` aceptan además `brandTheme`, que escribe esos tokens **inline**. Eso
importa cuando el host tiene su propia hoja: un token inline no lo pisa el CSS del host.

```jsx
<KapiRoot brandTheme={{ primary: "#0b2545", font: "'Public Sans', sans-serif" }}>
```

Usá `brandTheme.font` y no un `!important`: `.kapi` declara `font-family: var(--kapi-font)` y eso
**hereda a toda la app del host**. Sin el token, el menú y las tablas del host cambian de
tipografía sin que nadie lo haya pedido.

### Tamaños: antes de un token, un nombre o un número

Para un tamaño casi nunca hace falta un token: `size` (`xs` … `xl`), `gap`/`pad` (`xs` … `xl`) y
`width` (`sm` … `xl`, `full`) tienen nombres compartidos, y aceptan además un valor propio (un número
en el `size` de un control es su alto en px). Para un grupo entero de controles alcanza con
`--kapi-ctl-h` en el `style` del contenedor. Ver «Tamaños: una escala para todo» en el README.

## 2. `classNames`: ponerle tu clase a una parte

Cada componente con partes acepta `classNames`, un objeto que nombra cada pedazo:

```jsx
<KapiInput classNames={{ field: "mi-campo", label: "mi-etiqueta", help: "mi-ayuda" }} />
```

Los nombres de las partes están en el tipo `Kapi<Componente>ClassNames` de cada uno. Esta es la
puerta que conviene cuando querés cambiar **una** parte y no el componente entero.

## 3. CSS propio: leé esto antes de escribir una regla

**La trampa que cuesta una tarde.** El CSS base de la librería se escribe entero bajo `.kapi`:

```css
.kapi .kapi-btn { … }   /* (0,2,0) */
```

Eso le da **especificidad (0,2,0)** a cada regla base. Una regla tuya de una sola clase pesa
(0,1,0) y **pierde siempre**, esté escrita después o no:

```css
.kapi-btn { background: red; }       /* ❌ no hace nada: (0,1,0) < (0,2,0) */
.kapi .kapi-btn { background: red; } /* ✅ (0,2,0), gana por orden */
.mi-boton.kapi-btn { … }             /* ✅ (0,2,0) también */
```

El orden de las hojas sólo decide **entre reglas de la misma especificidad**. Si tu regla pesa
menos, importarla después no la salva.

Esto vale también para las modificadoras: `.kapi-check--desc` suelta pesa (0,1,0) contra la base
de (0,2,0) y no hace nada. Hay un test que lo detecta —`scripts/cssEspecificidad.test.mjs`— y
cuando se escribió encontró dos reglas muertas que estaban en el repo hacía tiempo.

### Para convivir con otra librería

Si estás migrando y las dos librerías conviven, una regla por clase de Kapi (`.kapi-btn--sm`)
pisa **también** lo que ya era de Kapi y no viene de la migración. Marcá lo migrado y apuntá a la
marca:

```bash
pnpm migrate-mantine ./src --mark-class=mi-marca
```

```css
.kapi .kapi-btn.mi-marca {
  min-height: 36px;
}
```

Hay una hoja opt-in ya escrita para el caso de Mantine: `@kapiuara/ui/mantine-compat.css`, con la
clase `kapi-from-mantine`. Los huecos medidos están en
[`huecos-migracion-mantine.md`](./huecos-migracion-mantine.md).

### Si cambiás de versión

La librería **no** deja alias cuando renombra una prop. En TypeScript eso lo frena el typecheck;
en JavaScript no lo frena nada y el componente cae a su aspecto por defecto en silencio. Para eso
está el codemod:

```bash
pnpm migrate-kapi ./src --dry-run   # mirá qué haría
pnpm migrate-kapi ./src --diff      # con el diff
```

Lo ambiguo no lo toca: lo reporta con archivo, línea y qué decidir.

## Qué NO hacer

- **`!important`**: gana la primera vez y después no hay con qué subirle a lo que escribas encima.
  Si necesitás uno, lo que falta es un token o una parte en `classNames` — abrí un issue.
- **Escribir contra la estructura interna** (`.kapi-inputbox__control`, por ejemplo). Las clases
  de parte son API; las de estructura no, y cambian sin aviso. Si la parte que querés no está en
  `classNames`, pedila.
