// MAIN - Ponto de entrada da aplicação
// Composition Root: monta todas as dependências (DI manual)
// Configura Express com REST + GraphQL

import express from 'express';
import cors from 'cors';
import { createHandler } from 'graphql-http';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

import { getDatabase } from './infrastructure/database/Database.js';
import { SQLiteTransactionRepository } from './infrastructure/repositories/SQLiteTransactionRepository.js';
import { SQLiteBudgetRepository }      from './infrastructure/repositories/SQLiteBudgetRepository.js';
import { eventBus }                    from './infrastructure/events/EventBus.js';
import { registerEventHandlers }       from './infrastructure/events/EventHandlers.js';
import { buildRestRouter }             from './infrastructure/http/RestRouter.js';
import { graphqlSchema, buildGraphQLResolvers } from './infrastructure/graphql/GraphQLSchema.js';

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  console.log('\n══════════════════════════════════════════════');
  console.log('   FinControl - Sistema de Controle Financeiro');
  console.log('   Clean Architecture + EDA + REST + GraphQL');
  console.log('══════════════════════════════════════════════\n');

  // 1. Infraestrutura: banco de dados
  const db = await getDatabase();

  // 2. Infraestrutura: repositórios (implementações concretas dos Ports)
  const transactionRepo = new SQLiteTransactionRepository(db);
  const budgetRepo      = new SQLiteBudgetRepository(db);

  // 3. EDA: registra event handlers
  registerEventHandlers(eventBus, db);

  // 4. Contexto compartilhado entre REST e GraphQL
  const deps = { transactionRepo, budgetRepo, eventBus };

  // 5. Monta o app Express
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Serve frontend estático
  app.use(express.static(join(__dirname, '../public')));

  // ---- REST API (/api) ----
  const restRouter = buildRestRouter(deps);
  app.use('/api', restRouter);

  // ---- GRAPHQL (/graphql) ----
  const graphqlResolvers = buildGraphQLResolvers(deps);

  app.use('/graphql', createHandler({
    schema: graphqlSchema,
    rootValue: graphqlResolvers,
    context: (req) => ({
      // Simula autenticação via header
      userId: req.raw?.headers?.['x-user-id'] || 'user-demo-001',
    }),
  }));

  // ---- GRAPHQL PLAYGROUND (GET /graphql) ----
  app.get('/graphql-playground', (req, res) => {
    res.send(`<!DOCTYPE html>
<html>
<head>
  <title>FinControl GraphQL Playground</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/graphiql/3.0.9/graphiql.min.css" />
</head>
<body style="margin:0">
  <div id="graphiql" style="height:100vh"></div>
  <script crossorigin src="https://cdnjs.cloudflare.com/ajax/libs/react/18.2.0/umd/react.production.min.js"></script>
  <script crossorigin src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.2.0/umd/react-dom.production.min.js"></script>
  <script crossorigin src="https://cdnjs.cloudflare.com/ajax/libs/graphiql/3.0.9/graphiql.min.js"></script>
  <script>
    const fetcher = GraphiQL.createFetcher({
      url: '/graphql',
      headers: { 'x-user-id': 'user-demo-001' }
    });
    ReactDOM.createRoot(document.getElementById('graphiql')).render(
      React.createElement(GraphiQL, { fetcher, defaultEditorToolsVisibility: true })
    );
  </script>
</body>
</html>`);
  });

  // ---- DOCS (JSON) ----
  app.get('/api/docs', (req, res) => {
    res.json({
      name: 'FinControl API',
      version: '1.0.0',
      description: 'Sistema de Controle Financeiro Pessoal',
      architecture: {
        style: 'Monolito Modular',
        internal: 'Clean Architecture + EDA (Event-Driven Architecture)',
        communication: ['REST', 'GraphQL'],
      },
      auth: {
        info: 'Envie o header "x-user-id" com seu user ID. Default: user-demo-001',
      },
      endpoints: {
        rest: {
          base: '/api',
          transactions: {
            list:   'GET  /api/transactions?type=&category=&month=&year=&limit=',
            create: 'POST /api/transactions  { type, category, amount, description, date? }',
            delete: 'DELETE /api/transactions/:id',
          },
          summary: {
            get: 'GET  /api/summary?month=&year=',
          },
          budgets: {
            list:   'GET  /api/budgets',
            create: 'POST /api/budgets  { category, limitAmount, month, year }',
            delete: 'DELETE /api/budgets/:id',
          },
          events: {
            log: 'GET /api/events  (event log de auditoria)',
          },
        },
        graphql: {
          endpoint:    'POST /graphql',
          playground:  'GET  /graphql-playground',
        },
      },
      demo: {
        userId: 'user-demo-001',
        info: 'Dados de demonstração já foram inseridos automaticamente.',
        quickStart: [
          'GET /api/transactions',
          'GET /api/summary',
          'GET /api/budgets',
          'GET /graphql-playground  (interface visual GraphQL)',
        ],
      },
    });
  });

  app.listen(PORT, () => {
    console.log(`\n✅ Server running on http://localhost:${PORT}`);
    console.log(` REST API:      http://localhost:${PORT}/api`);
    console.log(` Docs (JSON):   http://localhost:${PORT}/api/docs\n`);
    console.log('Default user: user-demo-001 (header: x-user-id)');
    console.log('──────────────────────────────────────────────\n');
  });
}

bootstrap().catch(err => {
  console.error('Failed to start application:', err);
  process.exit(1);
});
