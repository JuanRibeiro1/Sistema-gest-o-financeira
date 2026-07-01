// ============================================================
// DOMAIN EVENTS - EDA (Event-Driven Architecture)
// Eventos de domínio que disparam reações no sistema
// ============================================================

export class DomainEvent {
  constructor(eventName, payload) {
    this.eventId = crypto.randomUUID();
    this.eventName = eventName;
    this.payload = payload;
    this.occurredAt = new Date().toISOString();
  }
}

// --- Transaction Events ---
export class TransactionCreatedEvent extends DomainEvent {
  constructor(transaction) {
    super('transaction.created', transaction.toPlainObject());
  }
}

export class TransactionDeletedEvent extends DomainEvent {
  constructor(transactionId, userId) {
    super('transaction.deleted', { transactionId, userId });
  }
}

// --- Budget Events ---
export class BudgetCreatedEvent extends DomainEvent {
  constructor(budget) {
    super('budget.created', budget.toPlainObject());
  }
}

export class BudgetExceededEvent extends DomainEvent {
  constructor(budget) {
    super('budget.exceeded', {
      ...budget.toPlainObject(),
      message: `Budget for ${budget.category} has been exceeded! Spent: ${budget.currentAmount.toFixed(2)} / Limit: ${budget.limitAmount.toFixed(2)}`,
    });
  }
}

export class BudgetNearLimitEvent extends DomainEvent {
  constructor(budget) {
    super('budget.near_limit', {
      ...budget.toPlainObject(),
      message: `Budget for ${budget.category} is at ${budget.getUsagePercentage().toFixed(1)}% of the limit!`,
    });
  }
}
