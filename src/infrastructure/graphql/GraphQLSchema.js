
import { buildSchema } from 'graphql';
import {
  CreateTransactionUseCase,
  GetTransactionsUseCase,
  GetFinancialSummaryUseCase,
  DeleteTransactionUseCase,
  CreateBudgetUseCase,
  GetBudgetsUseCase,
  DeleteBudgetUseCase,
} from '../../domain/use-cases/index.js';

// ---- SCHEMA ----
export const graphqlSchema = buildSchema(`
  enum TransactionType {
    INCOME
    EXPENSE
  }

  enum TransactionCategory {
    SALARY
    FOOD
    TRANSPORT
    HEALTH
    EDUCATION
    ENTERTAINMENT
    HOUSING
    INVESTMENT
    OTHER
  }

  type Transaction {
    id:          String!
    userId:      String!
    type:        TransactionType!
    category:    TransactionCategory!
    amount:      Float!
    description: String!
    date:        String!
    createdAt:   String!
    updatedAt:   String!
  }

  type Budget {
    id:               String!
    userId:           String!
    category:         TransactionCategory!
    limitAmount:      Float!
    currentAmount:    Float!
    usagePercentage:  Float!
    remainingAmount:  Float!
    isOverLimit:      Boolean!
    month:            Int!
    year:             Int!
    createdAt:        String!
    updatedAt:        String!
  }

  type CategoryBreakdown {
    income:  Float!
    expense: Float!
  }

  type FinancialSummary {
    totalIncome:  Float!
    totalExpense: Float!
    balance:      Float!
    count:        Int!
    savingsRate:  String!
  }

  type TransactionList {
    data:  [Transaction!]!
    count: Int!
  }

  type BudgetList {
    data:  [Budget!]!
    count: Int!
  }

  type DeleteResult {
    success: Boolean!
    message: String!
  }

  input CreateTransactionInput {
    type:        TransactionType!
    category:    TransactionCategory!
    amount:      Float!
    description: String!
    date:        String
  }

  input CreateBudgetInput {
    category:    TransactionCategory!
    limitAmount: Float!
    month:       Int!
    year:        Int!
  }

  input TransactionFilters {
    type:      TransactionType
    category:  TransactionCategory
    month:     Int
    year:      Int
    startDate: String
    endDate:   String
    limit:     Int
  }

  input SummaryFilters {
    month: Int
    year:  Int
  }

  type Query {
    "Lista transações com filtros opcionais"
    transactions(filters: TransactionFilters): TransactionList!

    "Resumo financeiro do usuário"
    summary(filters: SummaryFilters): FinancialSummary!

    "Lista orçamentos do usuário"
    budgets: BudgetList!

    "Busca uma transação por ID"
    transaction(id: String!): Transaction
  }

  type Mutation {
    "Cria uma nova transação"
    createTransaction(input: CreateTransactionInput!): Transaction!

    "Remove uma transação"
    deleteTransaction(id: String!): DeleteResult!

    "Cria um orçamento mensal"
    createBudget(input: CreateBudgetInput!): Budget!

    "Remove um orçamento"
    deleteBudget(id: String!): DeleteResult!
  }
`);

// ---- RESOLVERS ----
export function buildGraphQLResolvers({ transactionRepo, budgetRepo, eventBus }) {
  const createTransaction = new CreateTransactionUseCase(transactionRepo, budgetRepo, eventBus);
  const getTransactions   = new GetTransactionsUseCase(transactionRepo);
  const getSummary        = new GetFinancialSummaryUseCase(transactionRepo);
  const deleteTransaction = new DeleteTransactionUseCase(transactionRepo, eventBus);
  const createBudget      = new CreateBudgetUseCase(budgetRepo, eventBus);
  const getBudgets        = new GetBudgetsUseCase(budgetRepo);
  const deleteBudget      = new DeleteBudgetUseCase(budgetRepo);

  return {
    // ---- QUERIES ----

    transactions: async ({ filters = {} }, context) => {
      const userId = context.userId;
      const txList = await getTransactions.execute(userId, filters);
      return {
        data:  txList.map(t => t.toPlainObject()),
        count: txList.length,
      };
    },

    summary: async ({ filters = {} }, context) => {
      const userId = context.userId;
      return getSummary.execute(userId, filters);
    },

    budgets: async (_, context) => {
      const userId = context.userId;
      const budgetList = await getBudgets.execute(userId);
      return {
        data:  budgetList.map(b => b.toPlainObject()),
        count: budgetList.length,
      };
    },

    transaction: async ({ id }, context) => {
      const txList = await getTransactions.execute(context.userId);
      const tx = txList.find(t => t.id === id);
      return tx ? tx.toPlainObject() : null;
    },

    // ---- MUTATIONS ----

    createTransaction: async ({ input }, context) => {
      const tx = await createTransaction.execute({ userId: context.userId, ...input });
      return tx.toPlainObject();
    },

    deleteTransaction: async ({ id }, context) => {
      try {
        await deleteTransaction.execute(id, context.userId);
        return { success: true, message: `Transaction ${id} deleted` };
      } catch (err) {
        return { success: false, message: err.message };
      }
    },

    createBudget: async ({ input }, context) => {
      const budget = await createBudget.execute({ userId: context.userId, ...input });
      return budget.toPlainObject();
    },

    deleteBudget: async ({ id }, context) => {
      try {
        await deleteBudget.execute(id, context.userId);
        return { success: true, message: `Budget ${id} deleted` };
      } catch (err) {
        return { success: false, message: err.message };
      }
    },
  };
}
