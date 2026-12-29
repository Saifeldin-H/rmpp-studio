export const REMARKABLE = 'ReMarkable 1 & 2';
export const REMARKABLE_PAPER_PRO = 'ReMarkable Paper Pro';
export const REMARKABLE_PAPER_PRO_MOVE = 'ReMarkable Paper Pro Move';
export const BOOX_GO_10_3 = 'BOOX Go 10.3';
const SUPERNOTE_A5_X = 'Supernote A5 X';
const SUPERNOTE_NOMAD = 'Supernote Nomad';
const SUPERNOTE_MANTA = 'Supernote Manta';
export const CUSTOM = 'Custom';

const POINTS_PER_INCH = 72;

export const ORIENTATION_PORTRAIT = 'portrait';
export const ORIENTATION_LANDSCAPE = 'landscape';
export const AVAILABLE_ORIENTATIONS = [ORIENTATION_PORTRAIT, ORIENTATION_LANDSCAPE] as const;
export type Orientation = (typeof AVAILABLE_ORIENTATIONS)[number];

export function isOrientation(value: unknown): value is Orientation {
  return (AVAILABLE_ORIENTATIONS as readonly unknown[]).includes(value);
}

export function normalizeOrientation(value: unknown): Orientation {
  return isOrientation(value) ? value : ORIENTATION_PORTRAIT;
}

export type PageSize = [number, number];

export interface PageProperties {
  dpi: number;
  pageSize: PageSize;
}

export const DEFAULT_SIDEBAR_OFFSET = 30;
const REMARKABLE_SIDEBAR_OFFSET = 31;

export const AVAILABLE_DEVICES = [
  REMARKABLE_PAPER_PRO,
  REMARKABLE_PAPER_PRO_MOVE,
  REMARKABLE,
  BOOX_GO_10_3,
  SUPERNOTE_A5_X,
  SUPERNOTE_NOMAD,
  SUPERNOTE_MANTA,
  CUSTOM,
];

export function getPageProperties(device: string): PageProperties {
  switch (device) {
    case REMARKABLE_PAPER_PRO:
      return {
        dpi: 229,
        pageSize: [1620, 2160],
      };

    case REMARKABLE_PAPER_PRO_MOVE:
      return {
        dpi: 229,
        pageSize: [1696, 954],
      };

    case BOOX_GO_10_3:
      return {
        dpi: 300,
        pageSize: [1860, 2480],
      };

    case SUPERNOTE_NOMAD:
      return {
        dpi: 226,
        pageSize: [1404, 1872],
      };

    case SUPERNOTE_MANTA:
      return {
        dpi: 300,
        pageSize: [1920, 2560],
      };

    case SUPERNOTE_A5_X:
    case REMARKABLE:
    default:
      return {
        dpi: 226,
        pageSize: [1404, 1872],
      };
  }
}

export function getSidebarOffset(device: string) {
  switch (device) {
    case REMARKABLE:
    case REMARKABLE_PAPER_PRO:
    case REMARKABLE_PAPER_PRO_MOVE:
      return REMARKABLE_SIDEBAR_OFFSET;

    default:
      return DEFAULT_SIDEBAR_OFFSET;
  }
}

export function getResolvedPageSize({
  pageSize,
  orientation = ORIENTATION_PORTRAIT,
}: Pick<PageProperties, 'pageSize'> & { orientation?: Orientation }): PageSize {
  return orientation === ORIENTATION_LANDSCAPE ? [pageSize[1], pageSize[0]] : [pageSize[0], pageSize[1]];
}

export function getPageSizeInPoints({
  pageSize,
  dpi,
  orientation = ORIENTATION_PORTRAIT,
}: PageProperties & { orientation?: Orientation }): PageSize {
  const [width, height] = getResolvedPageSize({ pageSize, orientation });
  return [(width * POINTS_PER_INCH) / dpi, (height * POINTS_PER_INCH) / dpi];
}
