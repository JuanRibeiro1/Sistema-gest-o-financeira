
import { dbRun } from '../database/Database.js';

export class EventLogHandler {
  #db;

  constructor(db) {
    this.#db = db;
  }

  handle(event) {
    try {
      dbRun(this.#db,
        `INSERT INTO event_log (event_id, event_name, payload, occurred_at)
         VALUES (?, ?, ?, ?)`,
        [event.eventId, event.eventName, JSON.stringify(event.payload), event.occurredAt]
      );
      console.log(`[EventLog] Persisted: ${event.eventName}`);
    } catch (err) {
      console.error('[EventLog] Failed to persist event:', err.message);
    }
  }
}

export class BudgetAlertHandler {
  handle(event) {
    if (event.eventName === 'budget.exceeded') {
      console.warn(`⚠️  [ALERT] BUDGET EXCEEDED: ${event.payload.message}`);
    } else if (event.eventName === 'budget.near_limit') {
      console.warn(`⚠️  [ALERT] BUDGET NEAR LIMIT: ${event.payload.message}`);
    }
  }
}

export function registerEventHandlers(eventBus, db) {
  const logHandler = new EventLogHandler(db);
  const alertHandler = new BudgetAlertHandler();

  // Handler universal para logging (wildcard)
  eventBus.subscribe('*', (event) => logHandler.handle(event));

  // Handlers específicos para alertas de orçamento
  eventBus.subscribe('budget.exceeded', (event) => alertHandler.handle(event));
  eventBus.subscribe('budget.near_limit', (event) => alertHandler.handle(event));

  console.log('[EventHandlers] All handlers registered');
}
