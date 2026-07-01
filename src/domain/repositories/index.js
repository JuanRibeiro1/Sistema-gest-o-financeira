
export class TransactionRepository {
  /** @returns {Promise<Transaction>} */
  async save(transaction) { throw new Error('Not implemented'); }

  /** @returns {Promise<Transaction|null>} */
  async findById(id) { throw new Error('Not implemented'); }

  /** @returns {Promise<Transaction[]>} */
  async findByUserId(userId, filters = {}) { throw new Error('Not implemented'); }

  /** @returns {Promise<void>} */
  async delete(id) { throw new Error('Not implemented'); }

  /** @returns {Promise<{totalIncome, totalExpense, balance}>} */
  async getSummaryByUserId(userId, filters = {}) { throw new Error('Not implemented'); }
}

export class BudgetRepository {
  /** @returns {Promise<Budget>} */
  async save(budget) { throw new Error('Not implemented'); }

  /** @returns {Promise<Budget|null>} */
  async findById(id) { throw new Error('Not implemented'); }

  /** @returns {Promise<Budget[]>} */
  async findByUserId(userId) { throw new Error('Not implemented'); }

  /** @returns {Promise<Budget|null>} */
  async findByUserCategory(userId, category, month, year) { throw new Error('Not implemented'); }

  /** @returns {Promise<void>} */
  async update(budget) { throw new Error('Not implemented'); }

  /** @returns {Promise<void>} */
  async delete(id) { throw new Error('Not implemented'); }
}
