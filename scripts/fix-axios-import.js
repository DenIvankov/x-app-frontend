import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const filePath = path.join(__dirname, '..', 'src', 'shared', 'api', 'generated', 'karateAPI.ts');

let content = fs.readFileSync(filePath, 'utf8');

// Заменяем импорт axios на импорт axiosInstance
content = content.replace(
  /import \* as axios from 'axios';/g,
  `import { axiosInstance } from '@/app/api/axiosInstance';`
);

// Заменяем axios.default на axiosInstance
content = content.replace(/axios\.default\./g, 'axiosInstance.');

fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ Axios instance заменён на кастомный axiosInstance');
