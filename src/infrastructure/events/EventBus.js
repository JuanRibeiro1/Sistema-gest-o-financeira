
export class EventBus {
  #handlers = new Map();
  #eventLog = [];

  /**
   * Registra um handler para um tipo de evento
   * @param {string} eventName
   * @param {Function} handler
   */
  subscribe(eventName, handler) {
    if (!this.#handlers.has(eventName)) {
      this.#handlers.set(eventName, []);
    }
    this.#handlers.get(eventName).push(handler);
    console.log(`[EventBus] Handler registered for: ${eventName}`);
  }

  /**
   * Publica um evento para todos os handlers registrados
   * @param {DomainEvent} event
   */
  async publish(event) {
    const { eventName, eventId, occurredAt, payload } = event;
    
    // Registra o evento no log interno
    this.#eventLog.push({
      eventId,
      eventName,
      occurredAt,
      payload,
    });

    console.log(`[EventBus] Publishing: ${eventName} (${eventId})`);

    const handlers = this.#handlers.get(eventName) || [];
    const wildcardHandlers = this.#handlers.get('*') || [];
    const allHandlers = [...handlers, ...wildcardHandlers];

    if (allHandlers.length === 0) {
      console.log(`[EventBus] No handlers for: ${eventName}`);
      return;
    }

    // Executa handlers de forma assíncrona e paralela
    await Promise.allSettled(
      allHandlers.map(handler =>
        Promise.resolve().then(() => handler(event)).catch(err =>
          console.error(`[EventBus] Handler error for ${eventName}:`, err.message)
        )
      )
    );
  }

  getEventLog() {
    return [...this.#eventLog];
  }

  clear() {
    this.#handlers.clear();
    this.#eventLog = [];
  }
}

// Singleton
export const eventBus = new EventBus();
