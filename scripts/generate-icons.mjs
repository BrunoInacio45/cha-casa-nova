// Gera src/components/ui/icons.generated.ts a partir do pacote @material-symbols/svg-400
// (devDependency). Rode "npm run icons" ao precisar de um ícone novo: adicione o nome em
// ICONS abaixo. O app NÃO carrega a fonte de ícones; só estes caminhos SVG, embutidos.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'node_modules/@material-symbols/svg-400/outlined');

// [nome no app, arquivo do pacote]
const ICONS = [
  ['add', 'add'], ['add_box', 'add_box'], ['archive', 'archive'], ['arrow_forward', 'arrow_forward'],
  ['calendar_today', 'calendar_today'], ['category', 'category'], ['celebration', 'celebration'],
  ['check', 'check'], ['check_circle', 'check_circle'], ['checklist', 'checklist'], ['close', 'close'],
  ['content_copy', 'content_copy'], ['delete', 'delete'], ['edit', 'edit'], ['error', 'error'],
  ['event', 'event'], ['favorite', 'favorite'], ['favorite_fill', 'favorite-fill'], ['group', 'group'],
  ['groups', 'groups'], ['image', 'image'], ['info', 'info'], ['inventory_2', 'inventory_2'],
  ['local_bar', 'local_bar'], ['location_on', 'location_on'], ['lock', 'lock'], ['logout', 'logout'],
  ['map', 'map'], ['open_in_new', 'open_in_new'], ['person_check', 'person_check'],
  ['qr_code_2', 'qr_code_2'], ['redeem', 'redeem'], ['refresh', 'refresh'], ['settings', 'settings'],
  ['upload_file', 'upload_file'], ['visibility', 'visibility'], ['visibility_off', 'visibility_off'],
  ['warning', 'warning'], ['search', 'search'], ['expand_more', 'keyboard_arrow_down'],
];

const entries = ICONS.map(([name, file]) => {
  const svg = readFileSync(join(dir, `${file}.svg`), 'utf8');
  const d = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]).join(' ');
  if (!d) throw new Error(`Sem path em ${file}.svg`);
  return `  ${name}: '${d}',`;
});

const out = `// ARQUIVO GERADO por scripts/generate-icons.mjs. Não edite à mão.
// Ícones: Material Symbols (Apache 2.0), peso 400, estilo outlined.
export const ICON_PATHS = {
${entries.join('\n')}
} as const;

export type IconName = keyof typeof ICON_PATHS;
`;
writeFileSync(join(root, 'src/components/ui/icons.generated.ts'), out);
console.log(`${ICONS.length} ícones gerados`);
