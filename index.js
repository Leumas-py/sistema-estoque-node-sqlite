const db = require('./database');

function listarProdutos() {
  return db.prepare('SELECT id, codigo, nome, preco, quantidade FROM produtos ORDER BY id DESC').all();
}

function cadastrarProduto({ codigo, nome, preco, quantidade }) {
  if (!codigo || !nome) {
    throw new Error('Código de referência e nome do produto são obrigatórios.');
  }

  const precoNum = Number(preco) || 0;
  const qtdNum = parseInt(quantidade, 10) || 0;

  if (precoNum < 0 || qtdNum < 0) {
    throw new Error('Preço e quantidade inicial não podem ser negativos.');
  }

  try {
    const stmt = db.prepare(
      'INSERT INTO produtos (codigo, nome, preco, quantidade) VALUES (?, ?, ?, ?)'
    );
    const info = stmt.run(codigo.trim(), nome.trim(), precoNum, qtdNum);

    if (qtdNum > 0) {
      db.prepare(
        'INSERT INTO movimentacoes (produto_id, tipo, quantidade) VALUES (?, ?, ?)'
      ).run(info.lastInsertRowid, 'entrada', qtdNum);
    }

    return { id: info.lastInsertRowid, codigo: codigo.trim(), nome: nome.trim(), preco: precoNum, quantidade: qtdNum };
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new Error('Já existe um produto cadastrado com este código de referência.');
    }
    throw err;
  }
}

const registrarMovimentacao = db.transaction(({ produtoId, tipo, quantidade }) => {
  const id = parseInt(produtoId, 10);
  const qtd = parseInt(quantidade, 10);

  if (!id || !qtd || qtd <= 0) {
    throw new Error('Produto e quantidade válida são obrigatórios.');
  }

  if (tipo !== 'entrada' && tipo !== 'saida') {
    throw new Error('Tipo de movimentação inválido.');
  }

  const produto = db.prepare('SELECT id, quantidade FROM produtos WHERE id = ?').get(id);
  if (!produto) {
    throw new Error('Produto não encontrado.');
  }

  if (tipo === 'saida' && produto.quantidade < qtd) {
    throw new Error(`Saldo insuficiente em estoque (disponível: ${produto.quantidade}).`);
  }

  const novoSaldo = tipo === 'entrada' ? produto.quantidade + qtd : produto.quantidade - qtd;

  db.prepare('UPDATE produtos SET quantidade = ? WHERE id = ?').run(novoSaldo, id);
  db.prepare('INSERT INTO movimentacoes (produto_id, tipo, quantidade) VALUES (?, ?, ?)').run(id, tipo, qtd);

  return { id, quantidade: novoSaldo };
});

module.exports = {
  listarProdutos,
  cadastrarProduto,
  registrarMovimentacao
};