
export const TransactionType = Object.freeze({
  INCOME: 'INCOME',
  EXPENSE: 'EXPENSE',
});

export const TransactionCategory = Object.freeze({
  SALARY: 'SALARY',
  FOOD: 'FOOD',
  TRANSPORT: 'TRANSPORT',
  HEALTH: 'HEALTH',
  EDUCATION: 'EDUCATION',
  ENTERTAINMENT: 'ENTERTAINMENT',
  HOUSING: 'HOUSING',
  INVESTMENT: 'INVESTMENT',
  OTHER: 'OTHER',
});

export class Transaction {
  constructor({ id, userId, type, category, amount, description, date, createdAt, updatedAt }) {
    this.id = id;
    this.userId = userId;
    this.type = type;
    this.category = category;
    this.amount = amount;
    this.description = description;
    this.date = date instanceof Date ? date : new Date(date);
    this.createdAt = createdAt instanceof Date ? createdAt : new Date(createdAt || Date.now());
    this.updatedAt = updatedAt instanceof Date ? updatedAt : new Date(updatedAt || Date.now());

    this.#validate();
  }

  #validate() {
    if (!this.id) throw new DomainError('Transaction must have an id');
    if (!this.userId) throw new DomainError('Transaction must have a userId');
    if (!Object.values(TransactionType).includes(this.type))
      throw new DomainError(`Invalid transaction type: ${this.type}`);
    if (!Object.values(TransactionCategory).includes(this.category))
      throw new DomainError(`Invalid category: ${this.category}`);
    if (typeof this.amount !== 'number' || this.amount <= 0)
      throw new DomainError('Amount must be a positive number');
    if (!this.description || this.description.trim().length === 0)
      throw new DomainError('Description is required');
    if (!(this.date instanceof Date) || isNaN(this.date))
      throw new DomainError('Date must be a valid date');
  }

  isIncome() {
    return this.type === TransactionType.INCOME;
  }

  isExpense() {
    return this.type === TransactionType.EXPENSE;
  }

  getSignedAmount() {
    return this.isIncome() ? this.amount : -this.amount;
  }

  toPlainObject() {
    return {
      id: this.id,
      userId: this.userId,
      type: this.type,
      category: this.category,
      amount: this.amount,
      description: this.description,
      date: this.date.toISOString(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}

export class DomainError extends Error {
  constructor(message) {
    super(message);
    this.name = 'DomainError';
  }
}
