
import { Transaction, TransactionType, DomainError } from '../entities/Transaction.js';
import { Budget } from '../entities/Budget.js';
import {
  TransactionCreatedEvent,
  TransactionDeletedEvent,
  BudgetCreatedEvent,
  BudgetExceededEvent,
  BudgetNearLimitEvent,
} from '../events/DomainEvents.js';

// ---- TRANSACTION USE CASES ----

export class CreateTransactionUseCase {
  constructor(transactionRepo, budgetRepo, eventBus) {
    this.transactionRepo = transactionRepo;
    this.budgetRepo = budgetRepo;
    this.eventBus = eventBus;
  }

  async execute({ userId, type, category, amount, description, date }) {
    const { v4: uuidv4 } = await import('uuid');

    const transaction = new Transaction({
      id: uuidv4(),
      userId,
      type,
      category,
      amount: parseFloat(amount),
      description,
      date: date ? new Date(date) : new Date(),
    });

    await this.transactionRepo.save(transaction);

    // Dispara evento de criação
    await this.eventBus.publish(new TransactionCreatedEvent(transaction));

    // Se for uma despesa, atualiza o orçamento correspondente
    if (transaction.isExpense()) {
      const txDate = transaction.date;
      const budget = await this.budgetRepo.findByUserCategory(
        userId, category, txDate.getMonth() + 1, txDate.getFullYear()
      );

      if (budget) {
        budget.addExpense(amount);
        await this.budgetRepo.update(budget);

        if (budget.isOverLimit()) {
          await this.eventBus.publish(new BudgetExceededEvent(budget));
        } else if (budget.isNearLimit()) {
          await this.eventBus.publish(new BudgetNearLimitEvent(budget));
        }
      }
    }

    return transaction;
  }
}

export class GetTransactionsUseCase {
  constructor(transactionRepo) {
    this.transactionRepo = transactionRepo;
  }

  async execute(userId, filters = {}) {
    return this.transactionRepo.findByUserId(userId, filters);
  }
}

export class GetFinancialSummaryUseCase {
  constructor(transactionRepo) {
    this.transactionRepo = transactionRepo;
  }

  async execute(userId, filters = {}) {
    const summary = await this.transactionRepo.getSummaryByUserId(userId, filters);
    const transactions = await this.transactionRepo.findByUserId(userId, filters);

    // Calcula breakdown por categoria
    const byCategory = {};
    for (const tx of transactions) {
      if (!byCategory[tx.category]) {
        byCategory[tx.category] = { income: 0, expense: 0 };
      }
      if (tx.isIncome()) byCategory[tx.category].income += tx.amount;
      else byCategory[tx.category].expense += tx.amount;
    }

    return {
      ...summary,
      savingsRate: summary.totalIncome > 0
        ? ((summary.balance / summary.totalIncome) * 100).toFixed(2)
        : '0.00',
      byCategory,
    };
  }
}

export class DeleteTransactionUseCase {
  constructor(transactionRepo, eventBus) {
    this.transactionRepo = transactionRepo;
    this.eventBus = eventBus;
  }

  async execute(id, userId) {
    const transaction = await this.transactionRepo.findById(id);
    if (!transaction) throw new DomainError(`Transaction ${id} not found`);
    if (transaction.userId !== userId) throw new DomainError('Unauthorized');

    await this.transactionRepo.delete(id);
    await this.eventBus.publish(new TransactionDeletedEvent(id, userId));
  }
}

// ---- BUDGET USE CASES ----

export class CreateBudgetUseCase {
  constructor(budgetRepo, eventBus) {
    this.budgetRepo = budgetRepo;
    this.eventBus = eventBus;
  }

  async execute({ userId, category, limitAmount, month, year }) {
    const { v4: uuidv4 } = await import('uuid');

    // Verifica se já existe orçamento para essa categoria/mês/ano
    const existing = await this.budgetRepo.findByUserCategory(userId, category, month, year);
    if (existing) throw new DomainError(`Budget for ${category} in ${month}/${year} already exists`);

    const budget = new Budget({
      id: uuidv4(),
      userId,
      category,
      limitAmount: parseFloat(limitAmount),
      currentAmount: 0,
      month: parseInt(month),
      year: parseInt(year),
    });

    await this.budgetRepo.save(budget);
    await this.eventBus.publish(new BudgetCreatedEvent(budget));

    return budget;
  }
}

export class GetBudgetsUseCase {
  constructor(budgetRepo) {
    this.budgetRepo = budgetRepo;
  }

  async execute(userId) {
    return this.budgetRepo.findByUserId(userId);
  }
}

export class DeleteBudgetUseCase {
  constructor(budgetRepo) {
    this.budgetRepo = budgetRepo;
  }

  async execute(id, userId) {
    const budget = await this.budgetRepo.findById(id);
    if (!budget) throw new DomainError(`Budget ${id} not found`);
    if (budget.userId !== userId) throw new DomainError('Unauthorized');
    await this.budgetRepo.delete(id);
  }
}
