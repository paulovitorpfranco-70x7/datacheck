# DataCheck

Controle de validade e perdas para farmácias, do cadastro do lote ao descarte.

> **Testado por vendedores em loja e hoje pausado.** Este repositório é a versão revisada do código. Todos os dados de exemplo são fictícios.

## O problema que eu vivi

Trabalho com varejo farmacêutico desde 2007. Medicamento vencido na prateleira é prejuízo e risco para o cliente, e o controle costuma ser feito em planilha. Comecei com uma planilha minha de prevenção de perdas e a transformei neste sistema.

## O que o sistema faz

- Cadastra lotes pelo código EAN, com quantidade e validade.
- Classifica cada lote em vencido, até 30 dias, até 90 dias ou seguro.
- Aponta lotes com mais unidades do que dias até vencer.
- Registra retirada, devolução à venda e descarte, com estimativa de perda.
- Importa produtos por planilha (.xlsx) e controla lotes vindos de outras filiais.
- Mostra a cada pessoa só o que o papel dela permite: vendedor, gerente ou supervisor.

## Ver funcionando

**[Abrir a demonstração](https://paulovitorpfranco-70x7.github.io/datacheck/)**: entre como gerente, supervisora ou vendedora, sem senha.

Para rodar no seu computador, precisa só de Node 24, sem banco nem servidor:

```bash
npm ci
npm run demo
```

Abra `http://localhost:8080`. Os dados são fictícios e voltam ao início quando a página é recarregada.

![Controle de validades: lotes ordenados por vencimento, com cor por situação](docs/telas/controle-de-validades.png)

| Painel do gerente | Produtos retirados |
| --- | --- |
| ![Painel do gerente com valor em risco, curva ABC e vencimentos por mês](docs/telas/painel-do-gerente.png) | ![Histórico de retiradas com motivo, situação e perda estimada](docs/telas/produtos-retirados.png) |

## Arquitetura

```mermaid
flowchart LR
  A[Interface web<br/>React + TypeScript] -->|API com token JWT| B[API NestJS]
  B --> C[Contexto do usuário<br/>empresa, loja e papel]
  C --> D[Regras de lotes<br/>e retiradas]
  D -->|TypeORM| E[(PostgreSQL)]
```

**Interface:** React 18, TypeScript, Vite, Tailwind, shadcn/ui.
**API:** NestJS 11, TypeORM, PostgreSQL, JWT com renovação de token, limite de tentativas de login, Swagger.
**Organização:** o módulo de usuários separa domínio, casos de uso e infraestrutura. Lotes e retiradas ainda não.

## Quatro trechos para começar

### Quando um lote está em risco

No balcão, validade sozinha diz pouco. Vinte dias bastam para vender 5 caixas, mas não 45. Por isso a regra compara unidades com dias restantes. Ela está em [`batch.entity.ts`](backend/src/modules/products/entities/batch.entity.ts).

```ts
isAtRisk(): boolean {
  const diffDays = this.getDaysRemaining();
  const totalUnits = this.product?.unitsPerPackage
    ? this.quantity * this.product.unitsPerPackage
    : this.quantity;

  // ... regra extra para embalagens grandes

  return totalUnits > Math.max(0, diffDays) || isLargePackage;
}
```

A regra supõe a venda de cerca de uma unidade por dia. O próximo passo é usar o giro real de cada produto.

### Duas pessoas retirando o mesmo lote

A retirada e a baixa de estoque são gravadas na mesma transação, com o lote travado. Quem chega depois espera e confere a quantidade já atualizada. O nome de quem retirou vem do login. O código está em [`withdrawals.service.ts`](backend/src/modules/withdrawals/services/withdrawals.service.ts), e os testes de concorrência e de falha no meio da gravação, em [`withdrawals.e2e-spec.ts`](backend/test/e2e/withdrawals.e2e-spec.ts).

### Quem pode mexer em quem

O gerente cuida só dos colaboradores da própria loja; o supervisor, da empresa inteira. A regra fica na entidade [`User`](backend/src/core/auth/entities/user.entity.ts), sem depender de framework, e a API confere o cadastro atual no banco, não só o token.

### A validade que mudava de dia

Uma data sem hora, lida como `new Date("2030-12-31")`, vira 21h do dia 30 no Brasil. A tela mostrava a validade um dia antes, e editar o lote gravava o erro. Hoje a data viaja como texto do começo ao fim, e "hoje" é o dia no fuso da loja, não no do servidor. A correção está em [`dateOnly.ts`](src/lib/dateOnly.ts) e [`date-only.ts`](backend/src/shared/date/date-only.ts), com testes no fuso de São Paulo.

## Como rodar com a API

Precisa de Node 24 e Docker.

```bash
docker compose up -d

cd backend
cp .env.example .env
npm ci
npm run migration:run
npm run seed:demo
npm run dev
```

Em outro terminal, na raiz:

```bash
npm ci
npm run dev
```

A interface abre em `http://localhost:8080`, e a documentação da API, em `http://localhost:3000/api/docs`.

| Papel | Matrícula | O que vê |
| --- | --- | --- |
| Supervisora | 1000 | Todas as lojas da empresa |
| Gerente | 2001 | A loja Centro |
| Vendedora | 3001 | Os lotes que ela cadastrou |

A senha dos três é `Demo@1234`. Ela só existe nos dados de demonstração.

## Testes

```bash
npm test           # interface, incluindo a abertura das telas no modo demonstração

cd backend
npm run test:unit
npm run test:e2e   # usa o banco datacheck_test
```

Os testes de integração sobem a API com um PostgreSQL de verdade. Eles cobrem o isolamento entre empresas e lojas, a hierarquia de usuários, retiradas simultâneas e a sessão de login.

## Limites conhecidos

- A separação entre empresas é feita nas consultas da API e coberta por testes, não por regras do banco (RLS).
- As tabelas carregam todos os lotes com estoque de uma vez. Para lojas com muitos milhares de lotes, a busca deve passar para a API.
- Um usuário desativado não renova a sessão, mas o acesso atual vale até o token expirar.
- O aviso diário de vencimento depende de um servidor sempre ligado. Na Vercel, precisa de um agendador externo.

## Como foi feito

Projeto próprio, apresentado como atividade de extensão universitária e desenvolvido com assistência de IA, inclusive na revisão de segurança e nos testes desta versão. A definição do problema e as regras de negócio são minhas.

**Paulo Franco** · [LinkedIn](https://www.linkedin.com/in/paulo-vitor-pereira70x7-franco-2a2708121)
