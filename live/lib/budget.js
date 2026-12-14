// ElevenLabs credits guard: estimate before speaking, hard stop at the session limit.
function rateFor(model) {
  return /flash|turbo|conversational/i.test(String(model || "")) ? 0.5 : 1;
}
function estimateCredits(text, model) {
  return Math.ceil(String(text || "").length * rateFor(model));
}
class Budget {
  constructor(limit) {
    this.limit = Math.max(0, Number(limit) || 0);
    this.spent = 0;
  }
  left() { return this.limit - this.spent; }
  canSpend(n) { return n <= this.left(); }
  spend(n) {
    if (!this.canSpend(n)) throw new Error("ElevenLabs budget used up (this session's limit)");
    this.spent += n;
  }
}
module.exports = { Budget, estimateCredits, rateFor };
