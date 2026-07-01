
import { BudgetRepository } from '../../domain/repositories/index.js';
import { Budget } from '../../domain/entities/Budget.js';
import { dbRun } from '../database/Database.js';

export class SQLiteBudgetRepository extends BudgetRepository {
  #db;

  constructor(db) {
    super();
    this.#db = db;
  }

  async save(budget) {
    const obj = budget.toPlainObject();
    dbRun(this.#db,
      `INSERT OR REPLACE INTO budgets
        (id, user_id, category, limit_amount, current_amount, month, year, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [obj.id, obj.userId, obj.category, obj.limitAmount, obj.currentAmount,
       obj.month, obj.year, obj.createdAt, obj.updatedAt]
    );
    return budget;
  }

  async findById(id) {
    const result = this.#db.exec(`SELECT * FROM budgets WHERE id = ?`, [id]);
    if (!result[0] || !result[0].values.length) return null;
    return this.#rowToBudget(result[0].columns, result[0].values[0]);
  }

  async findByUserId(userId) {
    const result = this.#db.exec(
      `SELECT * FROM budgets WHERE user_id = ? ORDER BY year DESC, month DESC`,
      [userId]
    );
    if (!result[0]) return [];
    return result[0].values.map(row => this.#rowToBudget(result[0].columns, row));
  }

  async findByUserCategory(userId, category, month, year) {
    const result = this.#db.exec(
      `SELECT * FROM budgets WHERE user_id = ? AND category = ? AND month = ? AND year = ?`,
      [userId, category, month, year]
    );
    if (!result[0] || !result[0].values.length) return null;
    return this.#rowToBudget(result[0].columns, result[0].values[0]);
  }

  async update(budget) {
    const obj = budget.toPlainObject();
    dbRun(this.#db,
      `UPDATE budgets SET
        limit_amount = ?, current_amount = ?, updated_at = ?
       WHERE id = ?`,
      [obj.limitAmount, obj.currentAmount, obj.updatedAt, obj.id]
    );
    return budget;
  }

  async delete(id) {
    dbRun(this.#db, `DELETE FROM budgets WHERE id = ?`, [id]);
  }

  #rowToBudget(columns, values) {
    const row = Object.fromEntries(columns.map((col, i) => [col, values[i]]));
    return new Budget({
      id: row.id,
      userId: row.user_id,
      category: row.category,
      limitAmount: row.limit_amount,
      currentAmount: row.current_amount,
      month: row.month,
      year: row.year,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }
}
