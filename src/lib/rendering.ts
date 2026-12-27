export type SceneStatus = "loading" | "ready" | "recovering" | "exhausted" | "failed";
export type SceneEvent = "ready" | "lost" | "retry" | "failed";
export const initialScene = { status: "loading" as SceneStatus, retries: 0 };

export function sceneState(state: typeof initialScene, event: SceneEvent): typeof initialScene {
  switch (event) {
    case "ready":
      return state.status === "loading" ? { ...state, status: "ready" } : state;
    case "lost":
      if (state.status !== "ready" && state.status !== "loading") return state;
      return { ...state, status: state.retries < 2 ? "recovering" : "exhausted" };
    case "retry":
      if (state.status !== "recovering" && state.status !== "exhausted") return state;
      return { status: "loading", retries: state.retries + 1 };
    case "failed":
      return { ...state, status: "failed" };
  }
}

export function renderDpr(width: number, height: number, deviceDpr: number, reduced: boolean) {
  // Bound the size of the HDR and multisample buffers, even on high-DPI screens.
  const pixels = reduced ? 1280 * 720 : 1920 * 1080;
  return Math.min(reduced ? 1 : 1.5, deviceDpr, Math.sqrt(pixels / Math.max(1, width * height)));
}
