const express  = require('express');
const multer   = require('multer');
const cors     = require('cors');
const path     = require('path');
const fs       = require('fs');

const app      = express();
const PORT     = process.env.PORT     || 3001;
const FILES_DIR = process.env.FILES_DIR || '/data/logos';
const API_KEY  = process.env.API_KEY  || 'matcon-logos-2024';

// Garante que o diretório existe
if (!fs.existsSync(FILES_DIR)) fs.mkdirSync(FILES_DIR, { recursive: true });

app.use(cors());
app.use(express.json());

// Serve arquivos estáticos publicamente (sem autenticação)
app.use(express.static(FILES_DIR));

// Auth
function auth(req, res, next) {
  const key = req.headers['x-api-key'];
  if (key !== API_KEY) return res.status(401).json({ error: 'Não autorizado' });
  next();
}

// Multer — salva com o nome original
const storage = multer.diskStorage({
  destination: FILES_DIR,
  filename: (req, file, cb) => cb(null, file.originalname)
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    const ok = /\.(webp|png|jpg|jpeg|svg|gif)$/i.test(file.originalname);
    cb(null, ok);
  }
});

// GET /api/files — lista arquivos
app.get('/api/files', auth, (req, res) => {
  const files = fs.readdirSync(FILES_DIR)
    .filter(f => /\.(webp|png|jpg|jpeg|svg|gif)$/i.test(f))
    .map(f => {
      const stat = fs.statSync(path.join(FILES_DIR, f));
      return {
        name: f,
        url:  `https://logos.atendimentoweb.com/${f}`,
        size: stat.size,
        modified: stat.mtime
      };
    })
    .sort((a, b) => new Date(b.modified) - new Date(a.modified));
  res.json(files);
});

// POST /api/upload — upload de arquivo
app.post('/api/upload', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });
  res.json({
    success: true,
    name: req.file.filename,
    url:  `https://logos.atendimentoweb.com/${req.file.filename}`
  });
});

// POST /api/rename — renomeia arquivo
app.post('/api/rename', auth, (req, res) => {
  const { from, to } = req.body;
  if (!from || !to) return res.status(400).json({ error: 'Parâmetros inválidos' });
  const src  = path.join(FILES_DIR, path.basename(from));
  const dest = path.join(FILES_DIR, path.basename(to));
  if (!fs.existsSync(src)) return res.status(404).json({ error: 'Arquivo não encontrado' });
  fs.renameSync(src, dest);
  res.json({ success: true, name: path.basename(to), url: `https://logos.atendimentoweb.com/${path.basename(to)}` });
});

// DELETE /api/file/:name — remove arquivo
app.delete('/api/file/:name', auth, (req, res) => {
  const file = path.join(FILES_DIR, path.basename(req.params.name));
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'Arquivo não encontrado' });
  fs.unlinkSync(file);
  res.json({ success: true });
});

app.listen(PORT, () => console.log(`Upload-Logos rodando na porta ${PORT}`));
