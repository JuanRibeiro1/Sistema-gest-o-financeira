
import { Router } from 'express';
import {
  CreateTransactionUseCase,
  GetTransactionsUseCase,
  GetFinancialSummaryUseCase,
  DeleteTransactionUseCase,
  CreateBudgetUseCase,
  GetBudgetsUseCase,
  DeleteBudgetUseCase,
} from '../../domain/use-cases/index.js';
import { DomainError } from '../../domain/entities/Transaction.js';

// Helper: extrai userId do header (simulação simples de auth)
function getUserId(req) {
  return req.headers['x-user-id'] || 'user-demo-001';
}

function handleError(res, err) {
  if (err instanceof DomainError) {
    return res.status(400).json({ error: err.message });
  }
  console.error('[REST] Unhandled error:', err);
  return res.status(500).json({ error: 'Internal server error' });
}

export function buildRestRouter({ transactionRepo, budgetRepo, eventBus }) {
  const router = Router();

  const createTransaction = new CreateTransactionUseCase(transactionRepo, budgetRepo, eventBus);
  const getTransactions   = new GetTransactionsUseCase(transactionRepo);
  const getSummary        = new GetFinancialSummaryUseCase(transactionRepo);
  const deleteTransaction = new DeleteTransactionUseCase(transactionRepo, eventBus);
  const createBudget      = new CreateBudgetUseCase(budgetRepo, eventBus);
  const getBudgets        = new GetBudgetsUseCase(budgetRepo);
  const deleteBudget      = new DeleteBudgetUseCase(budgetRepo);

  // ---- TRANSACTIONS ----

  /**
   * @route GET /api/transactions
   * @query type, category, startDate, endDate, month, year, limit
   */
  router.get('/transactions', async (req, res) => {
    try {
      const userId = getUserId(req);
      const filters = {
        type:      req.query.type,
        category:  req.query.category,
        startDate: req.query.startDate,
        endDate:   req.query.endDate,
        month:     req.query.month ? parseInt(req.query.month) : undefined,
        year:      req.query.year  ? parseInt(req.query.year)  : undefined,
        limit:     req.query.limit ? parseInt(req.query.limit) : undefined,
      };

      // Remove undefined keys
      Object.keys(filters).forEach(k => filters[k] === undefined && delete filters[k]);

      const transactions = await getTransactions.execute(userId, filters);
      res.json({
        data: transactions.map(t => t.toPlainObject()),
        meta: { count: transactions.length },
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * @route POST /api/transactions
   * @body { type, category, amount, description, date? }
   */
  router.post('/transactions', async (req, res) => {
    try {
      const userId = getUserId(req);
      const { type, category, amount, description, date } = req.body;

      if (!type || !category || !amount || !description) {
        return res.status(400).json({ error: 'type, category, amount, description are required' });
      }

      const transaction = await createTransaction.execute({
        userId, type, category, amount, description, date,
      });

      res.status(201).json({ data: transaction.toPlainObject() });
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * @route DELETE /api/transactions/:id
   */
  router.delete('/transactions/:id', async (req, res) => {
    try {
      const userId = getUserId(req);
      await deleteTransaction.execute(req.params.id, userId);
      res.status(204).send();
    } catch (err) {
      handleError(res, err);
    }
  });

  // ---- SUMMARY ----

  /**
   * @route GET /api/summary
   * @query month, year
   */
  router.get('/summary', async (req, res) => {
    try {
      const userId = getUserId(req);
      const filters = {};
      if (req.query.month) filters.month = parseInt(req.query.month);
      if (req.query.year)  filters.year  = parseInt(req.query.year);

      const summary = await getSummary.execute(userId, filters);
      res.json({ data: summary });
    } catch (err) {
      handleError(res, err);
    }
  });

  // ---- BUDGETS ----

  /**
   * @route GET /api/budgets
   */
  router.get('/budgets', async (req, res) => {
    try {
      const userId = getUserId(req);
      const budgets = await getBudgets.execute(userId);
      res.json({
        data: budgets.map(b => b.toPlainObject()),
        meta: { count: budgets.length },
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * @route POST /api/budgets
   * @body { category, limitAmount, month, year }
   */
  router.post('/budgets', async (req, res) => {
    try {
      const userId = getUserId(req);
      const { category, limitAmount, month, year } = req.body;

      if (!category || !limitAmount || !month || !year) {
        return res.status(400).json({ error: 'category, limitAmount, month, year are required' });
      }

      const budget = await createBudget.execute({ userId, category, limitAmount, month, year });
      res.status(201).json({ data: budget.toPlainObject() });
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * @route DELETE /api/budgets/:id
   */
  router.delete('/budgets/:id', async (req, res) => {
    try {
      const userId = getUserId(req);
      await deleteBudget.execute(req.params.id, userId);
      res.status(204).send();
    } catch (err) {
      handleError(res, err);
    }
  });

  // ---- EVENT LOG (auditoria) ----

  /**
   * @route GET /api/events
   */
  router.get('/events', async (req, res) => {
    try {
      const events = eventBus.getEventLog();
      res.json({ data: events, meta: { count: events.length } });
    } catch (err) {
      handleError(res, err);
    }
  });

  return router;
}
