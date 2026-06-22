import type { Strategy } from "./base.js";

const strategies = new Map<string, Strategy>();

export function registerStrategy(strategy: Strategy): void {
  strategies.set(strategy.name, strategy);
}

export function getStrategy(name: string): Strategy {
  const strategy = strategies.get(name);
  if (!strategy) {
    const available = [...strategies.keys()].join(", ");
    throw new Error(
      `Strategy "${name}" not found. Available: ${available || "none"}`,
    );
  }
  return strategy;
}

export function listStrategies(): Strategy[] {
  return [...strategies.values()];
}
