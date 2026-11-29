export const isVirtualCamera = (label?: string) =>
  /droidcam|obs virtual|virtual camera|iriun|epoccam/i.test(label ?? "");

/** Virtual cameras often expose formats that Chromium renders as a green frame
 * when 16:9/HD is forced. Keep their native 4:3-compatible capture profile. */
export const stabilizeVideoTrack = async (track?: MediaStreamTrack) => {
  if (!track) return;
  track.contentHint = "motion";
  if (!isVirtualCamera(track.label)) return;
  try {
    await track.applyConstraints({
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 24, max: 30 },
    });
    console.log("[WebRTC] Virtual camera compatibility mode enabled:", track.label);
  } catch (err) {
    console.warn("[WebRTC] Could not apply virtual camera compatibility mode:", err);
  }
};
