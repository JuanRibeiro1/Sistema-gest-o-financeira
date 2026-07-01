
import { TransactionRepository } from '../../domain/repositories/index.js';
import { Transaction } from '../../domain/entities/Transaction.js';
import { dbRun } from '../database/Database.js';

export class SQLiteTransactionRepository extends TransactionRepository {
  #db;

  constructor(db) {
    super();
    this.#db = db;
  }

  async save(transaction) {
    const obj = transaction.toPlainObject();
    dbRun(this.#db,
      `INSERT OR REPLACE INTO transactions
        (id, user_id, type, category, amount, description, date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [obj.id, obj.userId, obj.type, obj.category, obj.amount, obj.description,
       obj.date, obj.createdAt, obj.updatedAt]
    );
    return transaction;
  }

  async findById(id) {
    const result = this.#db.exec(
      `SELECT * FROM transactions WHERE id = ?`, [id]
    );
    if (!result[0] || !result[0].values.length) return null;
    return this.#rowToTransaction(result[0].columns, result[0].values[0]);
  }

  async findByUserId(userId, filters = {}) {
    let sql = `SELECT * FROM transactions WHERE user_id = ?`;
    const params = [userId];

    if (filters.type) {
      sql += ` AND type = ?`;
      params.push(filters.type);
    }
    if (filters.category) {
      sql += ` AND category = ?`;
      params.push(filters.category);
    }
    if (filters.startDate) {
      sql += ` AND date >= ?`;
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      sql += ` AND date <= ?`;
      params.push(filters.endDate);
    }
    if (filters.month && filters.year) {
      // SQLite date substring trick
      sql += ` AND strftime('%Y-%m', date) = ?`;
      params.push(`${filters.year}-${String(filters.month).padStart(2, '0')}`);
    }

    sql += ` ORDER BY date DESC`;

    if (filters.limit) {
      sql += ` LIMIT ?`;
      params.push(filters.limit);
    }

    const result = this.#db.exec(sql, params);
    if (!result[0]) return [];
    return result[0].values.map(row => this.#rowToTransaction(result[0].columns, row));
  }

  async delete(id) {
    dbRun(this.#db, `DELETE FROM transactions WHERE id = ?`, [id]);
  }

  async getSummaryByUserId(userId, filters = {}) {
    let sql = `
      SELECT
        SUM(CASE WHEN type = 'INCOME'  THEN amount ELSE 0 END) as total_income,
        SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) as total_expense,
        COUNT(*) as count
      FROM transactions
      WHERE user_id = ?
    `;
    const params = [userId];

    if (filters.month && filters.year) {
      sql += ` AND strftime('%Y-%m', date) = ?`;
      params.push(`${filters.year}-${String(filters.month).padStart(2, '0')}`);
    }

    const result = this.#db.exec(sql, params);
    if (!result[0] || !result[0].values.length) {
      return { totalIncome: 0, totalExpense: 0, balance: 0, count: 0 };
    }

    const [totalIncome, totalExpense, count] = result[0].values[0];
    const income = totalIncome || 0;
    const expense = totalExpense || 0;

    return {
      totalIncome: income,
      totalExpense: expense,
      balance: income - expense,
      count: count || 0,
    };
  }

  #rowToTransaction(columns, values) {
    const row = Object.fromEntries(columns.map((col, i) => [col, values[i]]));
    return new Transaction({
      id: row.id,
      userId: row.user_id,
      type: row.type,
      category: row.category,
      amount: row.amount,
      description: row.description,
      date: new Date(row.date),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }
}
