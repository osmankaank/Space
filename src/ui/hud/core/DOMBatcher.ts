// ============================================================================
// DOMBatcher - Batched DOM update queue system
// ============================================================================

/**
 * DOMBatcher optimizes DOM updates by batching multiple writes into a single frame.
 * This prevents layout thrashing and reduces browser reflows/repaints.
 * 
 * Usage:
 *   batcher.queueWrite(() => element.textContent = 'value');
 *   batcher.flush(); // Execute all queued writes in one requestAnimationFrame
 */
export class DOMBatcher {
  private writeQueue: Array<() => void> = [];
  private isFlushScheduled: boolean = false;

  /**
   * Queue a DOM write operation for batched execution.
   * @param fn - Function containing DOM modification logic
   */
  queueWrite(fn: () => void): void {
    this.writeQueue.push(fn);
  }

  /**
   * Execute all queued DOM writes in a single animation frame.
   * Automatically uses requestAnimationFrame for optimal timing.
   */
  flush(): void {
    if (this.writeQueue.length === 0) {
      return;
    }

    if (!this.isFlushScheduled) {
      this.isFlushScheduled = true;
      requestAnimationFrame(() => {
        this.executeBatch();
        this.isFlushScheduled = false;
      });
    }
  }

  /**
   * Immediately execute all queued writes without waiting for next frame.
   * Use sparingly - prefer flush() for better performance.
   */
  flushImmediate(): void {
    this.executeBatch();
  }

  /**
   * Execute all writes in the queue.
   */
  private executeBatch(): void {
    const queue = this.writeQueue.slice();
    this.writeQueue.length = 0;

    for (const fn of queue) {
      try {
        fn();
      } catch (error) {
        console.error('DOMBatcher: Error executing write operation:', error);
      }
    }
  }

  /**
   * Clear all pending write operations.
   */
  clear(): void {
    this.writeQueue.length = 0;
  }

  /**
   * Get the number of pending write operations.
   */
  getPendingCount(): number {
    return this.writeQueue.length;
  }
}
