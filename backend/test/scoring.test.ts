import { describe, it, expect } from "bun:test";
import { WEIGHTS, GRADE_BOUNDARIES, CAT_MESSAGES } from "../src/scan/scoring/constants";
import { scoreHeaders, gradeFromScore } from "../src/scan/scoring/scoring";
import { evaluateCSP, evaluateHSTS, evaluateXFrameOptions, evaluateXContentTypeOptions, evaluateReferrerPolicy, evaluatePermissionsPolicy } from "../src/scan/scoring/criteria";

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

  it("has cat messages for each grade band", () => {
    expect(CAT_MESSAGES["A+"]).toBeDefined();
    expect(CAT_MESSAGES["F"]).toBeDefined();
  });
});

describe("header evaluators", () => {
  describe("evaluateCSP", () => {
    it("returns full credit for strong CSP", () => {
      const result = evaluateCSP("default-src 'self'; script-src 'self'; object-src 'none'");
      expect(result.status).toBe("full");
      expect(result.score).toBe(30);
    });

    it("returns partial credit for CSP with unsafe-inline", () => {
      const result = evaluateCSP("default-src 'self'; script-src 'self' 'unsafe-inline'");
      expect(result.status).toBe("partial");
      expect(result.score).toBe(15);
    });

    it("returns partial credit for CSP with wildcards", () => {
      const result = evaluateCSP("default-src *; script-src *");
      expect(result.status).toBe("partial");
      expect(result.score).toBe(15);
    });

    it("returns zero for missing CSP", () => {
      const result = evaluateCSP("");
      expect(result.status).toBe("zero");
      expect(result.score).toBe(0);
    });
  });

  describe("evaluateHSTS", () => {
    it("returns full credit for HSTS with max-age >= 1yr + includeSubDomains + preload", () => {
      const result = evaluateHSTS("max-age=31536000; includeSubDomains; preload");
      expect(result.status).toBe("full");
      expect(result.score).toBe(25);
    });

    it("returns partial credit for HSTS with max-age >= 1yr but missing preload", () => {
      const result = evaluateHSTS("max-age=31536000; includeSubDomains");
      expect(result.status).toBe("partial");
      expect(result.score).toBe(20);
    });

    it("returns partial credit for HSTS with max-age >= 1yr but missing includeSubDomains", () => {
      const result = evaluateHSTS("max-age=31536000; preload");
      expect(result.status).toBe("partial");
      expect(result.score).toBe(20);
    });

    it("returns zero for max-age < 1 year", () => {
      const result = evaluateHSTS("max-age=300; includeSubDomains; preload");
      expect(result.status).toBe("zero");
      expect(result.score).toBe(0);
    });

    it("returns zero for missing HSTS", () => {
      const result = evaluateHSTS("");
      expect(result.status).toBe("zero");
      expect(result.score).toBe(0);
    });
  });

  describe("evaluateXFrameOptions", () => {
    it("returns full credit for DENY", () => {
      const result = evaluateXFrameOptions("DENY");
      expect(result.status).toBe("full");
      expect(result.score).toBe(15);
    });

    it("returns full credit for SAMEORIGIN", () => {
      const result = evaluateXFrameOptions("SAMEORIGIN");
      expect(result.status).toBe("full");
      expect(result.score).toBe(15);
    });

    it("returns partial credit for ALLOW-FROM (deprecated)", () => {
      const result = evaluateXFrameOptions("ALLOW-FROM https://example.com");
      expect(result.status).toBe("partial");
      expect(result.score).toBe(7);
    });

    it("returns zero for missing", () => {
      const result = evaluateXFrameOptions("");
      expect(result.status).toBe("zero");
      expect(result.score).toBe(0);
    });
  });

  describe("evaluateXContentTypeOptions", () => {
    it("returns full credit for nosniff", () => {
      const result = evaluateXContentTypeOptions("nosniff");
      expect(result.status).toBe("full");
      expect(result.score).toBe(10);
    });

    it("returns zero for missing", () => {
      const result = evaluateXContentTypeOptions("");
      expect(result.status).toBe("zero");
      expect(result.score).toBe(0);
    });
  });

  describe("evaluateReferrerPolicy", () => {
    it("returns full credit for strict-origin-when-cross-origin", () => {
      const result = evaluateReferrerPolicy("strict-origin-when-cross-origin");
      expect(result.status).toBe("full");
      expect(result.score).toBe(10);
    });

    it("returns full credit for no-referrer (stricter)", () => {
      const result = evaluateReferrerPolicy("no-referrer");
      expect(result.status).toBe("full");
      expect(result.score).toBe(10);
    });

    it("returns partial credit for origin-when-cross-origin", () => {
      const result = evaluateReferrerPolicy("origin-when-cross-origin");
      expect(result.status).toBe("partial");
      expect(result.score).toBe(5);
    });

    it("returns partial credit for no-referrer-when-downgrade", () => {
      const result = evaluateReferrerPolicy("no-referrer-when-downgrade");
      expect(result.status).toBe("partial");
      expect(result.score).toBe(5);
    });

    it("returns zero for unsafe-url", () => {
      const result = evaluateReferrerPolicy("unsafe-url");
      expect(result.status).toBe("zero");
      expect(result.score).toBe(0);
    });

    it("returns zero for missing", () => {
      const result = evaluateReferrerPolicy("");
      expect(result.status).toBe("zero");
      expect(result.score).toBe(0);
    });
  });

  describe("evaluatePermissionsPolicy", () => {
    it("returns full credit for 3+ restricted features", () => {
      const result = evaluatePermissionsPolicy("camera=(), microphone=(), geolocation=(), payment=()");
      expect(result.status).toBe("full");
      expect(result.score).toBe(10);
    });

    it("returns partial credit for 1-2 restricted features", () => {
      const result = evaluatePermissionsPolicy("camera=(), microphone=()");
      expect(result.status).toBe("partial");
      expect(result.score).toBe(5);
    });

    it("returns zero for missing", () => {
      const result = evaluatePermissionsPolicy("");
      expect(result.status).toBe("zero");
      expect(result.score).toBe(0);
    });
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