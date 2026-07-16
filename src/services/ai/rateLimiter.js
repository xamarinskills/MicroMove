// src/services/ai/rateLimiter.js
// Token-bucket style rate limiter for GLM API calls

import { AI_CONFIG } from '../../config/aiConfig.js';

class RateLimiter {
  constructor(maxPerSecond, maxPerMinute) {
    this.maxPerSecond = maxPerSecond;
    this.maxPerMinute = maxPerMinute;
    // Timestamps of recent requests
    this.secondWindow = [];  // Last 1 second
    this.minuteWindow = [];  // Last 60 seconds
  }

  /**
   * Wait until a request slot is available.
   * Checks both the per-second and per-minute windows.
   * Sleeps in 100ms increments until both windows have capacity.
   */
  async waitForSlot() {
    while (true) {
      const now = Date.now();
      this.cleanup(now);

      const secondCount = this.secondWindow.length;
      const minuteCount = this.minuteWindow.length;

      if (secondCount < this.maxPerSecond && minuteCount < this.maxPerMinute) {
        // Slot available — record this request and proceed
        this.secondWindow.push(now);
        this.minuteWindow.push(now);
        return;
      }

      // Determine how long to wait
      let waitMs = 100; // Default backoff increment

      if (secondCount >= this.maxPerSecond && this.secondWindow.length > 0) {
        // Wait until the oldest entry in the second window expires
        const oldestSecond = this.secondWindow[0];
        waitMs = Math.max(waitMs, oldestSecond + 1000 - now + 10);
      }

      if (minuteCount >= this.maxPerMinute && this.minuteWindow.length > 0) {
        // Wait until the oldest entry in the minute window expires
        const oldestMinute = this.minuteWindow[0];
        waitMs = Math.max(waitMs, oldestMinute + 60000 - now + 10);
      }

      await this._sleep(Math.min(waitMs, 1000)); // Cap single sleep at 1s
    }
  }

  /**
   * Remove timestamps that have fallen outside the relevant windows.
   */
  cleanup(now = Date.now()) {
    const oneSecondAgo = now - 1000;
    const oneMinuteAgo = now - 60000;

    this.secondWindow = this.secondWindow.filter(t => t > oneSecondAgo);
    this.minuteWindow = this.minuteWindow.filter(t => t > oneMinuteAgo);
  }

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Singleton instance using values from central config
export const rateLimiter = new RateLimiter(
  AI_CONFIG.rateLimit.maxRequestsPerSecond,
  AI_CONFIG.rateLimit.maxRequestsPerMinute,
);
