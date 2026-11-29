export interface BuildRemoteSlotsOptions {
  remotePeerIds: string[];
  spectatorPeerIds: string[];
  remoteStreams: Map<string, MediaStream>;
  playerIds?: string[];
  isSpectator: boolean;
  creatorId?: string | null;
  totalSlots: number;
}

/**
 * Maps connected peers into stable player panels.
 * Spectators reserve the local panel for the creator; the ordering of live
 * streams is otherwise non-deterministic, so we look the creator up explicitly.
 */
export const buildRemoteSlots = ({
  remotePeerIds,
  spectatorPeerIds,
  remoteStreams,
  playerIds = [],
  isSpectator,
  creatorId,
  totalSlots,
}: BuildRemoteSlotsOptions): { remoteSlots: (string | null)[]; player1PeerIdForSpectator: string | null } => {
  const officialPlayerIds = Array.from(new Set(playerIds.filter(Boolean)));
  const connectedVideoPeerIds = Array.from(new Set(remotePeerIds)).filter((pid) =>
    !spectatorPeerIds.includes(pid) &&
    (remoteStreams.get(pid)?.getVideoTracks().some((track) => track.readyState !== "ended") ?? false),
  );

  const videoPeerIds = isSpectator && officialPlayerIds.length > 0
    ? [
        ...officialPlayerIds.filter((pid) => connectedVideoPeerIds.includes(pid)),
        ...connectedVideoPeerIds.filter((pid) => !officialPlayerIds.includes(pid)),
      ]
    : connectedVideoPeerIds;

  const creatorPeerId = isSpectator && creatorId && videoPeerIds.includes(creatorId)
    ? creatorId
    : null;
  const player1PeerIdForSpectator = creatorId ? creatorPeerId : videoPeerIds[0] || null;
  const nonCreatorPeerIds = isSpectator
    ? videoPeerIds.filter((pid) => pid !== creatorId && pid !== player1PeerIdForSpectator)
    : videoPeerIds;

  const remoteSlots: (string | null)[] = [];
  for (let i = 0; i < totalSlots - 1; i++) {
    remoteSlots.push(isSpectator ? (nonCreatorPeerIds[i] || null) : (videoPeerIds[i] || null));
  }
  return { remoteSlots, player1PeerIdForSpectator };
};
