const http = require('http');
const fs = require('fs');
const path = require('path');
const { listarProdutos, cadastrarProduto, registrarMovimentacao } = require('./index');

const PORT = process.env.PORT || 3000;

function enviarJson(res, statusCode, dados) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(dados));
}

function lerCorpoRequisicao(req) {
  return new Promise((resolve, reject) => {
    let corpo = '';
    req.on('data', (chunk) => {
      corpo += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(corpo ? JSON.parse(corpo) : {});
      } catch (e) {
        reject(new Error('JSON inválido.'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];

  if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
    const htmlPath = path.join(__dirname, 'public', 'index.html');
    fs.readFile(htmlPath, 'utf8', (err, conteudo) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Erro ao carregar a página.');
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(conteudo);
    });
    return;
  }

  if (req.method === 'GET' && url === '/api/produtos') {
    try {
      const produtos = listarProdutos();
      enviarJson(res, 200, produtos);
    } catch (err) {
      enviarJson(res, 500, { erro: err.message });
    }
    return;
  }

  if (req.method === 'POST' && url === '/api/produtos') {
    try {
      const dados = await lerCorpoRequisicao(req);
      const novoProduto = cadastrarProduto(dados);
      enviarJson(res, 201, novoProduto);
    } catch (err) {
      enviarJson(res, 400, { erro: err.message });
    }
    return;
  }

  if (req.method === 'POST' && url === '/api/movimentacoes') {
    try {
      const dados = await lerCorpoRequisicao(req);
      const resultado = registrarMovimentacao(dados);
      enviarJson(res, 200, resultado);
    } catch (err) {
      enviarJson(res, 400, { erro: err.message });
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Rota não encontrada.');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});