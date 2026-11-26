/*
 * CSS de las vistas y pantallas de la demo, importado de forma estática y en el orden de siempre.
 *
 * Las vistas se cargan diferidas (catalog.tsx, App.tsx), pero su CSS no: si cada chunk trajera el suyo,
 * entraría DESPUÉS de demo.css y de la librería, y las reglas de igual especificidad cambiarían de
 * ganador (la regresión visual lo mostró en el playground, el calendario, el chat y el portal). Al
 * importarlos acá, cada vista los vuelve a importar sin efecto y el orden de la cascada no cambia.
 * Una vista nueva con CSS propio suma su archivo en esta lista, en la posición de su vista.
 */
import "./views/demo-card.css";
import "./views/charts-demo.css";
import "./views/NavigationDemo.css";
import "./views/PanelMiniDemo.css";
import "./views/theme-editor.css";
import "./views/nav-badge-demo.css";
import "./views/ResponsiveDemo.css";
import "./views/rightPanel.css";
import "./views/screens/screens.css";
import "./views/PlanillaDemo.css";
import "./views/screens/portal.css";
import "./views/screens/chat/chat.css";
import "./views/screens/compendio/compendio.css";
import "./views/screens/tramites/tramites.css";
