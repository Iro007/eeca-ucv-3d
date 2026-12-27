import { describe, expect, it } from "vitest";
import { initialScene, renderDpr, sceneState } from "./rendering";

describe("WebGL recovery", () => {
  it("discards a late frame from a lost context and remounts with a lower budget", () => {
    const lost = sceneState(initialScene, "lost");
    expect(lost.status).toBe("recovering");
    expect(sceneState(lost, "ready")).toBe(lost);
    expect(sceneState(lost, "lost")).toBe(lost);
    const loading = sceneState(lost, "retry");
    expect(loading).toEqual({ status: "loading", retries: 1 });
    expect(sceneState(loading, "ready").status).toBe("ready");
  });

  it("recovers twice, then requires a manual retry instead of looping", () => {
    let state = sceneState(initialScene, "ready");
    for (let loss = 0; loss < 2; loss++) {
      state = sceneState(state, "lost");
      expect(state.status).toBe("recovering");
      state = sceneState(sceneState(state, "retry"), "ready");
    }
    const exhausted = sceneState(state, "lost");
    expect(exhausted.status).toBe("exhausted");
    expect(sceneState(exhausted, "ready")).toBe(exhausted);
    expect(sceneState(sceneState(exhausted, "retry"), "ready").status).toBe("ready");
  });

  it("does not remount cached loader failures in the same document", () => {
    const failed = sceneState(initialScene, "failed");
    expect(failed.status).toBe("failed");
    expect(sceneState(failed, "ready")).toBe(failed);
    expect(sceneState(failed, "lost")).toBe(failed);
    expect(sceneState(failed, "retry")).toBe(failed);
  });

  it("preserves native 1080p and bounds high-DPI and recovery buffers", () => {
    expect(renderDpr(1920, 1080, 1, false)).toBe(1);
    expect(renderDpr(3840, 2160, 2, false)).toBe(0.5);
    expect(renderDpr(390, 844, 3, false)).toBe(1.5);
    expect(renderDpr(390, 844, 3, true)).toBe(1);
    for (const [width, height] of [[1280, 785], [1920, 1080], [2560, 1920]]) {
      const dpr = renderDpr(width, height, 2, true);
      expect(width * height * dpr ** 2).toBeCloseTo(1280 * 720);
    }
  });
});
