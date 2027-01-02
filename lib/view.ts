let probe: HTMLElement | null = null;

export const steadyHeight = () => {
  if (!probe?.isConnected) {
    probe = document.createElement("div");
    probe.className = "probe";
    document.body.append(probe);
  }
  return probe.offsetHeight || window.innerHeight;
};
