import { describe, it, expect } from "bun:test";
import { WEIGHTS, GRADE_BOUNDARIES, GRADE_MESSAGES } from "../src/scan/scoring/constants";
import { scoreHeaders, gradeFromScore } from "../src/scan/scoring/scoring";

describe("scoring constants", () => {
  it("has correct weights summing to 100", () => {
    const sum = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
    expect(sum).toBe(100);
    expect(WEIGHTS["Content-Security-Policy"]).toBe(30);
    expect(WEIGHTS["Strict-Transport-Security"]).toBe(25);
    expect(WEIGHTS["X-Frame-Options"]).toBe(15);
    expect(WEIGHTS["X-Content-Type-Options"]).toBe(10);
    expect(WEIGHTS["Referrer-Policy"]).toBe(10);
    expect(WEIGHTS["Permissions-Policy"]).toBe(10);
  });

  it("has correct grade boundaries", () => {
    expect(GRADE_BOUNDARIES["A+"]).toEqual({ min: 97, max: 100 });
    expect(GRADE_BOUNDARIES["F"]).toEqual({ min: 0, max: 59 });
  });

  it("has grade messages for each grade band", () => {
    expect(GRADE_MESSAGES["A+"]).toBeDefined();
    expect(GRADE_MESSAGES["F"]).toBeDefined();
  });
});

describe("scoring functions", () => {
  it("scoreHeaders returns correct total for all full", () => {
    const headers = {
      "Content-Security-Policy": "default-src 'self'; script-src 'self'; object-src 'none'",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    };
    const result = scoreHeaders(headers);
    expect(result.totalScore).toBe(100);
    expect(result.maxScore).toBe(100);
    expect(result.breakdown["Content-Security-Policy"].score).toBe(30);
    expect(result.breakdown["Strict-Transport-Security"].score).toBe(25);
  });

  it("scoreHeaders returns correct total for all missing", () => {
    const headers = {
      "Content-Security-Policy": "",
      "Strict-Transport-Security": "",
      "X-Frame-Options": "",
      "X-Content-Type-Options": "",
      "Referrer-Policy": "",
      "Permissions-Policy": "",
    };
    const result = scoreHeaders(headers);
    expect(result.totalScore).toBe(0);
  });

  it("gradeFromScore returns correct letter grades", () => {
    expect(gradeFromScore(100)).toBe("A+");
    expect(gradeFromScore(97)).toBe("A+");
    expect(gradeFromScore(96)).toBe("A");
    expect(gradeFromScore(93)).toBe("A");
    expect(gradeFromScore(92)).toBe("A-");
    expect(gradeFromScore(90)).toBe("A-");
    expect(gradeFromScore(89)).toBe("B+");
    expect(gradeFromScore(87)).toBe("B+");
    expect(gradeFromScore(86)).toBe("B");
    expect(gradeFromScore(83)).toBe("B");
    expect(gradeFromScore(82)).toBe("B-");
    expect(gradeFromScore(80)).toBe("B-");
    expect(gradeFromScore(79)).toBe("C+");
    expect(gradeFromScore(77)).toBe("C+");
    expect(gradeFromScore(76)).toBe("C");
    expect(gradeFromScore(73)).toBe("C");
    expect(gradeFromScore(72)).toBe("C-");
    expect(gradeFromScore(70)).toBe("C-");
    expect(gradeFromScore(69)).toBe("D+");
    expect(gradeFromScore(67)).toBe("D+");
    expect(gradeFromScore(66)).toBe("D");
    expect(gradeFromScore(63)).toBe("D");
    expect(gradeFromScore(62)).toBe("D-");
    expect(gradeFromScore(60)).toBe("D-");
    expect(gradeFromScore(59)).toBe("F");
    expect(gradeFromScore(0)).toBe("F");
  });
});