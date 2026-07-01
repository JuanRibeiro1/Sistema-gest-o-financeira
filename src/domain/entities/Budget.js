
import { DomainError, TransactionCategory } from './Transaction.js';

export class Budget {
  constructor({ id, userId, category, limitAmount, currentAmount = 0, month, year, createdAt, updatedAt }) {
    this.id = id;
    this.userId = userId;
    this.category = category;
    this.limitAmount = limitAmount;
    this.currentAmount = currentAmount;
    this.month = month;
    this.year = year;
    this.createdAt = createdAt instanceof Date ? createdAt : new Date(createdAt || Date.now());
    this.updatedAt = updatedAt instanceof Date ? updatedAt : new Date(updatedAt || Date.now());

    this.#validate();
  }

  #validate() {
    if (!this.id) throw new DomainError('Budget must have an id');
    if (!this.userId) throw new DomainError('Budget must have a userId');
    if (!Object.values(TransactionCategory).includes(this.category))
      throw new DomainError(`Invalid category: ${this.category}`);
    if (typeof this.limitAmount !== 'number' || this.limitAmount <= 0)
      throw new DomainError('Limit amount must be a positive number');
    if (!Number.isInteger(this.month) || this.month < 1 || this.month > 12)
      throw new DomainError('Month must be between 1 and 12');
    if (!Number.isInteger(this.year) || this.year < 2000)
      throw new DomainError('Invalid year');
  }

  // --- Domain behavior ---

  getUsagePercentage() {
    return (this.currentAmount / this.limitAmount) * 100;
  }

  getRemainingAmount() {
    return this.limitAmount - this.currentAmount;
  }

  isOverLimit() {
    return this.currentAmount > this.limitAmount;
  }

  isNearLimit(threshold = 0.8) {
    return this.getUsagePercentage() >= threshold * 100;
  }

  addExpense(amount) {
    if (typeof amount !== 'number' || amount <= 0)
      throw new DomainError('Expense amount must be positive');
    this.currentAmount += amount;
    this.updatedAt = new Date();
    return this;
  }

  toPlainObject() {
    return {
      id: this.id,
      userId: this.userId,
      category: this.category,
      limitAmount: this.limitAmount,
      currentAmount: this.currentAmount,
      usagePercentage: Math.round(this.getUsagePercentage() * 100) / 100,
      remainingAmount: this.getRemainingAmount(),
      isOverLimit: this.isOverLimit(),
      month: this.month,
      year: this.year,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
