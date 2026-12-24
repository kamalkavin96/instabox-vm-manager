export interface HuggingFaceSpace {
  managerAlias?: string | null;
  managerDescription?: string | null;
  id: number;
  accountId: string;
  spaceId: string;
  spaceName: string;
  author: string;

  title: string | null;
  emoji: string | null;
  description: string | null;

  sdk: string | null;
  sdkVersion: string | null;

  privateSpace: boolean | null;
  visibility: string | null;
  disabled: boolean | null;

  stage: string | null;
  currentHardware: string | null;
  requestedHardware: string | null;

  sleepTime: number | null;
  storage: string | null;
  usedStorage: number | null;

  currentReplicas: number | null;
  requestedReplicas: number | null;

  host: string | null;
  subdomain?: string | null;
  repositoryUrl: string;

  likes: number | null;
  tags: string[] | null;

  spaceCreatedAt: string | null;
  spaceUpdatedAt: string | null;
  syncedAt: string | null;
}

export interface HuggingFaceSpaceIdentifier {
  accountId: string;
  owner: string;
  spaceName: string;
}

export type SpaceMetadata = Record<string, unknown>;

export const getSpaceIdentifier = (
  space: HuggingFaceSpace
): HuggingFaceSpaceIdentifier => ({
  accountId: space.accountId,
  owner: space.spaceId.split('/')[0],
  spaceName: space.spaceName,
});

export const getSpaceDetailsPath = (space: HuggingFaceSpace): string => {
  const { accountId, owner, spaceName } = getSpaceIdentifier(space);

  return `/huggingface/spaces/${encodeURIComponent(accountId)}/${encodeURIComponent(owner)}/${encodeURIComponent(spaceName)}`;
};
